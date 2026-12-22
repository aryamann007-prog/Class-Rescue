import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { analyzeDisruptionWithAI, isGeminiConfigured } from './gemini.js';
import {
  INITIAL_AVAILABLE_RESOURCES,
  INITIAL_FACULTY,
  INITIAL_ROOMS,
  INITIAL_TIMETABLE,
} from '../src/shared/initialData.js';
import { generateStudentNotification, solveDisruption } from '../src/shared/scheduler.js';
import { validateSchedule } from '../src/shared/validator.js';
import { BlockedResource, Lecture, ResourceAvailability } from '../src/shared/types.js';

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(cors());
app.use(express.json({ limit: '2mb' }));

// Health & AI status endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'ClassRescue API',
    aiMode: isGeminiConfigured() ? 'gemini' : 'fallback',
    geminiModel: isGeminiConfigured() ? process.env.GEMINI_MODEL || 'gemini-2.5-flash' : null,
    timestamp: new Date().toISOString(),
  });
});

// Initial dataset endpoint
app.get('/api/initial-data', (_req, res) => {
  res.json({
    timetable: INITIAL_TIMETABLE,
    availableResources: INITIAL_AVAILABLE_RESOURCES,
    faculty: INITIAL_FACULTY,
    rooms: INITIAL_ROOMS,
  });
});

// Main AI Disruption Analysis + Deterministic Scheduling + Independent Validation endpoint
app.post('/api/disruptions/analyze', async (req, res) => {
  try {
    const {
      message,
      conversationHistory = [],
      currentSchedule = INITIAL_TIMETABLE,
      availableResources = INITIAL_AVAILABLE_RESOURCES,
      blockedResources = [],
    } = req.body as {
      message: string;
      conversationHistory?: Array<{ role: string; content: string }>;
      currentSchedule?: Lecture[];
      availableResources?: ResourceAvailability[];
      blockedResources?: BlockedResource[];
    };

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Please provide a disruption description message.' });
      return;
    }

    // Step 1: AI understands the disruption in natural language -> structured JSON
    const { analysis, usedFallback, fallbackReason } = await analyzeDisruptionWithAI(
      message.trim(),
      conversationHistory,
      currentSchedule,
      availableResources
    );

    if (analysis.clarificationRequired) {
      res.json({
        type: 'clarification',
        analysis,
        usedFallback,
        fallbackReason,
        assistantMessage:
          analysis.clarificationQuestion ||
          'Could you specify which teacher, classroom, or laboratory is unavailable and during which period?',
      });
      return;
    }

    // Step 2: Deterministic scheduling engine finds the best solution
    // Step 3: Independent validator checks the complete proposed timetable
    const proposal = solveDisruption(
      currentSchedule,
      availableResources,
      INITIAL_ROOMS,
      INITIAL_FACULTY,
      blockedResources,
      analysis
    );

    const typeLabel =
      analysis.resourceType === 'faculty'
        ? 'teacher availability'
        : analysis.resourceType === 'lab'
          ? 'laboratory unavailability'
          : 'classroom unavailability';

    let assistantMessage = '';
    if (proposal.affectedLectures.length === 0) {
      assistantMessage = `I've analysed the ${typeLabel} issue for ${analysis.resourceName} (${analysis.affectedPeriods.join(', ')}), and no scheduled lectures are currently affected.`;
    } else if (proposal.feasible) {
      const affectedList = proposal.affectedLectures
        .map((l) => `• ${l.className} ${l.subject} (${l.time}) — ${l.faculty}, ${l.room}`)
        .join('\n');
      assistantMessage = `I've identified a ${typeLabel} issue.\n\nResource: ${analysis.resourceName}\n${analysis.startTime ? `Unavailable from: ${analysis.startTime}\n` : ''}Affected Period(s): ${analysis.affectedPeriods.join(', ')}\n\nAffected class(es):\n${affectedList}\n\nI've generated an alternative timetable using the scheduling engine and independently verified it with zero conflicts. Please review the comparison panel and approve to update the live timetable.`;
    } else {
      assistantMessage = `I've identified a ${typeLabel} issue for ${analysis.resourceName} (${analysis.affectedPeriods.join(', ')}), affecting ${proposal.affectedLectures
        .map((l) => `${l.className} ${l.subject} (${l.time})`)
        .join(', ')}.\n\nNo Feasible Solution Found: ${proposal.infeasibleReason}`;
    }

    res.json({
      type: proposal.feasible ? 'proposal' : 'infeasible',
      analysis,
      proposal,
      usedFallback,
      fallbackReason,
      assistantMessage,
    });
  } catch (error) {
    console.error('Error in /api/disruptions/analyze:', error);
    res.status(500).json({ error: 'Failed to analyse disruption. Please try again.' });
  }
});

// Independent validation endpoint
app.post('/api/schedule/validate', (req, res) => {
  try {
    const {
      schedule,
      availableResources = INITIAL_AVAILABLE_RESOURCES,
      blockedResources = [],
    } = req.body as {
      schedule: Lecture[];
      availableResources?: ResourceAvailability[];
      blockedResources?: BlockedResource[];
    };

    if (!Array.isArray(schedule)) {
      res.status(400).json({ error: 'schedule must be an array of lectures.' });
      return;
    }

    const result = validateSchedule(
      schedule,
      availableResources,
      INITIAL_ROOMS,
      blockedResources,
      INITIAL_TIMETABLE
    );
    res.json(result);
  } catch (error) {
    console.error('Error in /api/schedule/validate:', error);
    res.status(500).json({ error: 'Validation failed.' });
  }
});

// Generate student notifications for approved changes
app.post('/api/notifications/generate', (req, res) => {
  try {
    const { changes, historyId } = req.body;
    if (!Array.isArray(changes)) {
      res.status(400).json({ error: 'changes must be an array.' });
      return;
    }
    const notifications = changes.map((c) =>
      generateStudentNotification(c, historyId || `hist-${Date.now()}`)
    );
    res.json({ notifications });
  } catch (error) {
    console.error('Error in /api/notifications/generate:', error);
    res.status(500).json({ error: 'Failed to generate notifications.' });
  }
});

// Serve built frontend in standalone production (non-Vercel)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../../dist');
if (!process.env.VERCEL && fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(
      `ClassRescue API running on http://localhost:${PORT} (AI mode: ${
        isGeminiConfigured() ? `Gemini (${process.env.GEMINI_MODEL || 'gemini-2.5-flash'})` : 'Local Fallback NLP Parser'
      })`
    );
  });
}

export default app;
