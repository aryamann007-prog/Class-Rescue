import React, { useState } from 'react';
import {
  Users,
  DoorOpen,
  FlaskConical,
  RotateCcw,
  Building2,
  Cpu,
  AlertTriangle,
} from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { DEPARTMENT_INFO } from '../shared/initialData';

export const SettingsPage: React.FC = () => {
  const { faculty, rooms, availableResources, aiHealth, resetDemoData } = useClassRescue();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const classrooms = rooms.filter((r) => r.type === 'classroom');
  const labs = rooms.filter((r) => r.type === 'lab');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Settings &amp; Resources</h1>
          <p className="text-sm text-slate-400 mt-1">
            Official department roster, rooms, laboratories, resource availability, and demo controls.
          </p>
        </div>
        <button
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-200 text-sm font-medium transition-colors shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          Reset Demonstration Data
        </button>
      </div>

      {/* Department & AI Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-400" />
            Department Information
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Institution</span>
              <span className="font-medium text-white">{DEPARTMENT_INFO.college}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Department</span>
              <span className="font-medium text-white">{DEPARTMENT_INFO.department}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Event</span>
              <span className="font-medium text-indigo-300">{DEPARTMENT_INFO.event}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Coordinator</span>
              <span className="font-medium text-white">{DEPARTMENT_INFO.coordinator}</span>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400" />
            AI Engine Status
          </h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Backend API</span>
              <span className={aiHealth.online ? 'text-emerald-400 font-medium' : 'text-amber-400 font-medium'}>
                {aiHealth.online ? 'Connected' : 'Checking / Offline'}
              </span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-800/60">
              <span className="text-slate-400">Parser Mode</span>
              <span className="font-medium text-white">
                {aiHealth.aiMode === 'gemini' ? 'Google Gemini API' : 'Local NLP Fallback'}
              </span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-400">Model</span>
              <span className="font-mono text-xs text-slate-300">
                {aiHealth.geminiModel || 'Built-in deterministic NLP parser'}
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-500 pt-1">
            To enable live Gemini parsing, set <code className="text-slate-300">GEMINI_API_KEY</code> in your server <code className="text-slate-300">.env</code> file and restart the backend. Keys are never exposed to the browser.
          </p>
        </div>
      </div>

      {/* Faculty List */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center gap-2">
          <Users className="w-4 h-4 text-indigo-400" />
          <h2 className="text-base font-semibold text-white">Faculty Roster</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-slate-800/60 bg-slate-900/40">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Department</th>
                <th className="px-5 py-3 font-medium">Expertise</th>
                <th className="px-5 py-3 font-medium">Lab Eligible</th>
                <th className="px-5 py-3 font-medium">Free Periods</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {faculty.map((f) => (
                <tr key={f.name}>
                  <td className="px-5 py-3.5 font-semibold text-white">{f.name}</td>
                  <td className="px-5 py-3.5 text-slate-300">{f.department}</td>
                  <td className="px-5 py-3.5 text-slate-300">{f.expertise.join(', ')}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs border ${
                        f.canSuperviseLab
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {f.canSuperviseLab ? 'Yes' : 'No'}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-indigo-300">
                    {f.freePeriods.length > 0 ? f.freePeriods.join(', ') : 'Scheduled'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rooms & Labs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
            <DoorOpen className="w-4 h-4 text-blue-400" />
            Classrooms
          </h2>
          <div className="space-y-2.5">
            {classrooms.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-slate-800"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{r.displayName}</div>
                  <div className="text-xs text-slate-500">Capacity: {r.capacity} students</div>
                </div>
                <span className="text-xs text-slate-300">
                  {r.freePeriods.length > 0 ? `Free: ${r.freePeriods.join(', ')}` : 'Scheduled'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <h2 className="text-base font-semibold text-white mb-3 flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-cyan-400" />
            Laboratories
          </h2>
          <div className="space-y-2.5">
            {labs.map((r) => (
              <div
                key={r.name}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/70 border border-slate-800"
              >
                <div>
                  <div className="text-sm font-semibold text-white">{r.displayName}</div>
                  <div className="text-xs text-slate-500">Capacity: {r.capacity} workstations</div>
                </div>
                <span className="text-xs text-cyan-300">
                  {r.freePeriods.length > 0 ? `Free: ${r.freePeriods.join(', ')}` : 'Scheduled'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Resource Availability Summary */}
      <div className="glass-panel rounded-2xl p-5">
        <h2 className="text-base font-semibold text-white mb-3">
          Official Free Resource Pool
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
          {availableResources.map((r) => (
            <div
              key={r.resource}
              className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-center"
            >
              <div className="text-sm font-semibold text-white">{r.resource}</div>
              <div className="text-[11px] uppercase tracking-wider text-slate-500 mt-0.5">
                {r.type}
              </div>
              <div className="mt-2 inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                {r.freeLabel}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-2xl max-w-md w-full p-6 border-rose-500/30 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Reset Demonstration Data?</h3>
                <p className="text-sm text-slate-400 mt-1">
                  This will restore the official initial timetable, clear all disruption history, notifications, and chat messages.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  resetDemoData();
                  setConfirmOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold"
              >
                Yes, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
