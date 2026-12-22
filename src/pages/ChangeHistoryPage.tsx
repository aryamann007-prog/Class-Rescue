import React, { useState } from 'react';
import {
  History as HistoryIcon,
  CheckCircle2,
  XCircle,
  Ban,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { formatRoomLabel } from '../shared/initialData';

export const ChangeHistoryPage: React.FC = () => {
  const { history } = useClassRescue();
  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Change History</h1>
        <p className="text-sm text-slate-400 mt-1">
          Audit timeline of every reported disruption, validation result, and coordinator approval decision.
        </p>
      </div>

      {history.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <HistoryIcon className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No timetable changes yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Approved reschedules, cancelled proposals, and infeasible attempts will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {history.map((entry) => {
            const isOpen = expandedId === entry.id;
            return (
              <div key={entry.id} className="glass-panel rounded-2xl overflow-hidden">
                <button
                  onClick={() => setExpandedId(isOpen ? null : entry.id)}
                  className="w-full p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-slate-800/30 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        entry.status === 'Approved'
                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                          : entry.status === 'No Solution'
                            ? 'bg-rose-500/15 border-rose-500/30 text-rose-400'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      {entry.status === 'Approved' && <CheckCircle2 className="w-4 h-4" />}
                      {entry.status === 'No Solution' && <XCircle className="w-4 h-4" />}
                      {entry.status === 'Cancelled' && <Ban className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-white text-sm">{entry.description}</div>
                      <div className="text-xs text-slate-400 mt-1 flex flex-wrap items-center gap-2">
                        <span>{new Date(entry.timestamp).toLocaleString()}</span>
                        <span>•</span>
                        <span>Resource: {entry.analysis.resourceName || 'N/A'}</span>
                        <span>•</span>
                        <span>Periods: {entry.analysis.affectedPeriods.join(', ') || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        entry.validationStatus === 'VALID'
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {entry.validationStatus}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                        entry.status === 'Approved'
                          ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                          : entry.status === 'No Solution'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            : 'bg-slate-700/60 text-slate-300 border-slate-600'
                      }`}
                    >
                      {entry.status}
                    </span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 ml-1" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 ml-1" />
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-2 border-t border-slate-800/80 bg-slate-950/40 space-y-3">
                    <div className="text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">Affected Classes: </span>
                      {entry.affectedClasses.join(', ') || 'None'}
                    </div>

                    {entry.infeasibleReason && (
                      <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                        {entry.infeasibleReason}
                      </div>
                    )}

                    {entry.changes.length > 0 && (
                      <div className="space-y-2">
                        {entry.changes.map((c) => (
                          <div
                            key={c.lectureId}
                            className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                          >
                            <div className="font-semibold text-white">
                              {c.className} • {c.subject}
                            </div>
                            <div className="flex items-center gap-2 text-slate-300">
                              <span className="text-slate-400 line-through">
                                {c.original.time}, {c.original.faculty},{' '}
                                {formatRoomLabel(c.original.room)}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
                              <span className="text-emerald-300 font-medium">
                                {c.proposed.time}, {c.proposed.faculty},{' '}
                                {formatRoomLabel(c.proposed.room)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
