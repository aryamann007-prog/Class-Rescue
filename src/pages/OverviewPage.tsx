import React from 'react';
import {
  BookOpen,
  Users,
  DoorOpen,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  ArrowRight,
  Clock,
  FlaskConical,
  Building2,
} from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { formatRoomLabel } from '../shared/initialData';

const STATUS_BADGE: Record<string, string> = {
  Normal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  Affected: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  Rescheduled: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  Unresolved: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
};

export const OverviewPage: React.FC = () => {
  const {
    timetable,
    availableResources,
    history,
    stats,
    setActivePage,
  } = useClassRescue();

  const availableFaculty = availableResources.filter((r) => r.type === 'faculty');
  const availableRooms = availableResources.filter(
    (r) => r.type === 'classroom' || r.type === 'lab'
  );
  const rescheduledLectures = timetable.filter((l) => l.status === 'Rescheduled');
  const recentHistory = history.slice(0, 4);

  const statCards = [
    {
      label: 'Total Lectures',
      value: stats.totalLectures,
      icon: BookOpen,
      accent: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
    },
    {
      label: 'Total Faculty',
      value: stats.totalFaculty,
      icon: Users,
      accent: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      label: 'Total Rooms',
      value: stats.totalRooms,
      icon: DoorOpen,
      accent: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
    },
    {
      label: 'Active Disruptions',
      value: stats.activeDisruptions,
      icon: AlertTriangle,
      accent: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
    },
    {
      label: 'Resolved Disruptions',
      value: stats.resolvedDisruptions,
      icon: CheckCircle2,
      accent: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      label: 'Unresolved Disruptions',
      value: stats.unresolvedDisruptions,
      icon: XCircle,
      accent: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="glass-panel rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-indigo-500/20">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Timetable Recovery System
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Operations Overview
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Live snapshot of today&apos;s Computer Engineering schedule, resource availability, and recovery actions.
          </p>
        </div>
        <button
          onClick={() => setActivePage('disruption-centre')}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          Report Disruption
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="glass-panel glass-panel-hover rounded-2xl p-4 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${card.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="text-3xl font-bold text-white tracking-tight">{card.value}</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">{card.label}</div>
            </div>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Today's Timetable Preview */}
        <div className="lg:col-span-2 glass-panel rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Today&apos;s Timetable Preview</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Current approved schedule (source of truth for future disruptions)
              </p>
            </div>
            <button
              onClick={() => setActivePage('timetable')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              Open Live View
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {timetable.map((lec) => (
                  <tr key={lec.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-200 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        {lec.time}
                      </span>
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
                          STATUS_BADGE[lec.status] ?? STATUS_BADGE.Normal
                        }`}
                      >
                        {lec.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Disruption Activity */}
        <div className="glass-panel rounded-2xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent Disruption Activity</h2>
            <button
              onClick={() => setActivePage('history')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
            >
              View All
            </button>
          </div>
          <div className="p-5 flex-1">
            {recentHistory.length === 0 ? (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center text-slate-500">
                <CheckCircle2 className="w-8 h-8 text-emerald-500/40 mb-2" />
                <p className="text-sm font-medium text-slate-300">All schedules running smoothly</p>
                <p className="text-xs mt-1">
                  No disruptions reported yet. Use Report Disruption to rescue any sudden changes.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentHistory.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-semibold text-white truncate">
                        {item.analysis.resourceName || 'Unknown Resource'}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          item.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : item.status === 'No Solution'
                              ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                              : 'bg-slate-700/50 text-slate-300 border-slate-600'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-2">{item.description}</p>
                    <div className="text-[11px] text-slate-500 mt-1.5">
                      {new Date(item.timestamp).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      • {item.affectedClasses.join(', ') || 'No affected classes'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recently Rescheduled Classes */}
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-400" />
            Recently Rescheduled Classes
          </h3>
          {rescheduledLectures.length === 0 ? (
            <p className="text-xs text-slate-500 py-4">
              No lectures have been rescheduled yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {rescheduledLectures.map((l) => (
                <div
                  key={l.id}
                  className="p-3 rounded-xl bg-blue-500/5 border border-blue-500/20 text-xs"
                >
                  <div className="font-semibold text-white">
                    {l.className} • {l.subject}
                  </div>
                  <div className="text-slate-300 mt-1">
                    Now: {l.time} • {l.faculty} • {formatRoomLabel(l.room)}
                  </div>
                  {l.original && (
                    <div className="text-slate-500 mt-0.5 line-through">
                      Was: {l.original.time} • {l.original.faculty} • {formatRoomLabel(l.original.room)}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Available Teachers */}
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-400" />
            Available Teachers
          </h3>
          <div className="space-y-2.5">
            {availableFaculty.map((fac) => (
              <div
                key={fac.resource}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80"
              >
                <span className="text-sm font-medium text-slate-200">{fac.resource}</span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  Free {fac.freeLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Available Rooms */}
        <div className="glass-panel rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-cyan-400" />
            Available Rooms &amp; Labs
          </h3>
          <div className="space-y-2.5">
            {availableRooms.map((rm) => (
              <div
                key={rm.resource}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-900/60 border border-slate-800/80"
              >
                <div className="flex items-center gap-2">
                  {rm.type === 'lab' ? (
                    <FlaskConical className="w-4 h-4 text-cyan-400" />
                  ) : (
                    <DoorOpen className="w-4 h-4 text-slate-400" />
                  )}
                  <span className="text-sm font-medium text-slate-200">
                    {formatRoomLabel(rm.resource)}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  Free {rm.freeLabel}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
