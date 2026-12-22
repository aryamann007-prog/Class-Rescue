import {
  BlockedResource,
  ConflictDetail,
  Lecture,
  Period,
  ResourceAvailability,
  RoomProfile,
  ValidationResult,
} from './types.js';
import { normalizeRoomName } from './initialData.js';

function isBlocked(
  blockedResources: BlockedResource[],
  resourceName: string,
  period: Period,
  expectedType?: 'faculty' | 'classroom' | 'lab'
): BlockedResource | undefined {
  const normalizedTarget = normalizeRoomName(resourceName).toLowerCase();
  return blockedResources.find((b) => {
    if (expectedType && expectedType === 'faculty' && b.resourceType !== 'faculty') return false;
    if (expectedType && expectedType !== 'faculty' && b.resourceType === 'faculty') return false;
    return (
      normalizeRoomName(b.resourceName).toLowerCase() === normalizedTarget &&
      b.periods.includes(period)
    );
  });
}

/**
 * A. Teacher Clash: A teacher cannot conduct two classes simultaneously.
 */
export function validateTeacherConflicts(schedule: Lecture[]): ConflictDetail[] {
  const conflicts: ConflictDetail[] = [];
  const map = new Map<string, Lecture[]>();

  for (const lecture of schedule) {
    const key = `${lecture.time}::${lecture.faculty.toLowerCase()}`;
    const list = map.get(key) ?? [];
    list.push(lecture);
    map.set(key, list);
  }

  for (const [, lectures] of map.entries()) {
    if (lectures.length > 1) {
      const first = lectures[0];
      const classes = lectures.map((l) => `${l.className} ${l.subject}`).join(' and ');
      conflicts.push({
        type: 'teacher',
        period: first.time,
        resource: first.faculty,
        message: `${first.faculty} is double-booked during ${first.time} (${classes}).`,
        lectureIds: lectures.map((l) => l.id),
      });
    }
  }

  return conflicts;
}

/**
 * B. Class Clash: A class cannot attend two lectures simultaneously.
 */
export function validateClassConflicts(schedule: Lecture[]): ConflictDetail[] {
  const conflicts: ConflictDetail[] = [];
  const map = new Map<string, Lecture[]>();

  for (const lecture of schedule) {
    const key = `${lecture.time}::${lecture.className.toLowerCase()}`;
    const list = map.get(key) ?? [];
    list.push(lecture);
    map.set(key, list);
  }

  for (const [, lectures] of map.entries()) {
    if (lectures.length > 1) {
      const first = lectures[0];
      const subjects = lectures.map((l) => l.subject).join(' and ');
      conflicts.push({
        type: 'class',
        period: first.time,
        resource: first.className,
        message: `${first.className} has overlapping lectures during ${first.time} (${subjects}).`,
        lectureIds: lectures.map((l) => l.id),
      });
    }
  }

  return conflicts;
}

/**
 * C. Room Clash: A room cannot accommodate two classes simultaneously.
 */
export function validateRoomConflicts(schedule: Lecture[]): ConflictDetail[] {
  const conflicts: ConflictDetail[] = [];
  const map = new Map<string, Lecture[]>();

  for (const lecture of schedule) {
    const roomKey = normalizeRoomName(lecture.room).toLowerCase();
    const key = `${lecture.time}::${roomKey}`;
    const list = map.get(key) ?? [];
    list.push(lecture);
    map.set(key, list);
  }

  for (const [, lectures] of map.entries()) {
    if (lectures.length > 1) {
      const first = lectures[0];
      const classes = lectures.map((l) => `${l.className} ${l.subject}`).join(' and ');
      conflicts.push({
        type: 'room',
        period: first.time,
        resource: first.room,
        message: `${first.room} is assigned to multiple classes during ${first.time} (${classes}).`,
        lectureIds: lectures.map((l) => l.id),
      });
    }
  }

  return conflicts;
}

/**
 * D. Resource Availability: Respect active disruptions and free-period availability
 * for any reassigned lecture. Unchanged original lectures remain valid unless blocked.
 */
export function validateResourceAvailability(
  schedule: Lecture[],
  resources: ResourceAvailability[],
  blockedResources: BlockedResource[],
  baselineSchedule?: Lecture[]
): ConflictDetail[] {
  const violations: ConflictDetail[] = [];

  for (const lecture of schedule) {
    const facultyBlocked = isBlocked(blockedResources, lecture.faculty, lecture.time, 'faculty');
    if (facultyBlocked) {
      violations.push({
        type: 'availability',
        period: lecture.time,
        resource: lecture.faculty,
        message: `${lecture.faculty} is unavailable during ${lecture.time} (${facultyBlocked.reason}).`,
        lectureIds: [lecture.id],
      });
    }

    const roomBlocked = isBlocked(blockedResources, lecture.room, lecture.time, 'classroom');
    if (roomBlocked) {
      violations.push({
        type: 'availability',
        period: lecture.time,
        resource: lecture.room,
        message: `${lecture.room} is unavailable during ${lecture.time} (${roomBlocked.reason}).`,
        lectureIds: [lecture.id],
      });
    }

    // If this lecture was moved or reassigned compared to its original/baseline slot,
    // verify the new faculty and room are listed as available for that period.
    const base = baselineSchedule?.find((b) => b.id === lecture.id);
    const facultyChanged = base ? base.faculty !== lecture.faculty || base.time !== lecture.time : false;
    const roomChanged = base ? normalizeRoomName(base.room) !== normalizeRoomName(lecture.room) || base.time !== lecture.time : false;

    if (facultyChanged) {
      const facRes = resources.find(
        (r) => r.type === 'faculty' && r.resource.toLowerCase() === lecture.faculty.toLowerCase()
      );
      if (!facRes || !facRes.freePeriods.includes(lecture.time)) {
        violations.push({
          type: 'availability',
          period: lecture.time,
          resource: lecture.faculty,
          message: `${lecture.faculty} is not listed as available during ${lecture.time}.`,
          lectureIds: [lecture.id],
        });
      }
    }

    if (roomChanged) {
      const roomNorm = normalizeRoomName(lecture.room).toLowerCase();
      const roomRes = resources.find(
        (r) =>
          (r.type === 'classroom' || r.type === 'lab') &&
          normalizeRoomName(r.resource).toLowerCase() === roomNorm
      );
      if (!roomRes || !roomRes.freePeriods.includes(lecture.time)) {
        violations.push({
          type: 'availability',
          period: lecture.time,
          resource: lecture.room,
          message: `${lecture.room} is not listed as available during ${lecture.time}.`,
          lectureIds: [lecture.id],
        });
      }
    }
  }

  return violations;
}

/**
 * E. Lab Requirements: Laboratory subjects must be assigned to laboratories only.
 */
export function validateLabRequirements(
  schedule: Lecture[],
  rooms: RoomProfile[]
): ConflictDetail[] {
  const violations: ConflictDetail[] = [];

  for (const lecture of schedule) {
    const isLabSubject = lecture.isLab || /\blab\b/i.test(lecture.subject);
    if (!isLabSubject) continue;

    const roomNorm = normalizeRoomName(lecture.room).toLowerCase();
    const roomProfile = rooms.find((r) => normalizeRoomName(r.name).toLowerCase() === roomNorm);

    if (!roomProfile || roomProfile.type !== 'lab') {
      violations.push({
        type: 'lab',
        period: lecture.time,
        resource: lecture.room,
        message: `${lecture.className} ${lecture.subject} requires a laboratory, but was assigned to ${lecture.room}.`,
        lectureIds: [lecture.id],
      });
    }
  }

  return violations;
}

/**
 * Complete independent validation of a timetable schedule.
 */
export function validateSchedule(
  schedule: Lecture[],
  resources: ResourceAvailability[],
  rooms: RoomProfile[],
  blockedResources: BlockedResource[],
  baselineSchedule?: Lecture[]
): ValidationResult {
  const teacherConflicts = validateTeacherConflicts(schedule);
  const classConflicts = validateClassConflicts(schedule);
  const roomConflicts = validateRoomConflicts(schedule);
  const availabilityViolations = validateResourceAvailability(
    schedule,
    resources,
    blockedResources,
    baselineSchedule
  );
  const labViolations = validateLabRequirements(schedule, rooms);

  const isValid =
    teacherConflicts.length === 0 &&
    classConflicts.length === 0 &&
    roomConflicts.length === 0 &&
    availabilityViolations.length === 0 &&
    labViolations.length === 0;

  return {
    isValid,
    teacherConflicts,
    classConflicts,
    roomConflicts,
    availabilityViolations,
    labViolations,
  };
}
