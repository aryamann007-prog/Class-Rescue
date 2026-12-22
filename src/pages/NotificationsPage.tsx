import React, { useState } from 'react';
import { Bell, Copy, Check, Clock, Users, MapPin } from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { formatRoomLabel } from '../shared/initialData';

export const NotificationsPage: React.FC = () => {
  const { notifications, showToast } = useClassRescue();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      showToast('Student notice copied to clipboard.', 'success');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      showToast('Could not access clipboard. Please copy manually.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Student Notifications</h1>
        <p className="text-sm text-slate-400 mt-1">
          Automatically generated student announcements ready to share on WhatsApp, email, or notice boards.
        </p>
      </div>

      {notifications.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center">
          <Bell className="w-10 h-10 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-200">No announcements generated yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Approve a proposed timetable change in the AI Disruption Centre to generate student notices automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 border-indigo-500/20"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                    <Bell className="w-3 h-3" />
                    {notif.className} • {notif.subject}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {new Date(notif.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-sm text-slate-100 leading-relaxed">
                  {notif.message}
                </div>

                <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-400" />
                    {notif.time}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-indigo-400" />
                    {notif.newFaculty}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                    {formatRoomLabel(notif.newRoom)}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleCopy(notif.id, notif.message)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-white text-sm font-medium transition-colors"
              >
                {copiedId === notif.id ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy to Clipboard
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
