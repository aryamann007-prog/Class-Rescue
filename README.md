# ClassRescue

> **When schedules break, we rescue the day.**  
> Built for **AIgnite 2026** — JSPM's RSCOE, Computer Engineering Department.

ClassRescue is an AI-powered smart timetable recovery platform that understands unexpected timetable disruptions in natural language, identifies affected classes, computes valid replacements using a deterministic scheduling engine, independently validates the complete schedule for conflicts, generates student announcements, and handles multiple sequential disruptions without overwriting prior approved changes.

## Features

- **AI Disruption Centre** — Natural-language conversational interface powered by the **Google Gemini API** (with automatic fallback to a built-in local NLP parser when no API key is configured).
- **Deterministic Scheduling Engine** — Computes clash-free replacements strictly from the official resource pool without inventing teachers, rooms, or labs.
- **Independent Conflict Validator** — Runs `validateTeacherConflicts`, `validateClassConflicts`, `validateRoomConflicts`, `validateResourceAvailability`, `validateLabRequirements`, and `validateSchedule` before any change can be approved.
- **Multiple Sequential Disruptions** — Each new disruption runs against the latest approved timetable, preserving previous reschedules.
- **Live Timetable & Overview Dashboard** — Colour-coded statuses (`Normal`, `Affected`, `Rescheduled`, `Unresolved`) and dynamic statistics.
- **Student Notification Generator** — Auto-drafts copyable student announcements after every approval.
- **Change History & Settings** — Full audit trail, resource roster, AI engine status, and Reset Demonstration Data control.

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables (optional for Gemini AI)
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Add your Google Gemini API key from [Google AI Studio](https://aistudio.google.com/):
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
PORT=3001
```
> **Note:** Leave `GEMINI_API_KEY` blank to run using the built-in local fallback natural-language parser. All official hackathon scenarios work out of the box either way. API keys stay strictly on the Express backend and are never exposed to the frontend.

### 3. Run in development mode
Starts both the Express backend (`http://localhost:3001`) and Vite React frontend (`http://localhost:5173`):
```bash
npm run dev
```

### 4. Run automated scenario tests
```bash
npm run test:engine
```

### 5. Build and run for production
```bash
npm run build
npm start
```
The Express server automatically serves the built React app from `dist/` on `http://localhost:3001`.

## Deployment

- **Render / Railway / Fly.io**: Set Build Command to `npm install && npm run build`, Start Command to `npm start`, and add `GEMINI_API_KEY` (optional) as a server environment variable.
- **Docker**: Use `node:22-alpine`, run `npm ci && npm run build`, expose `3001`, and run `npm start`.
