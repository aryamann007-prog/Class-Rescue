import { FacultyProfile, Lecture, Period, ResourceAvailability, RoomProfile } from './types.js';

export const ALL_PERIODS: Period[] = ['10–11', '11–12', '12–1'];

export const PERIOD_LABELS: Record<Period, { start: string; end: string; rangeLabel: string; startHour: number; endHour: number }> = {
  '10–11': { start: '10:00 AM', end: '11:00 AM', rangeLabel: '10:00 AM to 11:00 AM', startHour: 10, endHour: 11 },
  '11–12': { start: '11:00 AM', end: '12:00 PM', rangeLabel: '11:00 AM to 12:00 PM', startHour: 11, endHour: 12 },
  '12–1': { start: '12:00 PM', end: '1:00 PM', rangeLabel: '12:00 PM to 1:00 PM', startHour: 12, endHour: 13 },
};

export const DEPARTMENT_INFO = {
  college: "JSPM's RSCOE",
  department: 'Computer Engineering Department',
  event: 'AIgnite 2026',
  coordinator: 'Prof. Timetable Coordinator',
  coordinatorRole: 'Schedule Operations Lead',
};

/**
 * Exact Initial Timetable from the official hackathon problem statement:
 * | Time  | Class | Subject  | Faculty  | Room  |
 * | 10–11 | SY-A  | DSA      | Patil    | 301   |
 * | 11–12 | SY-A  | DBMS Lab | Kulkarni | Lab 2 |
 * | 11–12 | SY-B  | DSA      | Patil    | 302   |
 * | 12–1  | SY-B  | Maths    | Joshi    | 302   |
 */
export const INITIAL_TIMETABLE: Lecture[] = [
  {
    id: 'lec-1',
    time: '10–11',
    className: 'SY-A',
    subject: 'DSA',
    faculty: 'Patil',
    room: '301',
    isLab: false,
    status: 'Normal',
  },
  {
    id: 'lec-2',
    time: '11–12',
    className: 'SY-A',
    subject: 'DBMS Lab',
    faculty: 'Kulkarni',
    room: 'Lab 2',
    isLab: true,
    status: 'Normal',
  },
  {
    id: 'lec-3',
    time: '11–12',
    className: 'SY-B',
    subject: 'DSA',
    faculty: 'Patil',
    room: '302',
    isLab: false,
    status: 'Normal',
  },
  {
    id: 'lec-4',
    time: '12–1',
    className: 'SY-B',
    subject: 'Maths',
    faculty: 'Joshi',
    room: '302',
    isLab: false,
    status: 'Normal',
  },
];

/**
 * Exact Available Resources from the official hackathon problem statement:
 * | Resource | Free Period |
 * | Joshi    | 10–12       |
 * | Deshmukh | 11–1        |
 * | Kulkarni | 12–1        |
 * | Room 303 | 10–1        |
 * | Lab 1    | 12–1        |
 */
export const INITIAL_AVAILABLE_RESOURCES: ResourceAvailability[] = [
  {
    resource: 'Joshi',
    type: 'faculty',
    freePeriods: ['10–11', '11–12'],
    freeLabel: '10–12',
  },
  {
    resource: 'Deshmukh',
    type: 'faculty',
    freePeriods: ['11–12', '12–1'],
    freeLabel: '11–1',
  },
  {
    resource: 'Kulkarni',
    type: 'faculty',
    freePeriods: ['12–1'],
    freeLabel: '12–1',
  },
  {
    resource: '303',
    type: 'classroom',
    freePeriods: ['10–11', '11–12', '12–1'],
    freeLabel: '10–1',
  },
  {
    resource: 'Lab 1',
    type: 'lab',
    freePeriods: ['12–1'],
    freeLabel: '12–1',
  },
];

export const INITIAL_FACULTY: FacultyProfile[] = [
  {
    name: 'Patil',
    department: 'Computer Engineering',
    expertise: ['DSA'],
    canSuperviseLab: false,
    freePeriods: [],
  },
  {
    name: 'Kulkarni',
    department: 'Computer Engineering',
    expertise: ['DBMS Lab', 'DBMS'],
    canSuperviseLab: true,
    freePeriods: ['12–1'],
  },
  {
    name: 'Joshi',
    department: 'Applied Mathematics',
    expertise: ['Maths'],
    canSuperviseLab: false,
    freePeriods: ['10–11', '11–12'],
  },
  {
    name: 'Deshmukh',
    department: 'Computer Engineering',
    expertise: ['DSA', 'Maths', 'DBMS Lab'],
    canSuperviseLab: true,
    freePeriods: ['11–12', '12–1'],
  },
];

export const INITIAL_ROOMS: RoomProfile[] = [
  {
    name: '301',
    displayName: 'Room 301',
    type: 'classroom',
    capacity: 60,
    freePeriods: [],
  },
  {
    name: '302',
    displayName: 'Room 302',
    type: 'classroom',
    capacity: 60,
    freePeriods: [],
  },
  {
    name: '303',
    displayName: 'Room 303',
    type: 'classroom',
    capacity: 60,
    freePeriods: ['10–11', '11–12', '12–1'],
  },
  {
    name: 'Lab 1',
    displayName: 'Lab 1',
    type: 'lab',
    capacity: 30,
    freePeriods: ['12–1'],
  },
  {
    name: 'Lab 2',
    displayName: 'Lab 2',
    type: 'lab',
    capacity: 30,
    freePeriods: [],
  },
];

export function normalizeRoomName(name: string): string {
  const cleaned = name.trim().replace(/^room\s+/i, '');
  if (/^lab\s*1$/i.test(cleaned)) return 'Lab 1';
  if (/^lab\s*2$/i.test(cleaned)) return 'Lab 2';
  if (/^301$/i.test(cleaned)) return '301';
  if (/^302$/i.test(cleaned)) return '302';
  if (/^303$/i.test(cleaned)) return '303';
  return name.trim();
}

export function formatRoomLabel(room: string): string {
  if (/^lab/i.test(room)) return room;
  if (/^\d+$/.test(room)) return `Room ${room}`;
  return room;
}

export function formatFacultyLabel(name: string): string {
  if (/sir|ma'am|prof/i.test(name)) return name;
  return `${name} Sir`;
}

export function cloneInitialTimetable(): Lecture[] {
  return INITIAL_TIMETABLE.map((l) => ({ ...l }));
}
