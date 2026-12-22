import { DisruptionAnalysis, Lecture, Period, ResourceAvailability } from '../src/shared/types.js';
import { ALL_PERIODS, normalizeRoomName } from '../src/shared/initialData.js';
import { parseDisruptionFallback } from './fallbackParser.js';

const SYSTEM_INSTRUCTION = `You are ClassRescue AI, a timetable disruption extraction assistant for JSPM's RSCOE Computer Engineering Department.

Your ONLY job is to understand natural-language timetable disruption reports and extract structured JSON describing the unavailability.
NEVER invent teachers, rooms, labs, or schedule solutions. NEVER claim a timetable is clash-free.

Available periods (exact strings):
- "10–11" (10:00 AM to 11:00 AM)
- "11–12" (11:00 AM to 12:00 PM)
- "12–1" (12:00 PM to 1:00 PM)

Time mapping examples:
- "after 11", "post 11", "from 11", "11 onwards" => startTime: "11:00 AM", endTime: "1:00 PM", affectedPeriods: ["11–12", "12–1"]
- "from 12", "after 12", "post 12" => startTime: "12:00 PM", endTime: "1:00 PM", affectedPeriods: ["12–1"]
- "today", "all day", "PCs are down today" => startTime: "10:00 AM", endTime: "1:00 PM", affectedPeriods: ["10–11", "11–12", "12–1"]
- "10 to 11", "10-11" => ["10–11"]
- "11 to 12", "11-12" => ["11–12"]
- "12 to 1", "12-1" => ["12–1"]

Known faculty: Patil, Kulkarni, Joshi, Deshmukh
Known classrooms: 301, 302, 303
Known laboratories: Lab 1, Lab 2

If the user's message is ambiguous, missing the resource, refers to an unknown teacher/room/lab, or is missing the affected time period (unless they say "today", "down", "all day", etc.), set clarificationRequired: true and write a helpful clarificationQuestion.

If multiple known resources are mentioned as unavailable in the same message (e.g., "Lab 1 and Lab 2 are both down today"), put the first in resourceName/resourceType and the rest in secondaryResources.

Return strictly valid JSON matching this schema:
{
  "resourceType": "faculty" | "classroom" | "lab" | "unknown",
  "resourceName": string,
  "disruptionReason": string,
  "startTime": string | null,
  "endTime": string | null,
  "affectedPeriods": ("10–11" | "11–12" | "12–1")[],
  "clarificationRequired": boolean,
  "clarificationQuestion": string | null,
  "secondaryResources": [{ "resourceType": "faculty" | "classroom" | "lab", "resourceName": string, "affectedPeriods": ("10–11" | "11–12" | "12–1")[] }]
}`;

function sanitizePeriods(periods: unknown): Period[] {
  if (!Array.isArray(periods)) return [];
  const valid = new Set<string>(ALL_PERIODS);
  const result: Period[] = [];
  for (const p of periods) {
    if (typeof p !== 'string') continue;
    const normalized = p.replace(/-/g, '–').trim();
    if (valid.has(normalized) && !result.includes(normalized as Period)) {
      result.push(normalized as Period);
    }
  }
  return result;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0);
}

export async function analyzeDisruptionWithAI(
  message: string,
  conversationHistory: Array<{ role: string; content: string }>,
  currentSchedule: Lecture[],
  availableResources: ResourceAvailability[]
): Promise<{ analysis: DisruptionAnalysis; usedFallback: boolean; fallbackReason?: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';

  if (!apiKey) {
    return {
      analysis: parseDisruptionFallback(message, conversationHistory),
      usedFallback: true,
      fallbackReason: 'GEMINI_API_KEY not configured; using built-in local NLP parser.',
    };
  }

  try {
    const contextSummary = `Current approved timetable:\n${currentSchedule
      .map((l) => `- ${l.time}: ${l.className} ${l.subject} by ${l.faculty} in ${l.room}`)
      .join('\n')}\n\nAvailable resource pool:\n${availableResources
      .map((r) => `- ${r.resource} (${r.type}): free ${r.freeLabel}`)
      .join('\n')}`;

    const historyText = conversationHistory
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Coordinator' : 'Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = `${contextSummary}\n\nRecent conversation:\n${historyText || '(none)'}\n\nNew coordinator message:\n"${message}"`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error(`Gemini API error (${response.status}):`, errText);
      return {
        analysis: parseDisruptionFallback(message, conversationHistory),
        usedFallback: true,
        fallbackReason: `Gemini API returned HTTP ${response.status}; automatically switched to local fallback parser.`,
      };
    }

    const data = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty response from Gemini API.');
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;

    const resourceType =
      parsed.resourceType === 'faculty' ||
      parsed.resourceType === 'classroom' ||
      parsed.resourceType === 'lab' ||
      parsed.resourceType === 'unknown'
        ? parsed.resourceType
        : 'unknown';

    const resourceNameRaw = typeof parsed.resourceName === 'string' ? parsed.resourceName.trim() : '';
    const resourceName =
      resourceType === 'classroom' || resourceType === 'lab'
        ? normalizeRoomName(resourceNameRaw)
        : resourceNameRaw;

    const affectedPeriods = sanitizePeriods(parsed.affectedPeriods);
    const clarificationRequired =
      Boolean(parsed.clarificationRequired) ||
      resourceType === 'unknown' ||
      !resourceName ||
      affectedPeriods.length === 0;

    const analysis: DisruptionAnalysis = {
      resourceType,
      resourceName,
      disruptionReason:
        typeof parsed.disruptionReason === 'string' && parsed.disruptionReason.trim()
          ? parsed.disruptionReason.trim()
          : 'Resource unavailable',
      startTime: typeof parsed.startTime === 'string' ? parsed.startTime : null,
      endTime: typeof parsed.endTime === 'string' ? parsed.endTime : null,
      affectedPeriods,
      clarificationRequired,
      clarificationQuestion:
        clarificationRequired
          ? (typeof parsed.clarificationQuestion === 'string' && parsed.clarificationQuestion.trim()
              ? parsed.clarificationQuestion.trim()
              : "Could you specify which teacher, classroom, or laboratory is unavailable and during which period (10–11, 11–12, or 12–1)?")
          : null,
      confidence: 0.95,
      source: 'gemini',
      secondaryResources: Array.isArray(parsed.secondaryResources)
        ? parsed.secondaryResources
            .filter(
              (s): s is Record<string, unknown> =>
                typeof s === 'object' &&
                s !== null &&
                (s.resourceType === 'faculty' ||
                  s.resourceType === 'classroom' ||
                  s.resourceType === 'lab') &&
                typeof s.resourceName === 'string'
            )
            .map((s) => ({
              resourceType: s.resourceType as 'faculty' | 'classroom' | 'lab',
              resourceName:
                s.resourceType === 'faculty'
                  ? String(s.resourceName).trim()
                  : normalizeRoomName(String(s.resourceName)),
              affectedPeriods: sanitizePeriods(s.affectedPeriods).length
                ? sanitizePeriods(s.affectedPeriods)
                : affectedPeriods,
            }))
        : undefined,
    };

    return { analysis, usedFallback: false };
  } catch (error) {
    console.error('Gemini parsing failed, falling back to local parser:', error);
    return {
      analysis: parseDisruptionFallback(message, conversationHistory),
      usedFallback: true,
      fallbackReason: 'Gemini API unavailable; automatically used local fallback parser.',
    };
  }
}
