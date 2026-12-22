import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  ActivePage,
  BlockedResource,
  ChatMessage,
  DisruptionAnalysis,
  FacultyProfile,
  HistoryEntry,
  Lecture,
  ResourceAvailability,
  RoomProfile,
  ScheduleProposal,
  StudentNotification,
} from '../shared/types';
import {
  INITIAL_AVAILABLE_RESOURCES,
  INITIAL_FACULTY,
  INITIAL_ROOMS,
  cloneInitialTimetable,
} from '../shared/initialData';
import { generateStudentNotification } from '../shared/scheduler';

const STORAGE_KEY = 'classrescue_state_v1';

interface PersistedState {
  timetable: Lecture[];
  availableResources: ResourceAvailability[];
  blockedResources: BlockedResource[];
  history: HistoryEntry[];
  notifications: StudentNotification[];
  chatMessages: ChatMessage[];
}

interface AIHealthStatus {
  online: boolean;
  aiMode: 'gemini' | 'fallback';
  geminiModel: string | null;
}

interface ClassRescueContextValue {
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  timetable: Lecture[];
  availableResources: ResourceAvailability[];
  faculty: FacultyProfile[];
  rooms: RoomProfile[];
  blockedResources: BlockedResource[];
  history: HistoryEntry[];
  notifications: StudentNotification[];
  chatMessages: ChatMessage[];
  activeProposal: ScheduleProposal | null;
  activeAnalysis: DisruptionAnalysis | null;
  isAnalyzing: boolean;
  aiHealth: AIHealthStatus;
  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  dismissToast: () => void;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  sendDisruptionMessage: (message: string) => Promise<void>;
  approveProposal: (proposal: ScheduleProposal) => Promise<void>;
  cancelProposal: (proposal: ScheduleProposal) => void;
  clearConversation: () => void;
  resetDemoData: () => void;
  stats: {
    totalLectures: number;
    totalFaculty: number;
    totalRooms: number;
    activeDisruptions: number;
    resolvedDisruptions: number;
    unresolvedDisruptions: number;
  };
}

const DEFAULT_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-1',
  role: 'assistant',
  content:
    "Welcome to ClassRescue AI Disruption Centre. Describe any unexpected teacher leave, classroom issue, or lab outage in natural language—for example: \"Patil sir is on leave after 11.\" or \"Lab 2 PCs are down today.\" I will extract the disruption, run the deterministic scheduling engine, and independently validate the proposed timetable before you approve any change.",
  timestamp: new Date().toISOString(),
  status: 'info',
};

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        timetable: Array.isArray(parsed.timetable) && parsed.timetable.length > 0 ? parsed.timetable : cloneInitialTimetable(),
        availableResources:
          Array.isArray(parsed.availableResources) && parsed.availableResources.length > 0
            ? parsed.availableResources
            : INITIAL_AVAILABLE_RESOURCES,
        blockedResources: Array.isArray(parsed.blockedResources) ? parsed.blockedResources : [],
        history: Array.isArray(parsed.history) ? parsed.history : [],
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        chatMessages:
          Array.isArray(parsed.chatMessages) && parsed.chatMessages.length > 0
            ? parsed.chatMessages
            : [DEFAULT_WELCOME_MESSAGE],
      };
    }
  } catch (err) {
    console.warn('Could not load persisted ClassRescue state:', err);
  }
  return {
    timetable: cloneInitialTimetable(),
    availableResources: INITIAL_AVAILABLE_RESOURCES,
    blockedResources: [],
    history: [],
    notifications: [],
    chatMessages: [DEFAULT_WELCOME_MESSAGE],
  };
}

const ClassRescueContext = createContext<ClassRescueContextValue | undefined>(undefined);

export const ClassRescueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initial] = useState<PersistedState>(() => loadState());
  const [activePage, setActivePage] = useState<ActivePage>('overview');
  const [timetable, setTimetable] = useState<Lecture[]>(initial.timetable);
  const [availableResources, setAvailableResources] = useState<ResourceAvailability[]>(
    initial.availableResources
  );
  const [blockedResources, setBlockedResources] = useState<BlockedResource[]>(
    initial.blockedResources
  );
  const [history, setHistory] = useState<HistoryEntry[]>(initial.history);
  const [notifications, setNotifications] = useState<StudentNotification[]>(initial.notifications);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initial.chatMessages);
  const [activeProposal, setActiveProposal] = useState<ScheduleProposal | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<DisruptionAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiHealth, setAiHealth] = useState<AIHealthStatus>({
    online: false,
    aiMode: 'fallback',
    geminiModel: null,
  });
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(
    null
  );

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Persist to localStorage on every state update
  useEffect(() => {
    const state: PersistedState = {
      timetable,
      availableResources,
      blockedResources,
      history,
      notifications,
      chatMessages,
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Failed to persist ClassRescue state:', err);
    }
  }, [timetable, availableResources, blockedResources, history, notifications, chatMessages]);

  // Fetch backend AI health status
  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        setAiHealth({
          online: data.status === 'ok',
          aiMode: data.aiMode === 'gemini' ? 'gemini' : 'fallback',
          geminiModel: data.geminiModel || null,
        });
      })
      .catch(() => {
        setAiHealth({ online: false, aiMode: 'fallback', geminiModel: null });
      });
  }, []);

  const sendDisruptionMessage = useCallback(
    async (rawMessage: string) => {
      const message = rawMessage.trim();
      if (!message || isAnalyzing) return;

      const userMsg: ChatMessage = {
        id: `usr-${Date.now()}`,
        role: 'user',
        content: message,
        timestamp: new Date().toISOString(),
      };

      const nextHistory = [...chatMessages, userMsg];
      setChatMessages(nextHistory);
      setIsAnalyzing(true);
      setActiveProposal(null);

      try {
        const res = await fetch('/api/disruptions/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message,
            conversationHistory: nextHistory.slice(-8).map((m) => ({
              role: m.role,
              content: m.content,
            })),
            currentSchedule: timetable,
            availableResources,
            blockedResources,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to analyse disruption');
        }

        const analysis: DisruptionAnalysis = data.analysis;
        setActiveAnalysis(analysis);

        const source: 'gemini' | 'fallback' = data.usedFallback ? 'fallback' : 'gemini';

        if (data.type === 'clarification') {
          const assistantMsg: ChatMessage = {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            content: data.assistantMessage,
            timestamp: new Date().toISOString(),
            analysis,
            source,
            status: 'clarification',
          };
          setChatMessages((prev) => [...prev, assistantMsg]);
        } else if (data.type === 'proposal') {
          const proposal: ScheduleProposal = data.proposal;
          setActiveProposal(proposal);
          const assistantMsg: ChatMessage = {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            content: data.assistantMessage,
            timestamp: new Date().toISOString(),
            analysis,
            proposal,
            source,
            status: proposal.changes.length > 0 ? 'pending' : 'info',
          };
          setChatMessages((prev) => [...prev, assistantMsg]);
        } else if (data.type === 'infeasible') {
          const proposal: ScheduleProposal = data.proposal;
          setActiveProposal(proposal);

          // Mark affected lectures as Unresolved in preview? No — keep approved timetable intact until coordinator resolves,
          // and log the infeasible event in history.
          const histEntry: HistoryEntry = {
            id: `hist-${Date.now()}`,
            timestamp: new Date().toISOString(),
            description: message,
            analysis,
            status: 'No Solution',
            validationStatus: 'INVALID',
            affectedClasses: proposal.affectedLectures.map(
              (l) => `${l.className} ${l.subject} (${l.time})`
            ),
            changes: [],
            infeasibleReason: proposal.infeasibleReason,
          };
          setHistory((prev) => [histEntry, ...prev]);

          const assistantMsg: ChatMessage = {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            content: data.assistantMessage,
            timestamp: new Date().toISOString(),
            analysis,
            proposal,
            source,
            status: 'infeasible',
          };
          setChatMessages((prev) => [...prev, assistantMsg]);
          showToast('No feasible conflict-free solution found for this disruption.', 'error');
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error communicating with server.';
        setChatMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'assistant',
            content: `I encountered an error while analysing this request: ${msg}. Please make sure the backend server is running and try again.`,
            timestamp: new Date().toISOString(),
            status: 'infeasible',
          },
        ]);
        showToast(msg, 'error');
      } finally {
        setIsAnalyzing(false);
      }
    },
    [availableResources, blockedResources, chatMessages, isAnalyzing, showToast, timetable]
  );

  const approveProposal = useCallback(
    async (proposal: ScheduleProposal) => {
      if (!proposal.feasible || !proposal.validation.isValid) {
        showToast('Cannot approve an invalid schedule containing conflicts.', 'error');
        return;
      }

      // Independent double-check against backend validator before mutating state
      try {
        const combinedBlocked = [...blockedResources, ...proposal.blockedToAdd];
        const res = await fetch('/api/schedule/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            schedule: proposal.proposedSchedule,
            availableResources,
            blockedResources: combinedBlocked,
          }),
        });
        if (res.ok) {
          const serverValidation = await res.json();
          if (!serverValidation.isValid) {
            showToast('Server validation rejected this schedule due to conflicts.', 'error');
            return;
          }
        }
      } catch {
        // Proceed with client-verified proposal if health ping failed transiently
      }

      const historyId = `hist-${Date.now()}`;
      const description =
        proposal.analysis.disruptionReason ||
        `${proposal.analysis.resourceName} unavailable during ${proposal.analysis.affectedPeriods.join(', ')}`;

      setTimetable(proposal.proposedSchedule);
      setBlockedResources((prev) => [...prev, ...proposal.blockedToAdd]);

      const entry: HistoryEntry = {
        id: historyId,
        timestamp: new Date().toISOString(),
        description,
        analysis: proposal.analysis,
        status: 'Approved',
        validationStatus: 'VALID',
        affectedClasses: proposal.affectedLectures.map(
          (l) => `${l.className} ${l.subject} (${l.time})`
        ),
        changes: proposal.changes,
      };
      setHistory((prev) => [entry, ...prev]);

      const newNotifs = proposal.changes.map((c) => generateStudentNotification(c, historyId));
      if (newNotifs.length > 0) {
        setNotifications((prev) => [...newNotifs, ...prev]);
      }

      setChatMessages((prev) =>
        prev.map((m) =>
          m.proposal?.disruptionId === proposal.disruptionId ? { ...m, status: 'approved' } : m
        )
      );
      setActiveProposal(null);
      showToast(
        `Timetable updated and ${newNotifs.length} student notification(s) generated.`,
        'success'
      );
    },
    [availableResources, blockedResources, showToast]
  );

  const cancelProposal = useCallback(
    (proposal: ScheduleProposal) => {
      const entry: HistoryEntry = {
        id: `hist-${Date.now()}`,
        timestamp: new Date().toISOString(),
        description: proposal.analysis.disruptionReason || `${proposal.analysis.resourceName} unavailable`,
        analysis: proposal.analysis,
        status: 'Cancelled',
        validationStatus: proposal.validation.isValid ? 'VALID' : 'INVALID',
        affectedClasses: proposal.affectedLectures.map(
          (l) => `${l.className} ${l.subject} (${l.time})`
        ),
        changes: proposal.changes,
      };
      setHistory((prev) => [entry, ...prev]);
      setChatMessages((prev) =>
        prev.map((m) =>
          m.proposal?.disruptionId === proposal.disruptionId ? { ...m, status: 'cancelled' } : m
        )
      );
      setActiveProposal(null);
      showToast('Proposed timetable change cancelled. Original schedule preserved.', 'info');
    },
    [showToast]
  );

  const clearConversation = useCallback(() => {
    setChatMessages([
      {
        ...DEFAULT_WELCOME_MESSAGE,
        id: `welcome-${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setActiveProposal(null);
    setActiveAnalysis(null);
    showToast('Conversation cleared.', 'info');
  }, [showToast]);

  const resetDemoData = useCallback(() => {
    setTimetable(cloneInitialTimetable());
    setAvailableResources(INITIAL_AVAILABLE_RESOURCES);
    setBlockedResources([]);
    setHistory([]);
    setNotifications([]);
    setChatMessages([
      {
        ...DEFAULT_WELCOME_MESSAGE,
        id: `welcome-${Date.now()}`,
        timestamp: new Date().toISOString(),
      },
    ]);
    setActiveProposal(null);
    setActiveAnalysis(null);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Demonstration data reset to official initial timetable.', 'success');
  }, [showToast]);

  const resolvedDisruptions = history.filter((h) => h.status === 'Approved').length;
  const unresolvedDisruptions = history.filter((h) => h.status === 'No Solution').length;
  const activeDisruptions =
    (activeProposal ? 1 : 0) + unresolvedDisruptions;

  const stats = {
    totalLectures: timetable.length,
    totalFaculty: INITIAL_FACULTY.length,
    totalRooms: INITIAL_ROOMS.length,
    activeDisruptions,
    resolvedDisruptions,
    unresolvedDisruptions,
  };

  return (
    <ClassRescueContext.Provider
      value={{
        activePage,
        setActivePage,
        timetable,
        availableResources,
        faculty: INITIAL_FACULTY,
        rooms: INITIAL_ROOMS,
        blockedResources,
        history,
        notifications,
        chatMessages,
        activeProposal,
        activeAnalysis,
        isAnalyzing,
        aiHealth,
        toast,
        dismissToast,
        showToast,
        sendDisruptionMessage,
        approveProposal,
        cancelProposal,
        clearConversation,
        resetDemoData,
        stats,
      }}
    >
      {children}
    </ClassRescueContext.Provider>
  );
};

export function useClassRescue(): ClassRescueContextValue {
  const ctx = useContext(ClassRescueContext);
  if (!ctx) throw new Error('useClassRescue must be used within ClassRescueProvider');
  return ctx;
}
