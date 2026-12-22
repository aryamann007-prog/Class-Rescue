import {
  BlockedResource,
  DisruptionAnalysis,
  FacultyProfile,
  Lecture,
  Period,
  ProposedChange,
  ResourceAvailability,
  RoomProfile,
  ScheduleProposal,
  StudentNotification,
} from './types.js';
import {
  ALL_PERIODS,
  INITIAL_TIMETABLE,
  PERIOD_LABELS,
  formatFacultyLabel,
  formatRoomLabel,
  normalizeRoomName,
} from './initialData.js';
import { validateSchedule } from './validator.js';

function isResourceBlocked(
  blocked: BlockedResource[],
  resourceName: string,
  period: Period,
  resourceType: 'faculty' | 'classroom' | 'lab'
): boolean {
  const norm = normalizeRoomName(resourceName).toLowerCase();
  return blocked.some((b) => {
    const typeMatch =
      resourceType === 'faculty' ? b.resourceType === 'faculty' : b.resourceType !== 'faculty';
    return (
      typeMatch &&
      normalizeRoomName(b.resourceName).toLowerCase() === norm &&
      b.periods.includes(period)
    );
  });
}

function buildBlockedEntries(analysis: DisruptionAnalysis): BlockedResource[] {
  const entries: BlockedResource[] = [];
  const now = new Date().toISOString();

  if (analysis.resourceType !== 'unknown' && analysis.resourceName) {
    entries.push({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      resourceType: analysis.resourceType,
      resourceName:
        analysis.resourceType === 'faculty'
          ? analysis.resourceName
          : normalizeRoomName(analysis.resourceName),
      periods: analysis.affectedPeriods.length > 0 ? analysis.affectedPeriods : ALL_PERIODS,
      reason: analysis.disruptionReason || 'Unavailable',
      reportedAt: now,
    });
  }

  if (analysis.secondaryResources) {
    for (const sec of analysis.secondaryResources) {
      entries.push({
        id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        resourceType: sec.resourceType,
        resourceName:
          sec.resourceType === 'faculty' ? sec.resourceName : normalizeRoomName(sec.resourceName),
        periods: sec.affectedPeriods.length > 0 ? sec.affectedPeriods : ALL_PERIODS,
        reason: analysis.disruptionReason || 'Unavailable',
        reportedAt: now,
      });
    }
  }

  return entries;
}

/**
 * Identifies every lecture in the current approved schedule affected by the combined blocked resources.
 */
export function findAffectedLectures(
  schedule: Lecture[],
  blockedEntries: BlockedResource[]
): Lecture[] {
  return schedule.filter((lecture) => {
    const facBlocked = isResourceBlocked(blockedEntries, lecture.faculty, lecture.time, 'faculty');
    const roomBlocked = isResourceBlocked(
      blockedEntries,
      lecture.room,
      lecture.time,
      lecture.isLab ? 'lab' : 'classroom'
    );
    return facBlocked || roomBlocked;
  });
}

function scoreFacultyCandidate(
  facultyName: string,
  lecture: Lecture,
  schedule: Lecture[],
  facultyProfiles: FacultyProfile[]
): number {
  const profile = facultyProfiles.find((f) => f.name.toLowerCase() === facultyName.toLowerCase());
  let score = 0;

  // Prefer keeping original faculty when relocating period/room (e.g. Lab 2 -> Lab 1 with Kulkarni)
  if (facultyName.toLowerCase() === lecture.faculty.toLowerCase()) {
    score += 50;
  }

  // Exact subject expertise match
  if (profile?.expertise.some((e) => e.toLowerCase() === lecture.subject.toLowerCase())) {
    score += 40;
  } else if (profile?.department === 'Computer Engineering' && !lecture.subject.toLowerCase().includes('math')) {
    score += 20;
  }

  // Lab supervision eligibility
  if (lecture.isLab && profile?.canSuperviseLab) {
    score += 25;
  }

  // Prefer faculty with lower existing workload
  const load = schedule.filter((l) => l.faculty.toLowerCase() === facultyName.toLowerCase()).length;
  score -= load * 12;

  return score;
}

function getEligibleFacultyForSlot(
  lecture: Lecture,
  targetPeriod: Period,
  workingSchedule: Lecture[],
  resources: ResourceAvailability[],
  facultyProfiles: FacultyProfile[],
  combinedBlocked: BlockedResource[]
): Array<{ name: string; score: number; isSameFaculty: boolean }> {
  const candidates: Array<{ name: string; score: number; isSameFaculty: boolean }> = [];
  const otherLecturesInPeriod = workingSchedule.filter(
    (l) => l.id !== lecture.id && l.time === targetPeriod
  );

  const facultyPool = resources.filter((r) => r.type === 'faculty');

  for (const res of facultyPool) {
    if (!res.freePeriods.includes(targetPeriod)) continue;
    if (isResourceBlocked(combinedBlocked, res.resource, targetPeriod, 'faculty')) continue;
    if (otherLecturesInPeriod.some((l) => l.faculty.toLowerCase() === res.resource.toLowerCase())) {
      continue;
    }

    const profile = facultyProfiles.find(
      (f) => f.name.toLowerCase() === res.resource.toLowerCase()
    );
    // Lab lectures must only be supervised by lab-capable faculty
    if (lecture.isLab && profile && !profile.canSuperviseLab) continue;

    candidates.push({
      name: res.resource,
      score: scoreFacultyCandidate(res.resource, lecture, otherLecturesInPeriod.length ? workingSchedule : workingSchedule, facultyProfiles),
      isSameFaculty: res.resource.toLowerCase() === lecture.faculty.toLowerCase(),
    });
  }

  // Deduplicate and sort highest score first
  return candidates.sort((a, b) => b.score - a.score);
}

function getEligibleRoomsForSlot(
  lecture: Lecture,
  targetPeriod: Period,
  workingSchedule: Lecture[],
  resources: ResourceAvailability[],
  rooms: RoomProfile[],
  combinedBlocked: BlockedResource[]
): Array<{ name: string; score: number }> {
  const candidates: Array<{ name: string; score: number }> = [];
  const otherLecturesInPeriod = workingSchedule.filter(
    (l) => l.id !== lecture.id && l.time === targetPeriod
  );

  const roomPool = resources.filter((r) => r.type === 'classroom' || r.type === 'lab');

  for (const res of roomPool) {
    if (!res.freePeriods.includes(targetPeriod)) continue;
    const roomNorm = normalizeRoomName(res.resource);
    const profile = rooms.find((r) => normalizeRoomName(r.name).toLowerCase() === roomNorm.toLowerCase());
    if (!profile) continue;

    // Strict lab requirement: labs must stay in labs; theory lectures prefer classrooms
    if (lecture.isLab && profile.type !== 'lab') continue;
    if (!lecture.isLab && profile.type === 'lab') continue;

    if (isResourceBlocked(combinedBlocked, roomNorm, targetPeriod, profile.type)) continue;
    if (
      otherLecturesInPeriod.some(
        (l) => normalizeRoomName(l.room).toLowerCase() === roomNorm.toLowerCase()
      )
    ) {
      continue;
    }

    let score = 0;
    if (roomNorm.toLowerCase() === normalizeRoomName(lecture.room).toLowerCase()) score += 10;
    if (profile.type === (lecture.isLab ? 'lab' : 'classroom')) score += 20;

    candidates.push({ name: roomNorm, score });
  }

  return candidates.sort((a, b) => b.score - a.score);
}

/**
 * Deterministic timetable recovery engine.
 * Reads the latest approved timetable, preserves unaffected and previously approved changes,
 * finds a clash-free valid assignment, and independently validates the complete result.
 */
export function solveDisruption(
  currentSchedule: Lecture[],
  resources: ResourceAvailability[],
  rooms: RoomProfile[],
  facultyProfiles: FacultyProfile[],
  existingBlocked: BlockedResource[],
  analysis: DisruptionAnalysis
): ScheduleProposal {
  const disruptionId = `dis-${Date.now()}`;
  const blockedToAdd = buildBlockedEntries(analysis);
  const combinedBlocked = [...existingBlocked, ...blockedToAdd];

  // Identify lectures directly impacted by the new disruption
  const newlyAffected = findAffectedLectures(currentSchedule, blockedToAdd);
  // Also catch any lecture impacted by combined blocks (supports repair if a new block hits an old change)
  const allAffected = findAffectedLectures(currentSchedule, combinedBlocked);

  const affectedLectures = allAffected.length > 0 ? allAffected : newlyAffected;

  if (affectedLectures.length === 0) {
    const validation = validateSchedule(
      currentSchedule,
      resources,
      rooms,
      combinedBlocked,
      INITIAL_TIMETABLE
    );
    return {
      feasible: true,
      disruptionId,
      summary: `No scheduled classes are affected by ${analysis.resourceName} being unavailable during ${analysis.affectedPeriods.join(', ')}.`,
      analysis,
      affectedLectures: [],
      changes: [],
      proposedSchedule: currentSchedule.map((l) => ({ ...l })),
      validation,
      blockedToAdd,
      explanation: `Checked all ${currentSchedule.length} active lectures against the reported unavailability (${analysis.resourceName} during ${analysis.affectedPeriods.join(', ')}). No timetable changes are required.`,
    };
  }

  const workingSchedule: Lecture[] = currentSchedule.map((l) => ({ ...l }));
  const proposedChanges: ProposedChange[] = [];
  const failedLectures: Array<{ lecture: Lecture; reasons: string[] }> = [];

  for (const affected of affectedLectures) {
    const isPrevRescheduled = affected.status === 'Rescheduled';
    const otherLectures = workingSchedule.filter((l) => l.id !== affected.id);

    // Search order: prefer original period first, then remaining periods chronologically
    const periodOrder: Period[] = [
      affected.time,
      ...ALL_PERIODS.filter((p) => p !== affected.time),
    ];

    let bestChoice: {
      period: Period;
      faculty: string;
      room: string;
      score: number;
      explanation: string[];
    } | null = null;

    const failureReasons: string[] = [];

    for (const candidatePeriod of periodOrder) {
      // Check class clash: affected class must not already have another lecture in this period
      const classBusy = otherLectures.some(
        (l) =>
          l.time === candidatePeriod &&
          l.className.toLowerCase() === affected.className.toLowerCase()
      );
      if (classBusy) {
        failureReasons.push(`${affected.className} already has another lecture during ${candidatePeriod}.`);
        continue;
      }

      const eligibleFaculty = getEligibleFacultyForSlot(
        affected,
        candidatePeriod,
        workingSchedule,
        resources,
        facultyProfiles,
        combinedBlocked
      );

      const eligibleRooms = getEligibleRoomsForSlot(
        affected,
        candidatePeriod,
        workingSchedule,
        resources,
        rooms,
        combinedBlocked
      );

      if (eligibleFaculty.length === 0) {
        failureReasons.push(`No eligible available faculty during ${candidatePeriod}.`);
        continue;
      }
      if (eligibleRooms.length === 0) {
        failureReasons.push(
          affected.isLab
            ? `No available laboratory during ${candidatePeriod} (lab sessions cannot be moved to ordinary classrooms).`
            : `No available classroom during ${candidatePeriod}.`
        );
        continue;
      }

      const chosenFaculty = eligibleFaculty[0];
      const chosenRoom = eligibleRooms[0];

      // Favor keeping the original time slot over moving periods
      const samePeriodBonus = candidatePeriod === affected.time ? 100 : 0;
      const totalScore = samePeriodBonus + chosenFaculty.score + chosenRoom.score;

      if (!bestChoice || totalScore > bestChoice.score) {
        const explanation: string[] = [];
        if (candidatePeriod === affected.time) {
          explanation.push(
            `Kept ${affected.className} ${affected.subject} in its original ${candidatePeriod} period to minimize disruption.`
          );
        } else {
          explanation.push(
            `Rescheduled ${affected.className} ${affected.subject} from ${affected.time} to ${candidatePeriod} because no valid ${affected.isLab ? 'laboratory' : 'resource'} was available during ${affected.time}.`
          );
        }

        if (chosenFaculty.name.toLowerCase() === affected.faculty.toLowerCase()) {
          explanation.push(
            `Retained ${formatFacultyLabel(chosenFaculty.name)} since they are available during ${candidatePeriod} and have no teaching clash.`
          );
        } else {
          const facProfile = facultyProfiles.find(
            (f) => f.name.toLowerCase() === chosenFaculty.name.toLowerCase()
          );
          const load = workingSchedule.filter(
            (l) => l.faculty.toLowerCase() === chosenFaculty.name.toLowerCase()
          ).length;
          explanation.push(
            `Assigned ${formatFacultyLabel(chosenFaculty.name)} (${facProfile?.expertise.includes(affected.subject) ? `${affected.subject} expertise, ` : ''}${load === 0 ? 'no prior scheduled lectures' : `${load} scheduled lecture(s)`}) who is free during ${candidatePeriod}.`
          );
        }

        explanation.push(
          `Assigned ${formatRoomLabel(chosenRoom.name)}, which is free during ${candidatePeriod}${affected.isLab ? ' and satisfies the laboratory requirement.' : ' and avoids any room conflict.'}`
        );

        bestChoice = {
          period: candidatePeriod,
          faculty: chosenFaculty.name,
          room: chosenRoom.name,
          score: totalScore,
          explanation,
        };
      }
    }

    if (!bestChoice) {
      failedLectures.push({
        lecture: affected,
        reasons: Array.from(new Set(failureReasons)),
      });
      continue;
    }

    // Apply best candidate to working schedule
    const idx = workingSchedule.findIndex((l) => l.id === affected.id);
    if (idx !== -1) {
      const originalSnapshot = affected.original ?? {
        time: affected.time,
        faculty: affected.faculty,
        room: affected.room,
      };
      workingSchedule[idx] = {
        ...workingSchedule[idx],
        time: bestChoice.period,
        faculty: bestChoice.faculty,
        room: bestChoice.room,
        status: 'Rescheduled',
        original: originalSnapshot,
        disruptionNote: analysis.disruptionReason,
      };
    }

    proposedChanges.push({
      lectureId: affected.id,
      className: affected.className,
      subject: affected.subject,
      isLab: affected.isLab,
      original: {
        time: affected.time,
        faculty: affected.faculty,
        room: affected.room,
      },
      proposed: {
        time: bestChoice.period,
        faculty: bestChoice.faculty,
        room: bestChoice.room,
      },
      reason: analysis.disruptionReason,
      explanation: bestChoice.explanation,
      wasPreviouslyRescheduled: isPrevRescheduled,
    });
  }

  // Independent validation of the COMPLETE proposed schedule against baseline
  const validation = validateSchedule(
    workingSchedule,
    resources,
    rooms,
    combinedBlocked,
    INITIAL_TIMETABLE
  );

  if (failedLectures.length > 0 || !validation.isValid) {
    const unavailableDetails: string[] = [];
    for (const f of failedLectures) {
      unavailableDetails.push(
        `${f.lecture.className} ${f.lecture.subject} (${f.lecture.time}): ${f.reasons.join(' ')}`
      );
    }
    if (!validation.isValid) {
      [
        ...validation.teacherConflicts,
        ...validation.classConflicts,
        ...validation.roomConflicts,
        ...validation.availabilityViolations,
        ...validation.labViolations,
      ].forEach((c) => unavailableDetails.push(c.message));
    }

    const firstFailed = failedLectures[0]?.lecture ?? affectedLectures[0];
    return {
      feasible: false,
      disruptionId,
      summary: `No Feasible Solution Found for ${firstFailed.className} ${firstFailed.subject} (${firstFailed.time}).`,
      analysis,
      affectedLectures,
      changes: [],
      proposedSchedule: currentSchedule.map((l) => ({ ...l })),
      validation: {
        ...validation,
        isValid: false,
      },
      blockedToAdd,
      infeasibleReason: `No valid combination of available faculty, eligible ${firstFailed.isLab ? 'laboratory' : 'classroom'}, and clash-free time slot exists without violating constraints or inventing resources.`,
      unavailableDetails,
      explanation: `Checked all periods (${ALL_PERIODS.join(', ')}) and only the officially listed resources. No conflict-free replacement could be found.`,
    };
  }

  const preservedCount = workingSchedule.filter(
    (l) => !proposedChanges.some((c) => c.lectureId === l.id) && l.status === 'Rescheduled'
  ).length;

  const summaryParts = proposedChanges.map(
    (c) =>
      `${c.className} ${c.subject}: ${c.original.time} → ${c.proposed.time}, ${c.original.faculty} → ${c.proposed.faculty}, ${formatRoomLabel(c.original.room)} → ${formatRoomLabel(c.proposed.room)}`
  );

  const explanation =
    proposedChanges.map((c) => c.explanation.join(' ')).join(' ') +
    (preservedCount > 0
      ? ` Previously approved reschedule(s) (${preservedCount}) were preserved without conflict.`
      : '');

  return {
    feasible: true,
    disruptionId,
    summary: summaryParts.join(' | '),
    analysis,
    affectedLectures,
    changes: proposedChanges,
    proposedSchedule: workingSchedule,
    validation,
    blockedToAdd,
    explanation,
  };
}

/**
 * Generates an official student announcement notice for an approved timetable change.
 */
export function generateStudentNotification(
  change: ProposedChange,
  historyId: string
): StudentNotification {
  const periodInfo = PERIOD_LABELS[change.proposed.time];
  const facultyLabel = formatFacultyLabel(change.proposed.faculty);
  const roomLabel = formatRoomLabel(change.proposed.room);
  const movedTime = change.original.time !== change.proposed.time;

  const message = movedTime
    ? `NOTICE: ${change.className} ${change.subject} scheduled originally for ${PERIOD_LABELS[change.original.time].rangeLabel} has been rescheduled to ${periodInfo.rangeLabel} and will be conducted by ${facultyLabel} in ${roomLabel}. Please follow the updated timetable.`
    : `NOTICE: ${change.className} ${change.subject} lecture scheduled from ${periodInfo.rangeLabel} will now be conducted by ${facultyLabel} in ${roomLabel}. Please follow the updated timetable.`;

  return {
    id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    historyId,
    className: change.className,
    subject: change.subject,
    time: change.proposed.time,
    newFaculty: change.proposed.faculty,
    newRoom: change.proposed.room,
    originalTime: change.original.time,
    originalFaculty: change.original.faculty,
    originalRoom: change.original.room,
    message,
  };
}
