import React, { useState } from 'react';
import {
  Clock,
  FlaskConical,
  Search,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ArrowRightLeft,
} from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { ALL_PERIODS, formatRoomLabel } from '../shared/initialData';

const STATUS_STYLES: Record<string, string> = {
  Normal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Affected: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  Rescheduled: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Unresolved: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const LiveTimetablePage: React.FC = () => {
  const { timetable, blockedResources, activeProposal, setActivePage } = useClassRescue();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const affectedIds = new Set(activeProposal?.affectedLectures.map((l) => l.id) ?? []);

  const enriched = timetable.map((lec) => {
    const isAffectedNow = affectedIds.has(lec.id);
    const displayStatus = isAffectedNow
      ? activeProposal && !activeProposal.feasible
        ? 'Unresolved'
        : 'Affected'
      : lec.status;
    return { ...lec, displayStatus };
  });

  const filtered = enriched.filter((lec) => {
    if (statusFilter !== 'ALL' && lec.displayStatus !== statusFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      lec.className.toLowerCase().includes(q) ||
      lec.subject.toLowerCase().includes(q) ||
      lec.faculty.toLowerCase().includes(q) ||
      lec.room.toLowerCase().includes(q) ||
      lec.time.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Live Timetable</h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time department schedule reflecting every approved AI recovery action.
          </p>
        </div>
        <button
          onClick={() => setActivePage('disruption-centre')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          Report New Disruption
        </button>
      </div>

      {/* Active Blocked Resources Strip */}
      {blockedResources.length > 0 && (
        <div className="glass-panel rounded-xl p-4 border-amber-500/30 bg-amber-500/5 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold mr-2">
            <AlertTriangle className="w-4 h-4" />
            Active Constraints:
          </div>
          {blockedResources.map((b) => (
            <span
              key={b.id}
              className="px-2.5 py-1 rounded-full text-xs bg-amber-500/15 text-amber-200 border border-amber-500/30"
            >
              {b.resourceName} unavailable ({b.periods.join(', ')})
            </span>
          ))}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by class, subject, faculty, or room..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500/60"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {['ALL', 'Normal', 'Affected', 'Rescheduled', 'Unresolved'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                statusFilter === st
                  ? 'bg-indigo-600/25 border-indigo-500/40 text-indigo-200'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {st === 'ALL' ? 'All Statuses' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Period Grid Visual View */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {ALL_PERIODS.map((period) => {
          const items = enriched.filter((l) => l.time === period);
          return (
            <div key={period} className="glass-panel rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-800/80">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Clock className="w-4 h-4 text-indigo-400" />
                  {period}
                </div>
                <span className="text-xs text-slate-500">{items.length} lecture(s)</span>
              </div>
              {items.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  No lectures scheduled
                </div>
              ) : (
                items.map((lec) => (
                  <div
                    key={lec.id}
                    className={`rounded-xl p-3.5 border transition-all ${
                      lec.displayStatus === 'Rescheduled'
                        ? 'bg-blue-500/10 border-blue-500/30'
                        : lec.displayStatus === 'Affected'
                          ? 'bg-orange-500/10 border-orange-500/30'
                          : lec.displayStatus === 'Unresolved'
                            ? 'bg-rose-500/10 border-rose-500/30'
                            : 'bg-slate-900/70 border-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-white tracking-wide">
                        {lec.className}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          STATUS_STYLES[lec.displayStatus]
                        }`}
                      >
                        {lec.displayStatus}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      {lec.isLab && <FlaskConical className="w-3.5 h-3.5 text-cyan-400" />}
                      {lec.subject}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
                      <span>{lec.faculty}</span>
                      <span className="px-2 py-0.5 rounded bg-slate-800/80 text-slate-200 font-medium">
                        {formatRoomLabel(lec.room)}
                      </span>
                    </div>
                    {lec.original && (
                      <div className="mt-2 pt-2 border-t border-slate-700/50 text-[11px] text-blue-300/90 flex items-center gap-1.5">
                        <ArrowRightLeft className="w-3 h-3 shrink-0" />
                        <span>
                          Originally {lec.original.time}, {lec.original.faculty},{' '}
                          {formatRoomLabel(lec.original.room)}
                        </span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>

      {/* Full Table View */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">Structured Schedule Table</h2>
          <span className="text-xs text-emerald-400 inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Source of Truth Active
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b border-slate-800/60 bg-slate-900/40">
                <th className="px-5 py-3 font-medium">Time</th>
                <th className="px-5 py-3 font-medium">Class</th>
                <th className="px-5 py-3 font-medium">Subject</th>
                <th className="px-5 py-3 font-medium">Faculty</th>
                <th className="px-5 py-3 font-medium">Room</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filtered.map((lec) => (
                <tr key={lec.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-white whitespace-nowrap">
                    {lec.time}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-white">{lec.className}</td>
                  <td className="px-5 py-3.5 text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      {lec.isLab && <FlaskConical className="w-3.5 h-3.5 text-cyan-400" />}
                      {lec.subject}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-300">{lec.faculty}</td>
                  <td className="px-5 py-3.5 text-slate-300">{formatRoomLabel(lec.room)}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        STATUS_STYLES[lec.displayStatus]
                      }`}
                    >
                      {lec.displayStatus}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-slate-400">
                    {lec.original
                      ? `Moved from ${lec.original.time}, ${lec.original.faculty}, ${formatRoomLabel(lec.original.room)}`
                      : 'As originally scheduled'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
