import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Sparkles,
  Trash2,
  Bot,
  User,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
  Info,
  Loader2,
  Cpu,
} from 'lucide-react';
import { useClassRescue } from '../context/ClassRescueContext';
import { formatRoomLabel } from '../shared/initialData';

const SUGGESTED_PROMPTS = [
  'Patil sir is on leave after 11.',
  'Lab 2 PCs are down today.',
  'Room 302 is unavailable from 12.',
  "Patil won't be around post 11.",
  'Lab 1 and Lab 2 are both down today.',
  'Something happened with the timetable.',
];

export const DisruptionCentrePage: React.FC = () => {
  const {
    chatMessages,
    activeAnalysis,
    activeProposal,
    isAnalyzing,
    aiHealth,
    sendDisruptionMessage,
    approveProposal,
    cancelProposal,
    clearConversation,
  } = useClassRescue();

  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isAnalyzing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isAnalyzing) return;
    const msg = input;
    setInput('');
    await sendDisruptionMessage(msg);
  };

  return (
    <div className="space-y-6">
      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-medium mb-2">
            <Cpu className="w-3.5 h-3.5" />
            {aiHealth.aiMode === 'gemini'
              ? `Gemini AI (${aiHealth.geminiModel || 'gemini-2.5-flash'}) + Deterministic Engine`
              : 'Local NLP Parser + Deterministic Engine'}
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            What&apos;s disrupting today&apos;s schedule?
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Tell us what&apos;s wrong. Our AI will analyse the situation and rescue your timetable.
          </p>
        </div>
        <button
          onClick={clearConversation}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Conversation
        </button>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Conversational Chatbot */}
        <div className="xl:col-span-7 glass-panel rounded-2xl flex flex-col h-[620px] overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {chatMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-800 border border-slate-700 text-indigo-300'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div
                    className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white rounded-tr-sm'
                        : 'bg-slate-900/90 border border-slate-800 text-slate-200 rounded-tl-sm'
                    }`}
                  >
                    {msg.content}
                    <div
                      className={`mt-2 flex items-center gap-2 text-[10px] ${
                        isUser ? 'text-blue-100/70 justify-end' : 'text-slate-500'
                      }`}
                    >
                      <span>
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      {!isUser && msg.source && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 uppercase tracking-wider">
                          {msg.source}
                        </span>
                      )}
                      {msg.status === 'approved' && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium">
                          Approved
                        </span>
                      )}
                      {msg.status === 'cancelled' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 font-medium">
                          Cancelled
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isAnalyzing && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-slate-800 border border-slate-700 text-indigo-300 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-slate-900/90 border border-slate-800 flex items-center gap-2.5 text-sm text-slate-300">
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                  Analysing disruption, searching resources &amp; running conflict validator...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested Prompts */}
          <div className="px-4 py-2.5 border-t border-slate-800/80 bg-slate-900/40">
            <div className="text-[11px] font-medium text-slate-500 mb-2">Suggested prompts:</div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setInput(prompt)}
                  className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-indigo-600/25 border border-slate-700/80 hover:border-indigo-500/40 text-xs text-slate-300 hover:text-indigo-200 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-4 border-t border-slate-800/80 bg-navy-900/90 flex items-center gap-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Describe the disruption (e.g., "Patil sir is on leave after 11.")'
              className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 focus:border-indigo-500/70 focus:outline-none text-sm text-white placeholder-slate-500"
              disabled={isAnalyzing}
            />
            <button
              type="submit"
              disabled={!input.trim() || isAnalyzing}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>

        {/* Right: Structured Analysis & Solution Preview Panel */}
        <div className="xl:col-span-5 space-y-5">
          {/* Structured AI Extraction */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                Structured AI Analysis
              </h2>
              {activeAnalysis?.source && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 uppercase">
                  {activeAnalysis.source === 'gemini' ? 'Gemini JSON' : 'Fallback Parser'}
                </span>
              )}
            </div>

            {!activeAnalysis ? (
              <div className="py-8 text-center text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                Send a disruption message to inspect the extracted JSON parameters, affected classes, and validated recovery proposal.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                  <div className="text-slate-500 mb-1">Resource Type</div>
                  <div className="font-semibold text-white capitalize">
                    {activeAnalysis.resourceType}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                  <div className="text-slate-500 mb-1">Resource Name</div>
                  <div className="font-semibold text-white">
                    {activeAnalysis.resourceName || 'Not specified'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                  <div className="text-slate-500 mb-1">Time Window</div>
                  <div className="font-semibold text-white">
                    {activeAnalysis.startTime
                      ? `${activeAnalysis.startTime} – ${activeAnalysis.endTime || '1:00 PM'}`
                      : 'Needs clarification'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                  <div className="text-slate-500 mb-1">Affected Periods</div>
                  <div className="font-semibold text-indigo-300">
                    {activeAnalysis.affectedPeriods.length > 0
                      ? activeAnalysis.affectedPeriods.join(', ')
                      : 'None extracted'}
                  </div>
                </div>
                <div className="col-span-2 p-3 rounded-xl bg-slate-900/70 border border-slate-800/80">
                  <div className="text-slate-500 mb-1">Disruption Reason</div>
                  <div className="font-medium text-slate-200">
                    {activeAnalysis.disruptionReason}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Solution Comparison OR No Feasible Solution */}
          {activeProposal && !activeProposal.feasible && (
            <div className="glass-panel rounded-2xl p-5 border-rose-500/40 bg-rose-950/20 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
                  <XCircle className="w-5 h-5 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-rose-200">No Feasible Solution Found</h3>
                  <p className="text-xs text-rose-200/80 mt-1">{activeProposal.infeasibleReason}</p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950/60 border border-rose-500/20 space-y-2">
                <div className="text-xs font-semibold text-rose-300">Affected Lecture(s):</div>
                {activeProposal.affectedLectures.map((l) => (
                  <div key={l.id} className="text-xs text-slate-200">
                    • {l.className} {l.subject} ({l.time}) — {l.faculty}, {formatRoomLabel(l.room)}
                  </div>
                ))}
              </div>

              {activeProposal.unavailableDetails && activeProposal.unavailableDetails.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-slate-300">Why no solution is available:</div>
                  <ul className="space-y-1 text-xs text-slate-400">
                    {activeProposal.unavailableDetails.map((d, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 pt-2 border-t border-slate-800">
                <Info className="w-3.5 h-3.5 text-slate-500" />
                No fake resources were invented. Invalid timetables cannot be approved.
              </div>
            </div>
          )}

          {activeProposal && activeProposal.feasible && activeProposal.changes.length > 0 && (
            <div className="glass-panel rounded-2xl p-5 border-indigo-500/30 space-y-4">
              {/* Validation Status Header */}
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  Solution Preview &amp; Approval
                </h3>
                {activeProposal.validation.isValid ? (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    VALID
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
                    INVALID
                  </span>
                )}
              </div>

              {/* Original vs Proposed */}
              <div className="space-y-3">
                {activeProposal.changes.map((c) => (
                  <div
                    key={c.lectureId}
                    className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">
                        {c.className} • {c.subject}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-orange-500/15 text-orange-300 border border-orange-500/30">
                        Affected → Rescheduled
                      </span>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-center text-xs">
                      <div className="p-2.5 rounded-lg bg-orange-500/5 border border-orange-500/20">
                        <div className="text-[10px] uppercase tracking-wider text-orange-300 font-semibold mb-1">
                          Original
                        </div>
                        <div className="text-slate-200 font-medium">{c.original.time}</div>
                        <div className="text-slate-300">{c.original.faculty}</div>
                        <div className="text-slate-400">{formatRoomLabel(c.original.room)}</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-500" />
                      <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
                        <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold mb-1">
                          Proposed
                        </div>
                        <div className="text-white font-semibold">{c.proposed.time}</div>
                        <div className="text-emerald-100 font-medium">{c.proposed.faculty}</div>
                        <div className="text-emerald-200">{formatRoomLabel(c.proposed.room)}</div>
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-semibold text-indigo-300 mb-1">
                        Why this change?
                      </div>
                      <ul className="space-y-1 text-xs text-slate-300">
                        {c.explanation.map((line, i) => (
                          <li key={i}>• {line}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>

              {/* Independent Validator Checklist */}
              <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Independent Validation Results
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <ValidationPill
                    label="Teacher Availability"
                    passed={activeProposal.validation.availabilityViolations.length === 0}
                  />
                  <ValidationPill
                    label="Teacher Conflict"
                    passed={activeProposal.validation.teacherConflicts.length === 0}
                  />
                  <ValidationPill
                    label="Class Conflict"
                    passed={activeProposal.validation.classConflicts.length === 0}
                  />
                  <ValidationPill
                    label="Room Conflict"
                    passed={activeProposal.validation.roomConflicts.length === 0}
                  />
                  <ValidationPill
                    label="Lab Requirement"
                    passed={activeProposal.validation.labViolations.length === 0}
                  />
                </div>
              </div>

              {/* Approve / Cancel Actions */}
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={() => approveProposal(activeProposal)}
                  disabled={!activeProposal.validation.isValid}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve &amp; Update Timetable
                </button>
                <button
                  onClick={() => cancelProposal(activeProposal)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const ValidationPill: React.FC<{ label: string; passed: boolean }> = ({ label, passed }) => (
  <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800">
    <span className="text-slate-300 truncate">{label}</span>
    <span
      className={`text-[10px] font-bold shrink-0 ${passed ? 'text-emerald-400' : 'text-rose-400'}`}
    >
      {passed ? 'Passed' : 'Failed'}
    </span>
  </div>
);
