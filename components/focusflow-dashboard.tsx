"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownToLine,
  Bell,
  Check,
  ChevronRight,
  Clock3,
  Flame,
  MoonStar,
  Pause,
  Play,
  Plus,
  Repeat2,
  SunMedium,
  Trash2,
  Waves,
  TimerReset,
  Settings2,
  Download,
  GripVertical,
  Sparkles,
  Target,
} from "lucide-react";
import {
  Badge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useThemeMode } from "@/components/theme-provider";
import {
  CountdownItem,
  Priority,
  TaskItem,
  getCountdownRemainingForView,
  getPomodoroRemainingForView,
  getStreak,
  selectCountdownsSorted,
  selectFocusStats,
  selectTasksOrdered,
  useFocusFlowStore,
} from "@/store/focusflow-store";
import { formatClock, formatDateLabel, formatDateTimeLabel, formatTimeParts, safeStorageDate } from "@/lib/utils";

type ToastItem = {
  id: string;
  title: string;
  description: string;
};

const quotes = [
  "Small wins compound into durable momentum.",
  "Focus is a renewable resource when protected well.",
  "Clarity beats intensity when the day gets noisy.",
  "Progress loves a calm, repeatable system.",
  "The best dashboard is the one that gets out of your way.",
];

const sidebarItems = [
  { id: "overview", label: "Overview", icon: Sparkles },
  { id: "countdowns", label: "Countdowns", icon: Clock3 },
  { id: "pomodoro", label: "Pomodoro", icon: Target },
  { id: "tasks", label: "Tasks", icon: Check },
] as const;

function useNow() {
  const [now, setNow] = React.useState(() => Date.now());

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  return now;
}

function useHydratedStore() {
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => useFocusFlowStore.persist.rehydrate())
      .finally(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return hydrated;
}

function useToastQueue() {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);

  const push = React.useCallback((title: string, description: string) => {
    const toast = { id: crypto.randomUUID(), title, description };
    setToasts((current) => [toast, ...current].slice(0, 3));
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== toast.id));
    }, 3600);
  }, []);

  return { toasts, push };
}

function getPriorityTone(priority: Priority) {
  if (priority === "high") return "high";
  if (priority === "medium") return "medium";
  return "low";
}

function ShellSkeleton() {
  return (
    <div className="grid min-h-screen gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="rounded-[32px] border border-white/10 bg-white/7 p-5 backdrop-blur-2xl">
        <div className="space-y-4">
          <div className="h-14 rounded-3xl bg-white/8" />
          <div className="h-10 rounded-2xl bg-white/8" />
          <div className="h-10 rounded-2xl bg-white/8" />
          <div className="h-10 rounded-2xl bg-white/8" />
        </div>
      </aside>
      <main className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="h-36 rounded-[28px] border border-white/10 bg-white/7 backdrop-blur-2xl animate-pulse"
            />
          ))}
        </div>
        <div className="grid gap-6 xl:grid-cols-[1.4fr_0.9fr]">
          <div className="space-y-6">
            <div className="h-[420px] rounded-[28px] border border-white/10 bg-white/7 backdrop-blur-2xl animate-pulse" />
            <div className="h-[420px] rounded-[28px] border border-white/10 bg-white/7 backdrop-blur-2xl animate-pulse" />
          </div>
          <div className="h-[860px] rounded-[28px] border border-white/10 bg-white/7 backdrop-blur-2xl animate-pulse" />
        </div>
      </main>
    </div>
  );
}

function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="rounded-[26px] border border-dashed border-[color:var(--border-color)] bg-[color:var(--surface-soft)] p-6 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[color:var(--surface-strong)] text-cyan-600 dark:text-cyan-200">
        <Waves className="h-7 w-7" />
      </div>
      <h4 className="text-lg font-semibold text-[color:var(--foreground)]">{title}</h4>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[color:var(--muted-foreground)]">
        {description}
      </p>
      <Button className="mt-5" variant="accent" onClick={onAction}>
        {actionLabel}
      </Button>
    </div>
  );
}

function StackedRing({
  progress,
  label,
  remaining,
  subtitle,
}: {
  progress: number;
  label: string;
  remaining: string;
  subtitle: string;
}) {
  const circumference = 2 * Math.PI * 54;
  const offset = circumference - (progress / 100) * circumference;
  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="8"
            fill="none"
          />
          <circle
            cx="60"
            cy="60"
            r="54"
            stroke="url(#focusflow-gradient)"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-500"
          />
          <defs>
            <linearGradient id="focusflow-gradient" x1="0%" x2="100%" y1="0%" y2="0%">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="55%" stopColor="#34d399" />
              <stop offset="100%" stopColor="#bef264" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-full bg-slate-950/35 backdrop-blur-sm">
          <div className="text-[11px] uppercase tracking-[0.3em] text-slate-400">
            {label}
          </div>
          <div className="mt-2 text-2xl font-semibold text-white">{remaining}</div>
          <div className="mt-2 text-xs text-slate-400">{subtitle}</div>
        </div>
      </div>
    </div>
  );
}

function CountdownCard({
  item,
  now,
  onPause,
  onResume,
  onReset,
  onDelete,
}: {
  item: CountdownItem;
  now: number;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onReset: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const remainingMs = getCountdownRemainingForView(item, now);
  const totalMs = Math.max(1, item.originalTargetAt - item.createdAt);
  const progress = Math.max(0, Math.min(100, 100 - (remainingMs / totalMs) * 100));
  const parts = formatTimeParts(Math.floor(remainingMs / 1000));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="rounded-[26px] border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-5 shadow-[0_20px_70px_rgba(8,15,32,0.25)] backdrop-blur-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <Badge variant={item.status === "finished" ? "success" : "neutral"}>
            {item.status}
          </Badge>
          <h4 className="mt-3 text-lg font-semibold text-white">{item.title}</h4>
          <p className="mt-1 text-sm text-slate-400">
            Ends {formatDateTimeLabel(item.targetAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => onReset(item.id)} aria-label="Reset countdown">
            <Repeat2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => (item.status === "running" ? onPause(item.id) : onResume(item.id))}
            aria-label={item.status === "running" ? "Pause countdown" : "Resume countdown"}
          >
            {item.status === "running" ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(item.id)} aria-label="Delete countdown">
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-4 gap-3">
        {[
          { label: "Days", value: parts.days },
          { label: "Hours", value: parts.hours },
          { label: "Minutes", value: parts.minutes },
          { label: "Seconds", value: parts.seconds },
        ].map((part) => (
          <div
            key={part.label}
            className="rounded-2xl border border-white/10 bg-slate-950/30 p-3 text-center"
          >
            <div className="text-xl font-semibold text-white">{part.value}</div>
            <div className="mt-1 text-[11px] uppercase tracking-[0.24em] text-slate-400">
              {part.label}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between text-xs uppercase tracking-[0.22em] text-slate-400">
          <span>Progress</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} />
      </div>

      <div className="mt-5 flex items-center justify-between text-sm text-slate-400">
        <span>Created {formatDateLabel(item.createdAt)}</span>
        <span>Target {formatDateLabel(item.originalTargetAt)}</span>
      </div>
    </motion.div>
  );
}

function TaskRow({
  task,
  onEdit,
  onDelete,
  onToggle,
  onDragStart,
  onDragOver,
  onDrop,
  dragging,
}: {
  task: TaskItem;
  onEdit: (task: TaskItem) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string, completed: boolean) => void;
  onDragStart: (id: string) => void;
  onDragOver: (id: string) => void;
  onDrop: (id: string) => void;
  dragging: string | null;
}) {
  return (
    <div
      draggable
      onDragStart={() => onDragStart(task.id)}
      onDragOver={(event) => {
        event.preventDefault();
        onDragOver(task.id);
      }}
      onDrop={() => onDrop(task.id)}
      className={`group rounded-[24px] border border-[color:var(--border-color)] bg-[color:var(--surface-soft)] p-4 transition hover:border-cyan-400/30 hover:bg-[color:var(--surface-strong)] ${
        dragging === task.id ? "opacity-60 ring-2 ring-cyan-400/30" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <button
          className={`mt-1 flex h-5 w-5 items-center justify-center rounded-full border transition ${
            task.completed
              ? "border-cyan-400 bg-cyan-400 text-slate-950"
              : "border-[color:var(--border-color)] bg-[color:var(--surface-strong)] text-transparent"
          }`}
          onClick={() => onToggle(task.id, !task.completed)}
          aria-label="Toggle task completion"
        >
          <Check className="h-3 w-3" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4
              className={`font-medium text-white ${
                task.completed ? "line-through text-[color:var(--muted-foreground)]" : ""
              }`}
            >
              {task.title}
            </h4>
            <Badge variant={getPriorityTone(task.priority)}>{task.priority}</Badge>
            {task.dueDate ? <Badge variant="muted">{task.dueDate}</Badge> : null}
          </div>
          <p className="mt-2 text-sm text-[color:var(--muted-foreground)]">
            {task.completed ? "Completed and archived in your flow." : "Keep this moving with a small next action."}
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-100 transition group-hover:opacity-100 md:opacity-70">
          <Button variant="ghost" size="icon" onClick={() => onEdit(task)} aria-label="Edit task">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(task.id)} aria-label="Delete task">
            <Trash2 className="h-4 w-4" />
          </Button>
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[color:var(--border-color)] bg-[color:var(--surface-strong)] text-[color:var(--muted-foreground)]">
              <GripVertical className="h-4 w-4" />
            </div>
        </div>
      </div>
    </div>
  );
}

export default function FocusFlowDashboard() {
  const hydrated = useHydratedStore();
  const now = useNow();
  const { theme, toggleTheme } = useThemeMode();
  const isDark = theme === "dark";
  const {
    countdowns,
    tasks,
    pomodoro,
    activityDays,
    addCountdown,
    pauseCountdown,
    resumeCountdown,
    resetCountdown,
    deleteCountdown,
    sweepCountdowns,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    reorderTask,
    setPomodoroDurations,
    startPomodoro,
    pausePomodoro,
    resumePomodoro,
    resetPomodoro,
    tickPomodoro,
    clearPomodoroCompletion,
    exportTasks,
    clearCompletedTasks,
  } = useFocusFlowStore();
  const stats = selectFocusStats(useFocusFlowStore.getState());
  const orderedTasks = selectTasksOrdered(tasks);
  const orderedCountdowns = selectCountdownsSorted(countdowns);
  const [activeSection, setActiveSection] = React.useState<(typeof sidebarItems)[number]["id"]>("overview");
  const [countdownTitle, setCountdownTitle] = React.useState("");
  const [countdownDate, setCountdownDate] = React.useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [countdownTime, setCountdownTime] = React.useState("09:00");
  const [taskTitle, setTaskTitle] = React.useState("");
  const [taskPriority, setTaskPriority] = React.useState<Priority>("medium");
  const [taskDueDate, setTaskDueDate] = React.useState("");
  const [taskSearch, setTaskSearch] = React.useState("");
  const [taskFilter, setTaskFilter] = React.useState<"all" | "open" | "completed">("all");
  const [focusMinutes, setFocusMinutes] = React.useState(String(pomodoro.focusMinutes));
  const [breakMinutes, setBreakMinutes] = React.useState(String(pomodoro.breakMinutes));
  const [editingTask, setEditingTask] = React.useState<TaskItem | null>(null);
  const [draggingTaskId, setDraggingTaskId] = React.useState<string | null>(null);
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const [editForm, setEditForm] = React.useState({
    title: "",
    priority: "medium" as Priority,
    dueDate: "",
  });

  const pushToast = React.useCallback((title: string, description: string) => {
    const toast = { id: crypto.randomUUID(), title, description };
    setToasts((current) => [toast, ...current].slice(0, 3));
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== toast.id));
    }, 3600);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    sweepCountdowns(now);
    tickPomodoro(now);
  }, [hydrated, now, sweepCountdowns, tickPomodoro]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => undefined);
    }
  }, []);

  React.useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((event.target as HTMLElement)?.tagName ?? "")) {
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        document.getElementById("task-search")?.focus();
      }
      if (event.key.toLowerCase() === "n") {
        document.getElementById("quick-task-title")?.focus();
      }
      if (event.key.toLowerCase() === "c") {
        document.getElementById("countdown-title")?.focus();
      }
      if (event.code === "Space") {
        event.preventDefault();
        if (pomodoro.isRunning) {
          pausePomodoro(now);
          pushToast("Pomodoro paused", "Your current focus session is safely held.");
        } else {
          resumePomodoro(now);
          pushToast("Pomodoro resumed", "Back into the current cycle.");
        }
      }
    };

    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [now, pausePomodoro, pomodoro.isRunning, pushToast, resumePomodoro]);

  React.useEffect(() => {
    setFocusMinutes(String(pomodoro.focusMinutes));
    setBreakMinutes(String(pomodoro.breakMinutes));
  }, [pomodoro.breakMinutes, pomodoro.focusMinutes]);

  React.useEffect(() => {
    if (editingTask) {
      setEditForm({
        title: editingTask.title,
        priority: editingTask.priority,
        dueDate: editingTask.dueDate,
      });
    }
  }, [editingTask]);

  const quote = React.useMemo(() => {
    const dayIndex = Math.floor(now / 86400000) % quotes.length;
    return quotes[Math.abs(dayIndex)];
  }, [now]);
  const streak = React.useMemo(() => getStreak(activityDays), [activityDays]);
  const filteredTasks = React.useMemo(() => {
    const query = taskSearch.trim().toLowerCase();
    return orderedTasks.filter((task) => {
      const matchesQuery =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.priority.toLowerCase().includes(query);
      const matchesFilter =
        taskFilter === "all" ||
        (taskFilter === "open" && !task.completed) ||
        (taskFilter === "completed" && task.completed);
      return matchesQuery && matchesFilter;
    });
  }, [orderedTasks, taskFilter, taskSearch]);

  const countdownProgress = React.useMemo(() => {
    const nearest = orderedCountdowns[0];
    if (!nearest) return 0;
    const remaining = getCountdownRemainingForView(nearest, now);
    const total = Math.max(1, nearest.originalTargetAt - nearest.createdAt);
    return Math.max(0, Math.min(100, 100 - (remaining / total) * 100));
  }, [now, orderedCountdowns]);

  const pomodoroRemaining = getPomodoroRemainingForView(pomodoro, now);
  const pomodoroDuration =
    (pomodoro.mode === "focus" ? pomodoro.focusMinutes : pomodoro.breakMinutes) * 60;
  const pomodoroProgress = Math.max(
    0,
    Math.min(100, 100 - (pomodoroRemaining / Math.max(1, pomodoroDuration)) * 100),
  );

  const handleAddCountdown = () => {
    if (!countdownTitle.trim()) {
      pushToast("Countdown title needed", "Give the new countdown a clear label.");
      return;
    }
    const targetAt = safeStorageDate(`${countdownDate}T${countdownTime}`);
    addCountdown({ title: countdownTitle, targetAt });
    setCountdownTitle("");
    pushToast("Countdown created", `${countdownTitle} is now tracking live.`);
  };

  const handleAddTask = () => {
    if (!taskTitle.trim()) {
      pushToast("Task title needed", "Add a short, specific next action.");
      return;
    }
    addTask({ title: taskTitle, priority: taskPriority, dueDate: taskDueDate });
    setTaskTitle("");
    setTaskDueDate("");
    setTaskPriority("medium");
    pushToast("Task added", `${taskTitle} is ready for work.`);
  };

  const handleSaveEdit = () => {
    if (!editingTask) return;
    updateTask(editingTask.id, editForm);
    pushToast("Task updated", "Your changes were saved.");
    setEditingTask(null);
  };

  const handleEnableFocus = () => {
    const focus = Math.max(1, Number(focusMinutes) || 25);
    const breakTime = Math.max(1, Number(breakMinutes) || 5);
    setPomodoroDurations(focus, breakTime);
    resetPomodoro();
    pushToast("Pomodoro settings saved", `Focus ${focus} min, break ${breakTime} min.`);
  };

  const handleExportTasks = () => {
    const payload = exportTasks();
    navigator.clipboard.writeText(payload).catch(() => undefined);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "focusflow-tasks.json";
    anchor.click();
    URL.revokeObjectURL(url);
    pushToast("Tasks exported", "Your JSON export was downloaded.");
  };

  React.useEffect(() => {
    if (!pomodoro.lastCompletedMode) return;
    if (pomodoro.lastCompletedMode === "focus") {
      pushToast("Focus session finished", "Take the break. Your next focus cycle is ready.");
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("FocusFlow", {
          body: "Your focus session ended. Time for a break.",
        });
      }
    } else {
      pushToast("Break finished", "Jump back into a fresh focus session.");
    }
    clearPomodoroCompletion();
  }, [clearPomodoroCompletion, pomodoro.lastCompletedMode, pushToast]);

  const previousCountdownStatuses = React.useRef(new Map<string, string>());
  React.useEffect(() => {
    const nextStatuses = new Map<string, string>();
    for (const item of countdowns) {
      nextStatuses.set(item.id, item.status);
      const previous = previousCountdownStatuses.current.get(item.id);
      if (previous === "running" && item.status === "finished") {
        pushToast("Countdown finished", `${item.title} reached zero.`);
      }
    }
    previousCountdownStatuses.current = nextStatuses;
  }, [countdowns, pushToast]);

  if (!hydrated) {
    return <ShellSkeleton />;
  }

  return (
    <div className={`min-h-screen px-4 py-4 lg:px-6 ${isDark ? "text-white" : "text-slate-900"}`}>
      <div className="mx-auto grid w-full max-w-[1600px] gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
      <aside className={`sticky top-4 hidden h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[32px] border p-5 backdrop-blur-2xl lg:flex ${isDark ? "border-white/10 bg-white/7" : "border-sky-200/80 bg-gradient-to-br from-sky-50 via-white to-emerald-50 shadow-[0_20px_70px_rgba(14,165,233,0.12)]"}`}>
        <div className={`rounded-[28px] border p-5 ${isDark ? "border-white/10 bg-gradient-to-br from-cyan-400/15 via-white/10 to-emerald-400/10" : "border-sky-200 bg-gradient-to-br from-sky-100 via-cyan-50 to-emerald-100"}`}>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-emerald-400 text-slate-950 shadow-lg shadow-cyan-950/20">
              <Flame className="h-6 w-6" />
            </div>
            <div>
              <div className={`text-lg font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>FocusFlow</div>
              <div className="text-sm text-[color:var(--muted-foreground)]">Momentum, organized.</div>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-2 text-sm text-[color:var(--muted-foreground)]">
            <MoonStar className="h-4 w-4" />
            <span>Streak {streak} days</span>
          </div>
        </div>

        <nav className="mt-6 space-y-2">
          {sidebarItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => {
                  document.getElementById(item.id)?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
                  setActiveSection(item.id);
                }}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                  activeSection === item.id
                    ? "border-cyan-400/30 bg-cyan-400/10 text-cyan-950 dark:text-white"
                    : isDark
                      ? "border-white/10 bg-white/5 text-slate-300 hover:bg-white/8 hover:text-white"
                    : "border-sky-200 bg-sky-50 text-slate-700 hover:bg-sky-100 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            );
          })}
        </nav>

        <div className={`mt-auto rounded-[28px] border p-4 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
          <div className="text-xs uppercase tracking-[0.28em] text-[color:var(--muted-foreground)]">
            Quote of the day
          </div>
          <p className={`mt-3 text-sm leading-6 ${isDark ? "text-slate-200" : "text-slate-700"}`}>{quote}</p>
        </div>
      </aside>

      <main className="space-y-6 pb-4">
        <header className={`rounded-[32px] border p-5 backdrop-blur-2xl ${isDark ? "border-white/10 bg-white/7" : "border-sky-200/80 bg-gradient-to-r from-sky-50 via-white to-cyan-50 shadow-[0_20px_70px_rgba(14,165,233,0.10)]"}`}>
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-4xl">
              <Badge variant="neutral">Premium productivity dashboard</Badge>
              <h1 className={`mt-4 text-3xl font-semibold tracking-tight sm:text-4xl xl:text-5xl ${isDark ? "text-white" : "text-slate-900"}`}>
                FocusFlow turns your day into a calm system for focus, deadlines, and progress.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-[color:var(--muted-foreground)]">
                Keyboard-friendly, locally persisted, and built to make the next best action obvious.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 xl:justify-end">
              <Button variant="outline" onClick={() => toggleTheme()}>
                {theme === "dark" ? <SunMedium className="mr-2 h-4 w-4" /> : <MoonStar className="mr-2 h-4 w-4" />}
                {theme === "dark" ? "Light mode" : "Dark mode"}
              </Button>
              <Button variant="accent" onClick={handleExportTasks}>
                <Download className="mr-2 h-4 w-4" />
                Export tasks
              </Button>
            </div>
          </div>
        </header>

        <section id="overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Tasks", value: stats.totalTasks, icon: Check },
            { label: "Completed Tasks", value: stats.completedTasks, icon: Check },
            { label: "Pending Tasks", value: stats.pendingTasks, icon: Clock3 },
            { label: "Focus Sessions Today", value: stats.focusSessionsToday, icon: Flame },
            { label: "Total Focus Time", value: `${stats.totalFocusMinutesToday}m`, icon: TimerReset },
            { label: "Upcoming Deadlines", value: stats.upcomingDeadlines, icon: Bell },
            { label: "Active Countdowns", value: stats.countdownsRunning, icon: Target },
            { label: "Daily Streak", value: `${streak}d`, icon: Waves },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                <Card className="h-full">
                  <CardHeader>
                    <div>
                      <CardDescription>{stat.label}</CardDescription>
                      <CardTitle className="mt-2 text-3xl">{stat.value}</CardTitle>
                    </div>
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[color:var(--surface-strong)] text-cyan-600 dark:text-cyan-200">
                      <Icon className="h-5 w-5" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-xs uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">
                      {stat.label}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <Card className="overflow-hidden" id="countdowns">
            <CardHeader>
              <div>
                <Badge variant="neutral">Smart Countdown</Badge>
                <CardTitle className="mt-3 text-2xl">Countdowns that stay calm under pressure</CardTitle>
                <CardDescription className="mt-2">
                  Track launches, deadlines, travel, and milestones with live progress and pause/resume control.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-[1.1fr_0.7fr_0.6fr]">
                <Input
                  id="countdown-title"
                  value={countdownTitle}
                  onChange={(event) => setCountdownTitle(event.target.value)}
                  placeholder="Countdown title"
                />
                <Input
                  type="date"
                  value={countdownDate}
                  onChange={(event) => setCountdownDate(event.target.value)}
                />
                <Input
                  type="time"
                  value={countdownTime}
                  onChange={(event) => setCountdownTime(event.target.value)}
                />
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button variant="accent" onClick={handleAddCountdown}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add countdown
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setCountdownTitle("Launch review");
                    setCountdownDate(new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
                    setCountdownTime("10:00");
                  }}
                >
                  <Sparkles className="mr-2 h-4 w-4" />
                  Fill example
                </Button>
              </div>

              {orderedCountdowns.length === 0 ? (
                <div className="mt-6">
                  <EmptyState
                    title="No countdowns yet"
                    description="Add a milestone or deadline and FocusFlow will keep it visible, live, and easy to control."
                    actionLabel="Create a countdown"
                    onAction={handleAddCountdown}
                  />
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  <div className="rounded-[26px] border border-[color:var(--border-color)] bg-[color:var(--surface-soft)] p-5">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <div className="text-xs uppercase tracking-[0.28em] text-[color:var(--muted-foreground)]">
                          Live progress
                        </div>
                        <div className="mt-2 text-xl font-semibold text-white">
                          {orderedCountdowns[0]?.title}
                        </div>
                      </div>
                      <Badge variant="success">
                        {Math.round(countdownProgress)}%
                      </Badge>
                    </div>
                    <div className="mt-4">
                      <Progress value={countdownProgress} />
                    </div>
                  </div>
                  <AnimatePresence>
                    {orderedCountdowns.map((item) => (
                      <CountdownCard
                        key={item.id}
                        item={item}
                        now={now}
                        onPause={pauseCountdown}
                        onResume={resumeCountdown}
                        onReset={resetCountdown}
                        onDelete={deleteCountdown}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </CardContent>
          </Card>

          <Card id="pomodoro">
            <CardHeader>
              <div>
                <Badge variant="neutral">Pomodoro Focus Timer</Badge>
                <CardTitle className="mt-3 text-2xl">A timer built for real focus cycles</CardTitle>
                <CardDescription className="mt-2">
                  Today&apos;s focus sessions and total minutes update automatically as cycles complete.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <StackedRing
                progress={pomodoroProgress}
                label={pomodoro.mode}
                remaining={formatClock(pomodoroRemaining)}
                subtitle={`${pomodoro.mode === "focus" ? "Focus session" : "Break session"} active`}
              />

              <div className="grid gap-3 sm:grid-cols-3">
                <Button variant="accent" onClick={() => startPomodoro(now)}>
                  <Play className="mr-2 h-4 w-4" />
                  Start
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => {
                    if (pomodoro.isRunning) {
                      pausePomodoro(now);
                      pushToast("Pomodoro paused", "Your current cycle is held in place.");
                    } else {
                      resumePomodoro(now);
                      pushToast("Pomodoro resumed", "Picking back up from where you left off.");
                    }
                  }}
                >
                  {pomodoro.isRunning ? <Pause className="mr-2 h-4 w-4" /> : <Play className="mr-2 h-4 w-4" />}
                  {pomodoro.isRunning ? "Pause" : "Resume"}
                </Button>
                <Button variant="outline" onClick={resetPomodoro}>
                  <TimerReset className="mr-2 h-4 w-4" />
                  Reset
                </Button>
              </div>

              <div className={`rounded-[26px] border p-4 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-[0.26em] text-[color:var(--muted-foreground)]">
                      Cycle stats
                    </div>
                    <div className="mt-2 text-sm text-[color:var(--muted-foreground)]">
                      Sessions today: <span className={`font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>{stats.focusSessionsToday}</span>
                    </div>
                  </div>
                  <Badge variant="success">
                    {stats.totalFocusMinutesToday} min focused
                  </Badge>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Input
                    type="number"
                    min="1"
                    value={focusMinutes}
                    onChange={(event) => setFocusMinutes(event.target.value)}
                    placeholder="Focus minutes"
                  />
                  <Input
                    type="number"
                    min="1"
                    value={breakMinutes}
                    onChange={(event) => setBreakMinutes(event.target.value)}
                    placeholder="Break minutes"
                  />
                </div>
                <div className="mt-3 flex gap-3">
                  <Button variant="outline" onClick={handleEnableFocus}>
                    <Settings2 className="mr-2 h-4 w-4" />
                    Save durations
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        <section id="tasks" className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
          <Card>
            <CardHeader>
              <div>
                <Badge variant="neutral">To-Do Manager</Badge>
                <CardTitle className="mt-3 text-2xl">Capture tasks, sort the noise, and ship the day</CardTitle>
                <CardDescription className="mt-2">
                  Add, edit, reorder, complete, and export tasks without leaving the dashboard.
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={clearCompletedTasks} aria-label="Clear completed tasks">
                <ArrowDownToLine className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Textarea
                  id="quick-task-title"
                  value={taskTitle}
                  onChange={(event) => setTaskTitle(event.target.value)}
                  placeholder="Write a task, subtask, or outcome"
                />
                <div className="grid gap-3 md:grid-cols-[0.9fr_0.8fr_0.8fr]">
                  <select
                    value={taskPriority}
                    onChange={(event) => setTaskPriority(event.target.value as Priority)}
                    className="h-11 rounded-2xl border border-[color:var(--border-color)] bg-[color:var(--surface-soft)] px-4 text-sm text-[color:var(--foreground)] outline-none"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                  <Input
                    type="date"
                    value={taskDueDate}
                    onChange={(event) => setTaskDueDate(event.target.value)}
                  />
                  <Button variant="accent" onClick={handleAddTask}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add task
                  </Button>
                </div>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-[1.1fr_0.6fr]">
                <Input
                  id="task-search"
                  value={taskSearch}
                  onChange={(event) => setTaskSearch(event.target.value)}
                  placeholder="Search tasks or priority"
                />
                <select
                  value={taskFilter}
                  onChange={(event) => setTaskFilter(event.target.value as typeof taskFilter)}
                  className="h-11 rounded-2xl border border-[color:var(--border-color)] bg-[color:var(--surface-soft)] px-4 text-sm text-[color:var(--foreground)] outline-none"
                >
                  <option value="all">All tasks</option>
                  <option value="open">Open</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div className="mt-5 text-sm text-[color:var(--muted-foreground)]">
                Tip: press <kbd className="rounded-lg border border-[color:var(--border-color)] bg-[color:var(--surface-strong)] px-2 py-1 text-xs text-[color:var(--foreground)]">/</kbd>{" "}
                to search, <kbd className="rounded-lg border border-[color:var(--border-color)] bg-[color:var(--surface-strong)] px-2 py-1 text-xs text-[color:var(--foreground)]">n</kbd>{" "}
                for a new task, or <kbd className="rounded-lg border border-[color:var(--border-color)] bg-[color:var(--surface-strong)] px-2 py-1 text-xs text-[color:var(--foreground)]">c</kbd>{" "}
                for a countdown.
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <Badge variant="neutral">Task Board</Badge>
                <CardTitle className="mt-3 text-2xl">Drag to reorder, tap to complete</CardTitle>
                <CardDescription className="mt-2">
                  Your list stays local, exportable, and organized by the order you choose.
                </CardDescription>
              </div>
              <Badge variant="muted">
                {filteredTasks.length} visible
              </Badge>
            </CardHeader>
            <CardContent>
              {filteredTasks.length === 0 ? (
                <EmptyState
                  title="Nothing matches right now"
                  description="Try a broader search or switch filters. New tasks will appear here immediately."
                  actionLabel="Clear search"
                  onAction={() => {
                    setTaskSearch("");
                    setTaskFilter("all");
                  }}
                />
              ) : (
                <div className="space-y-3">
                  <div className="grid gap-2 text-sm text-[color:var(--muted-foreground)] md:grid-cols-3">
                    <div className={`rounded-2xl border px-4 py-3 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                      Search
                    </div>
                    <div className={`rounded-2xl border px-4 py-3 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                      Priority aware
                    </div>
                    <div className={`rounded-2xl border px-4 py-3 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                      Drag and drop
                    </div>
                  </div>
                  <AnimatePresence>
                    {filteredTasks.map((task) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        dragging={draggingTaskId}
                        onEdit={(current) => setEditingTask(current)}
                        onDelete={(id) => {
                          deleteTask(id);
                          pushToast("Task deleted", "The item was removed from your board.");
                        }}
                        onToggle={(id, completed) => toggleTask(id)}
                        onDragStart={(id) => setDraggingTaskId(id)}
                        onDragOver={() => undefined}
                        onDrop={(id) => {
                          if (draggingTaskId) {
                            reorderTask(draggingTaskId, id);
                            setDraggingTaskId(null);
                            pushToast("Task reordered", "Your list now matches your flow.");
                          }
                        }}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
          <Card>
            <CardHeader>
              <div>
                <Badge variant="neutral">Daily Momentum</Badge>
                <CardTitle className="mt-3 text-2xl">Streaks and progress that keep you coming back</CardTitle>
                <CardDescription className="mt-2">
                  Productivity should feel encouraging, not punitive.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className={`rounded-[24px] border p-5 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                  <div className="text-xs uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">Streak</div>
                  <div className={`mt-2 text-3xl font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>{streak} days</div>
                </div>
                <div className={`rounded-[24px] border p-5 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                  <div className="text-xs uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">Focus today</div>
                  <div className={`mt-2 text-3xl font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>{stats.totalFocusMinutesToday}m</div>
                </div>
                <div className={`rounded-[24px] border p-5 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}>
                  <div className="text-xs uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">Deadlines</div>
                  <div className={`mt-2 text-3xl font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>{stats.upcomingDeadlines}</div>
                </div>
              </div>
              <div className={`mt-5 rounded-[28px] border p-5 ${isDark ? "border-white/10 bg-gradient-to-r from-cyan-400/10 via-white/5 to-emerald-400/10" : "border-sky-200 bg-gradient-to-r from-sky-50 via-white to-emerald-50"}`}>
                <div className="text-xs uppercase tracking-[0.28em] text-[color:var(--muted-foreground)]">Motivational quote</div>
                <p className={`mt-3 text-lg leading-8 ${isDark ? "text-white" : "text-slate-900"}`}>{quote}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <Badge variant="neutral">Shortcuts</Badge>
                <CardTitle className="mt-3 text-2xl">Keyboard-first productivity</CardTitle>
                <CardDescription className="mt-2">
                  Fast actions that keep the flow intact.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[
                  ["`/`", "Focus the task search"],
                  ["`n`", "Jump to new task entry"],
                  ["`c`", "Jump to countdown title"],
                  ["`Space`", "Pause or resume Pomodoro"],
                ].map(([key, description]) => (
                  <div
                    key={key}
                    className={`flex items-center justify-between rounded-[22px] border px-4 py-3 ${isDark ? "border-white/10 bg-slate-950/20" : "border-sky-200 bg-sky-50/80"}`}
                  >
                    <span className="font-mono text-sm text-cyan-100">{key}</span>
                    <span className="text-sm text-[color:var(--muted-foreground)]">{description}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>
      </main>
      </div>

      <AnimatePresence>
        {editingTask ? (
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            className={`fixed inset-y-0 right-0 z-50 w-full max-w-xl border-l p-5 backdrop-blur-2xl ${isDark ? "border-white/10 bg-slate-950/95" : "border-sky-200 bg-white/95"}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <Badge variant="neutral">Edit task</Badge>
                <h3 className={`mt-3 text-2xl font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>Refine the task details</h3>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setEditingTask(null)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
            <div className="mt-6 space-y-4">
              <Input
                value={editForm.title}
                onChange={(event) => setEditForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="Task title"
              />
              <div className="grid gap-3 md:grid-cols-2">
                <select
                  value={editForm.priority}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      priority: event.target.value as Priority,
                    }))
                  }
                  className="h-11 rounded-2xl border border-[color:var(--border-color)] bg-[color:var(--surface-soft)] px-4 text-sm text-[color:var(--foreground)] outline-none"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
                <Input
                  type="date"
                  value={editForm.dueDate}
                  onChange={(event) => setEditForm((current) => ({ ...current, dueDate: event.target.value }))}
                />
              </div>
              <div className="flex gap-3">
                <Button variant="accent" onClick={handleSaveEdit}>
                  Save changes
                </Button>
                <Button variant="outline" onClick={() => setEditingTask(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div className="fixed bottom-4 right-4 z-[60] space-y-3">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className={`w-[320px] rounded-[24px] border p-4 shadow-[0_20px_70px_rgba(0,0,0,0.35)] backdrop-blur-2xl ${isDark ? "border-white/10 bg-slate-950/90" : "border-sky-200 bg-white/90"}`}
            >
              <div className={`text-sm font-semibold ${isDark ? "text-white" : "text-slate-900"}`}>{toast.title}</div>
              <p className="mt-1 text-sm leading-6 text-[color:var(--muted-foreground)]">{toast.description}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
