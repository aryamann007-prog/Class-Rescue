export type Period = '10–11' | '11–12' | '12–1';

export type RoomType = 'classroom' | 'lab';

export type ResourceType = 'faculty' | 'classroom' | 'lab' | 'unknown';

export type LectureStatus = 'Normal' | 'Affected' | 'Rescheduled' | 'Unresolved';

export interface Lecture {
  id: string;
  time: Period;
  className: string;
  subject: string;
  faculty: string;
  room: string;
  isLab: boolean;
  status: LectureStatus;
  original?: {
    time: Period;
    faculty: string;
    room: string;
  };
  disruptionNote?: string;
}

export interface FacultyProfile {
  name: string;
  department: string;
  expertise: string[];
  canSuperviseLab: boolean;
  freePeriods: Period[];
}

export interface RoomProfile {
  name: string;
  displayName: string;
  type: RoomType;
  capacity: number;
  freePeriods: Period[];
}

export interface ResourceAvailability {
  resource: string;
  type: ResourceType;
  freePeriods: Period[];
  freeLabel: string;
}

export interface BlockedResource {
  id: string;
  resourceType: 'faculty' | 'classroom' | 'lab';
  resourceName: string;
  periods: Period[];
  reason: string;
  reportedAt: string;
}

export interface DisruptionAnalysis {
  resourceType: ResourceType;
  resourceName: string;
  disruptionReason: string;
  startTime: string | null;
  endTime: string | null;
  affectedPeriods: Period[];
  clarificationRequired: boolean;
  clarificationQuestion: string | null;
  confidence?: number;
  source?: 'gemini' | 'fallback';
  assistantMessage?: string;
  secondaryResources?: Array<{
    resourceType: 'faculty' | 'classroom' | 'lab';
    resourceName: string;
    affectedPeriods: Period[];
  }>;
}

export interface ConflictDetail {
  type: 'teacher' | 'class' | 'room' | 'availability' | 'lab';
  period: Period;
  resource: string;
  message: string;
  lectureIds: string[];
}

export interface ValidationResult {
  isValid: boolean;
  teacherConflicts: ConflictDetail[];
  classConflicts: ConflictDetail[];
  roomConflicts: ConflictDetail[];
  availabilityViolations: ConflictDetail[];
  labViolations: ConflictDetail[];
}

export interface ProposedChange {
  lectureId: string;
  className: string;
  subject: string;
  isLab: boolean;
  original: {
    time: Period;
    faculty: string;
    room: string;
  };
  proposed: {
    time: Period;
    faculty: string;
    room: string;
  };
  reason: string;
  explanation: string[];
  wasPreviouslyRescheduled?: boolean;
}

export interface ScheduleProposal {
  feasible: boolean;
  disruptionId: string;
  summary: string;
  analysis: DisruptionAnalysis;
  affectedLectures: Lecture[];
  changes: ProposedChange[];
  proposedSchedule: Lecture[];
  validation: ValidationResult;
  blockedToAdd: BlockedResource[];
  infeasibleReason?: string;
  unavailableDetails?: string[];
  explanation: string;
}

export interface HistoryEntry {
  id: string;
  timestamp: string;
  description: string;
  analysis: DisruptionAnalysis;
  status: 'Approved' | 'Cancelled' | 'No Solution';
  validationStatus: 'VALID' | 'INVALID' | 'N/A';
  affectedClasses: string[];
  changes: ProposedChange[];
  infeasibleReason?: string;
}

export interface StudentNotification {
  id: string;
  timestamp: string;
  historyId: string;
  className: string;
  subject: string;
  time: Period;
  newFaculty: string;
  newRoom: string;
  originalTime: Period;
  originalFaculty: string;
  originalRoom: string;
  message: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  analysis?: DisruptionAnalysis;
  proposal?: ScheduleProposal;
  source?: 'gemini' | 'fallback';
  status?: 'pending' | 'approved' | 'cancelled' | 'clarification' | 'infeasible' | 'info';
}

export type ActivePage =
  | 'overview'
  | 'timetable'
  | 'disruption-centre'
  | 'history'
  | 'notifications'
  | 'settings';
