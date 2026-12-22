import { DisruptionAnalysis, Period } from '../src/shared/types.js';
import { ALL_PERIODS } from '../src/shared/initialData.js';

const KNOWN_FACULTY = ['Patil', 'Kulkarni', 'Joshi', 'Deshmukh'];
const KNOWN_LABS = ['Lab 1', 'Lab 2'];
const KNOWN_CLASSROOMS = ['301', '302', '303'];

function extractPeriods(text: string): {
  periods: Period[];
  startTime: string | null;
  endTime: string | null;
  explicitTime: boolean;
} {
  const lower = text.toLowerCase();

  // Explicit single ranges
  if (/\b10\s*[-–to]+\s*11\b/.test(lower)) {
    return { periods: ['10–11'], startTime: '10:00 AM', endTime: '11:00 AM', explicitTime: true };
  }
  if (/\b11\s*[-–to]+\s*12\b/.test(lower)) {
    return { periods: ['11–12'], startTime: '11:00 AM', endTime: '12:00 PM', explicitTime: true };
  }
  if (/\b12\s*[-–to]+\s*(1|13)\b/.test(lower)) {
    return { periods: ['12–1'], startTime: '12:00 PM', endTime: '1:00 PM', explicitTime: true };
  }
  if (/\b10\s*[-–to]+\s*12\b/.test(lower)) {
    return { periods: ['10–11', '11–12'], startTime: '10:00 AM', endTime: '12:00 PM', explicitTime: true };
  }
  if (/\b11\s*[-–to]+\s*(1|13)\b/.test(lower)) {
    return { periods: ['11–12', '12–1'], startTime: '11:00 AM', endTime: '1:00 PM', explicitTime: true };
  }
  if (/\b10\s*[-–to]+\s*(1|13)\b/.test(lower)) {
    return { periods: [...ALL_PERIODS], startTime: '10:00 AM', endTime: '1:00 PM', explicitTime: true };
  }

  // Natural phrases: "after 11", "post 11", "from 11", "11 onwards", "starting 11"
  if (/\b(after|post|from|starting|onwards|since|past)\s*(at\s*)?11(\s*:00)?\b/.test(lower) || /\b11\s*(onwards|am\s*onwards)\b/.test(lower)) {
    return { periods: ['11–12', '12–1'], startTime: '11:00 AM', endTime: '1:00 PM', explicitTime: true };
  }
  if (/\b(after|post|from|starting|onwards|since|past)\s*(at\s*)?12(\s*:00)?\b/.test(lower) || /\b12\s*(onwards|pm\s*onwards)\b/.test(lower)) {
    return { periods: ['12–1'], startTime: '12:00 PM', endTime: '1:00 PM', explicitTime: true };
  }
  if (/\b(after|post|from|starting|onwards|since)\s*(at\s*)?10(\s*:00)?\b/.test(lower)) {
    return { periods: [...ALL_PERIODS], startTime: '10:00 AM', endTime: '1:00 PM', explicitTime: true };
  }

  // "before 12", "till 12", "until 12"
  if (/\b(before|till|until|upto|up\s+to)\s*11\b/.test(lower)) {
    return { periods: ['10–11'], startTime: '10:00 AM', endTime: '11:00 AM', explicitTime: true };
  }
  if (/\b(before|till|until|upto|up\s+to)\s*12\b/.test(lower)) {
    return { periods: ['10–11', '11–12'], startTime: '10:00 AM', endTime: '12:00 PM', explicitTime: true };
  }

  // "today", "all day", "whole day", "entire day", "full day", "down", "out of order", "crashed"
  if (/\b(all\s*day|whole\s*day|entire\s*day|full\s*day|today|down|not\s*working|crashed|broken|out\s*of\s*order|maintenance)\b/.test(lower)) {
    return { periods: [...ALL_PERIODS], startTime: '10:00 AM', endTime: '1:00 PM', explicitTime: true };
  }

  return { periods: [], startTime: null, endTime: null, explicitTime: false };
}

function extractReason(text: string, resourceType: 'faculty' | 'classroom' | 'lab'): string {
  const lower = text.toLowerCase();
  if (resourceType === 'faculty') {
    if (/\bleave\b/.test(lower)) return 'Faculty on leave';
    if (/\bsick|ill|unwell|medical|fever\b/.test(lower)) return 'Medical leave';
    if (/\bmeeting\b/.test(lower)) return 'Faculty in meeting';
    if (/\babsent\b/.test(lower)) return 'Faculty absent';
    if (/\bemergency\b/.test(lower)) return 'Personal emergency';
    if (/\blate|delayed|traffic\b/.test(lower)) return 'Faculty delayed / unavailable';
    return 'Faculty unavailable';
  }
  if (resourceType === 'lab') {
    if (/\bpc|computer|system|machine|power|electricity|server|network|wifi|internet\b/.test(lower)) {
      return 'Laboratory computers/infrastructure down';
    }
    if (/\bmaintenance|repair\b/.test(lower)) return 'Laboratory under maintenance';
    return 'Laboratory unavailable';
  }
  if (/\bprojector|ac|power|electricity|maintenance|repair\b/.test(lower)) {
    return 'Classroom facility issue / maintenance';
  }
  if (/\bexam|event|seminar|booked|occupied\b/.test(lower)) {
    return 'Classroom occupied for another event';
  }
  return 'Classroom unavailable';
}

export function parseDisruptionFallback(
  message: string,
  conversationHistory: Array<{ role: string; content: string }> = []
): DisruptionAnalysis {
  const combinedText = message.trim();
  const lower = combinedText.toLowerCase();

  // Check for matched known faculty, labs, classrooms
  const matchedFaculty = KNOWN_FACULTY.filter((name) =>
    new RegExp(`\\b${name}\\b`, 'i').test(combinedText)
  );
  const matchedLabs = KNOWN_LABS.filter((lab) =>
    new RegExp(`\\b${lab.replace(/\s+/, '\\s*')}\\b`, 'i').test(combinedText)
  );
  const matchedClassrooms = KNOWN_CLASSROOMS.filter((room) =>
    new RegExp(`\\b(room\\s*)?${room}\\b`, 'i').test(combinedText)
  );

  let foundResources: Array<{
    resourceType: 'faculty' | 'classroom' | 'lab';
    resourceName: string;
  }> = [
    ...matchedFaculty.map((name) => ({ resourceType: 'faculty' as const, resourceName: name })),
    ...matchedLabs.map((name) => ({ resourceType: 'lab' as const, resourceName: name })),
    ...matchedClassrooms.map((name) => ({ resourceType: 'classroom' as const, resourceName: name })),
  ];

  // Follow-up support: if the current message only supplies time or only supplies resource,
  // check the last user message when previous assistant asked for clarification.
  const lastAssistant = [...conversationHistory].reverse().find((m) => m.role === 'assistant');
  const prevUser = [...conversationHistory].reverse().find((m) => m.role === 'user');

  let timeInfo = extractPeriods(combinedText);

  if (
    lastAssistant &&
    /which\s+(teacher|faculty|room|classroom|lab|resource)|during\s+which\s+(time|period)/i.test(
      lastAssistant.content
    ) &&
    prevUser
  ) {
    if (foundResources.length === 0) {
      const prevFac = KNOWN_FACULTY.filter((n) => new RegExp(`\\b${n}\\b`, 'i').test(prevUser.content));
      const prevLab = KNOWN_LABS.filter((l) => new RegExp(`\\b${l.replace(/\s+/, '\\s*')}\\b`, 'i').test(prevUser.content));
      const prevRoom = KNOWN_CLASSROOMS.filter((r) => new RegExp(`\\b(room\\s*)?${r}\\b`, 'i').test(prevUser.content));
      foundResources = [
        ...prevFac.map((name) => ({ resourceType: 'faculty' as const, resourceName: name })),
        ...prevLab.map((name) => ({ resourceType: 'lab' as const, resourceName: name })),
        ...prevRoom.map((name) => ({ resourceType: 'classroom' as const, resourceName: name })),
      ];
    }
    if (!timeInfo.explicitTime) {
      timeInfo = extractPeriods(prevUser.content);
    }
  }

  // Check for unknown room/lab/faculty explicitly mentioned
  if (foundResources.length === 0) {
    const unknownLab = combinedText.match(/\blab\s*(\d+)\b/i);
    if (unknownLab) {
      return {
        resourceType: 'unknown',
        resourceName: `Lab ${unknownLab[1]}`,
        disruptionReason: 'Unknown laboratory',
        startTime: timeInfo.startTime,
        endTime: timeInfo.endTime,
        affectedPeriods: timeInfo.periods,
        clarificationRequired: true,
        clarificationQuestion: `I couldn't find "Lab ${unknownLab[1]}" in the current timetable. Known laboratories are Lab 1 and Lab 2. Which laboratory is unavailable, and during which period?`,
        confidence: 0.4,
        source: 'fallback',
      };
    }

    const unknownRoom = combinedText.match(/\broom\s*(\d+)\b/i);
    if (unknownRoom) {
      return {
        resourceType: 'unknown',
        resourceName: `Room ${unknownRoom[1]}`,
        disruptionReason: 'Unknown classroom',
        startTime: timeInfo.startTime,
        endTime: timeInfo.endTime,
        affectedPeriods: timeInfo.periods,
        clarificationRequired: true,
        clarificationQuestion: `I couldn't find "Room ${unknownRoom[1]}" in the department schedule. Known rooms are 301, 302, 303, Lab 1, and Lab 2. Could you clarify which room is affected?`,
        confidence: 0.4,
        source: 'fallback',
      };
    }

    const unknownFaculty = combinedText.match(/\b([A-Z][a-z]+)\s+(?:sir|ma'?am|madam|prof(?:essor)?)\b/i);
    if (unknownFaculty) {
      return {
        resourceType: 'unknown',
        resourceName: unknownFaculty[1],
        disruptionReason: 'Unknown faculty member',
        startTime: timeInfo.startTime,
        endTime: timeInfo.endTime,
        affectedPeriods: timeInfo.periods,
        clarificationRequired: true,
        clarificationQuestion: `I couldn't find faculty member "${unknownFaculty[1]}" in today's schedule. Registered faculty are Patil, Kulkarni, Joshi, and Deshmukh. Who is unavailable, and for which time period?`,
        confidence: 0.4,
        source: 'fallback',
      };
    }

    // Generic ambiguous message (e.g., "Something happened with the timetable.")
    return {
      resourceType: 'unknown',
      resourceName: '',
      disruptionReason: combinedText,
      startTime: null,
      endTime: null,
      affectedPeriods: [],
      clarificationRequired: true,
      clarificationQuestion:
        "I'd be happy to help rescue today's timetable, but I need more details. Which teacher, classroom, or laboratory is unavailable (e.g., Patil, Kulkarni, Joshi, Deshmukh, Room 302, Lab 2), and during which period (10–11, 11–12, or 12–1)?",
      confidence: 0.1,
      source: 'fallback',
    };
  }

  // If we found a resource, check if time period is clear
  const primary = foundResources[0];
  if (!timeInfo.explicitTime) {
    // If a specific disruption wording strongly implies the whole day, handle it; otherwise ask clarification
    if (/\b(leave|absent|sick|unavailable|not around|won't be around|cannot come|can't come|won't come)\b/.test(lower)) {
      return {
        resourceType: primary.resourceType,
        resourceName: primary.resourceName,
        disruptionReason: extractReason(combinedText, primary.resourceType),
        startTime: null,
        endTime: null,
        affectedPeriods: [],
        clarificationRequired: true,
        clarificationQuestion: `Got it — ${primary.resourceName} is unavailable. During which time period(s) should I reschedule classes? (10–11, 11–12, 12–1, after 11, or all day?)`,
        confidence: 0.6,
        source: 'fallback',
      };
    }

    // Lab/room default if clearly broken/down was handled in extractPeriods
    return {
      resourceType: primary.resourceType,
      resourceName: primary.resourceName,
      disruptionReason: extractReason(combinedText, primary.resourceType),
      startTime: null,
      endTime: null,
      affectedPeriods: [],
      clarificationRequired: true,
      clarificationQuestion: `I noticed you mentioned ${primary.resourceName}, but could you clarify the issue and which period is affected (10–11, 11–12, 12–1, or all day)?`,
      confidence: 0.5,
      source: 'fallback',
    };
  }

  const secondaryResources = foundResources.slice(1).map((r) => ({
    resourceType: r.resourceType,
    resourceName: r.resourceName,
    affectedPeriods: timeInfo.periods,
  }));

  return {
    resourceType: primary.resourceType,
    resourceName: primary.resourceName,
    disruptionReason: extractReason(combinedText, primary.resourceType),
    startTime: timeInfo.startTime,
    endTime: timeInfo.endTime,
    affectedPeriods: timeInfo.periods,
    clarificationRequired: false,
    clarificationQuestion: null,
    confidence: 0.9,
    source: 'fallback',
    secondaryResources: secondaryResources.length > 0 ? secondaryResources : undefined,
  };
}
