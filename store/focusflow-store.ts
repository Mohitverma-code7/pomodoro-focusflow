"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeStorageDate, startOfTodayKey } from "@/lib/utils";

export type CountdownStatus = "running" | "paused" | "finished";
export type Priority = "high" | "medium" | "low";
export type PomodoroMode = "focus" | "break";
export type ThemeMode = "light" | "dark";

export type CountdownItem = {
  id: string;
  title: string;
  createdAt: number;
  targetAt: number;
  originalTargetAt: number;
  remainingMs: number;
  status: CountdownStatus;
};

export type TaskItem = {
  id: string;
  title: string;
  completed: boolean;
  priority: Priority;
  dueDate: string;
  order: number;
  createdAt: number;
  updatedAt: number;
};

export type PomodoroState = {
  mode: PomodoroMode;
  isRunning: boolean;
  focusMinutes: number;
  breakMinutes: number;
  endAt: number | null;
  remainingSecondsWhenPaused: number;
  sessionsByDate: Record<string, number>;
  focusMinutesByDate: Record<string, number>;
  lastCompletedMode: PomodoroMode | null;
};

const todayKey = () => startOfTodayKey();

const activityKey = (date: string) => date;

function uniqueSortedDays(days: string[]) {
  return Array.from(new Set(days)).sort();
}

function normalizeCountdown(item: CountdownItem): CountdownItem {
  return {
    ...item,
    remainingMs: Math.max(0, item.remainingMs),
  };
}

type FocusFlowState = {
  theme: ThemeMode;
  countdowns: CountdownItem[];
  tasks: TaskItem[];
  pomodoro: PomodoroState;
  activityDays: string[];
  hydrated: boolean;
  addCountdown: (input: { title: string; targetAt: number }) => void;
  pauseCountdown: (id: string, now?: number) => void;
  resumeCountdown: (id: string, now?: number) => void;
  resetCountdown: (id: string, now?: number) => void;
  deleteCountdown: (id: string) => void;
  sweepCountdowns: (now?: number) => void;
  addTask: (input: {
    title: string;
    priority: Priority;
    dueDate: string;
  }) => void;
  updateTask: (
    id: string,
    input: Partial<Pick<TaskItem, "title" | "priority" | "dueDate">>,
  ) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  reorderTask: (activeId: string, overId: string) => void;
  markTaskComplete: (id: string, completed: boolean) => void;
  clearCompletedTasks: () => void;
  exportTasks: () => string;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setPomodoroDurations: (focusMinutes: number, breakMinutes: number) => void;
  startPomodoro: (now?: number) => void;
  pausePomodoro: (now?: number) => void;
  resumePomodoro: (now?: number) => void;
  resetPomodoro: () => void;
  tickPomodoro: (now?: number) => void;
  clearPomodoroCompletion: () => void;
  setHydrated: (value: boolean) => void;
  addActivityDay: (date?: string) => void;
  recordPomodoroCompletion: (date?: string) => void;
};

function buildEndAt(minutes: number, now: number) {
  return now + minutes * 60 * 1000;
}

function getCountdownRemaining(item: CountdownItem, now: number) {
  if (item.status === "paused") return item.remainingMs;
  return Math.max(0, item.targetAt - now);
}

function getPomodoroRemaining(pomodoro: PomodoroState, now: number) {
  if (!pomodoro.isRunning || pomodoro.endAt === null) {
    return pomodoro.remainingSecondsWhenPaused;
  }
  return Math.max(0, Math.ceil((pomodoro.endAt - now) / 1000));
}

export const useFocusFlowStore = create<FocusFlowState>()(
  persist(
    (set, get) => ({
      theme: "dark",
      countdowns: [],
      tasks: [],
      pomodoro: {
        mode: "focus",
        isRunning: false,
        focusMinutes: 25,
        breakMinutes: 5,
        endAt: null,
        remainingSecondsWhenPaused: 25 * 60,
        sessionsByDate: {},
        focusMinutesByDate: {},
        lastCompletedMode: null,
      },
      activityDays: [],
      hydrated: false,
      addCountdown: ({ title, targetAt }) => {
        const createdAt = Date.now();
        set((state) => ({
          countdowns: [
            {
              id: crypto.randomUUID(),
              title: title.trim(),
              createdAt,
              targetAt,
              originalTargetAt: targetAt,
              remainingMs: Math.max(0, targetAt - createdAt),
              status: "running",
            },
            ...state.countdowns,
          ],
          activityDays: uniqueSortedDays([...state.activityDays, todayKey()]),
        }));
      },
      pauseCountdown: (id, now = Date.now()) => {
        set((state) => ({
          countdowns: state.countdowns.map((item) =>
            item.id === id && item.status === "running"
              ? {
                  ...item,
                  remainingMs: getCountdownRemaining(item, now),
                  status: "paused",
                }
              : item,
          ),
        }));
      },
      resumeCountdown: (id, now = Date.now()) => {
        set((state) => ({
          countdowns: state.countdowns.map((item) =>
            item.id === id && item.status === "paused"
              ? {
                  ...item,
                  targetAt: now + item.remainingMs,
                  status: "running",
                }
              : item,
          ),
        }));
      },
      resetCountdown: (id) => {
        set((state) => ({
          countdowns: state.countdowns.map((item) =>
            item.id === id
              ? {
                  ...item,
                  targetAt: item.originalTargetAt,
                  remainingMs: Math.max(0, item.originalTargetAt - Date.now()),
                  status:
                    item.originalTargetAt > Date.now() ? "running" : "finished",
                }
              : item,
          ),
        }));
      },
      deleteCountdown: (id) => {
        set((state) => ({
          countdowns: state.countdowns.filter((item) => item.id !== id),
        }));
      },
      sweepCountdowns: (now = Date.now()) => {
        set((state) => ({
          countdowns: state.countdowns.map((item) => {
            if (item.status !== "running") return item;
            if (item.targetAt > now) return item;
            return {
              ...item,
              remainingMs: 0,
              status: "finished",
            };
          }),
        }));
      },
      addTask: ({ title, priority, dueDate }) => {
        set((state) => {
          const order = state.tasks.length;
          return {
            tasks: [
              {
                id: crypto.randomUUID(),
                title: title.trim(),
                completed: false,
                priority,
                dueDate,
                order,
                createdAt: Date.now(),
                updatedAt: Date.now(),
              },
              ...state.tasks,
            ],
            activityDays: uniqueSortedDays([...state.activityDays, todayKey()]),
          };
        });
      },
      updateTask: (id, input) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  ...input,
                  title: input.title?.trim() ?? task.title,
                  updatedAt: Date.now(),
                }
              : task,
          ),
        }));
      },
      deleteTask: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        }));
      },
      toggleTask: (id) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  completed: !task.completed,
                  updatedAt: Date.now(),
                }
              : task,
          ),
          activityDays: uniqueSortedDays([...state.activityDays, todayKey()]),
        }));
      },
      reorderTask: (activeId, overId) => {
        set((state) => {
          const ordered = [...state.tasks].sort((a, b) => a.order - b.order);
          const fromIndex = ordered.findIndex((task) => task.id === activeId);
          const toIndex = ordered.findIndex((task) => task.id === overId);
          if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return {};
          const [moved] = ordered.splice(fromIndex, 1);
          ordered.splice(toIndex, 0, moved);
          return {
            tasks: ordered.map((task, index) => ({
              ...task,
              order: index,
              updatedAt: Date.now(),
            })),
          };
        });
      },
      markTaskComplete: (id, completed) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  completed,
                  updatedAt: Date.now(),
                }
              : task,
          ),
          activityDays: uniqueSortedDays([...state.activityDays, todayKey()]),
        }));
      },
      clearCompletedTasks: () => {
        set((state) => ({
          tasks: state.tasks.filter((task) => !task.completed),
        }));
      },
      exportTasks: () => JSON.stringify(get().tasks, null, 2),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
      setPomodoroDurations: (focusMinutes, breakMinutes) => {
        set((state) => ({
          pomodoro: {
            ...state.pomodoro,
            focusMinutes,
            breakMinutes,
            remainingSecondsWhenPaused:
              state.pomodoro.mode === "focus"
                ? focusMinutes * 60
                : breakMinutes * 60,
            endAt: state.pomodoro.isRunning
              ? buildEndAt(
                  state.pomodoro.mode === "focus"
                    ? focusMinutes
                    : breakMinutes,
                  Date.now(),
                )
              : state.pomodoro.endAt,
          },
        }));
      },
      startPomodoro: (now = Date.now()) => {
        const { pomodoro } = get();
        const duration =
          pomodoro.mode === "focus"
            ? pomodoro.focusMinutes
            : pomodoro.breakMinutes;
        set({
          pomodoro: {
            ...pomodoro,
            isRunning: true,
            endAt: buildEndAt(duration, now),
            remainingSecondsWhenPaused: duration * 60,
          },
        });
      },
      pausePomodoro: (now = Date.now()) => {
        const { pomodoro } = get();
        if (!pomodoro.isRunning || pomodoro.endAt === null) return;
        set({
          pomodoro: {
            ...pomodoro,
            isRunning: false,
            remainingSecondsWhenPaused: Math.max(
              1,
              Math.ceil((pomodoro.endAt - now) / 1000),
            ),
            endAt: null,
          },
        });
      },
      resumePomodoro: (now = Date.now()) => {
        const { pomodoro } = get();
        if (pomodoro.isRunning) return;
        const remaining = Math.max(1, pomodoro.remainingSecondsWhenPaused);
        set({
          pomodoro: {
            ...pomodoro,
            isRunning: true,
            endAt: now + remaining * 1000,
          },
        });
      },
      resetPomodoro: () => {
        const { pomodoro } = get();
        const duration =
          pomodoro.mode === "focus"
            ? pomodoro.focusMinutes
            : pomodoro.breakMinutes;
        set({
          pomodoro: {
            ...pomodoro,
            isRunning: false,
            endAt: null,
            remainingSecondsWhenPaused: duration * 60,
          },
        });
      },
      tickPomodoro: (now = Date.now()) => {
        const { pomodoro } = get();
        if (!pomodoro.isRunning || pomodoro.endAt === null) return;
        if (pomodoro.endAt > now) return;

        if (pomodoro.mode === "focus") {
          const currentDate = todayKey();
          set({
            pomodoro: {
              ...pomodoro,
              mode: "break",
              isRunning: false,
              endAt: null,
              remainingSecondsWhenPaused: pomodoro.breakMinutes * 60,
              lastCompletedMode: "focus",
              sessionsByDate: {
                ...pomodoro.sessionsByDate,
                [currentDate]: (pomodoro.sessionsByDate[currentDate] ?? 0) + 1,
              },
              focusMinutesByDate: {
                ...pomodoro.focusMinutesByDate,
                [currentDate]:
                  (pomodoro.focusMinutesByDate[currentDate] ?? 0) +
                  pomodoro.focusMinutes,
              },
            },
            activityDays: uniqueSortedDays([...get().activityDays, currentDate]),
          });
        } else {
          set({
            pomodoro: {
              ...pomodoro,
              mode: "focus",
              isRunning: false,
              endAt: null,
              remainingSecondsWhenPaused: pomodoro.focusMinutes * 60,
              lastCompletedMode: "break",
            },
          });
        }
      },
      clearPomodoroCompletion: () => {
        const { pomodoro } = get();
        set({
          pomodoro: {
            ...pomodoro,
            lastCompletedMode: null,
          },
        });
      },
      setHydrated: (value) => set({ hydrated: value }),
      addActivityDay: (date = todayKey()) => {
        set((state) => ({
          activityDays: uniqueSortedDays([...state.activityDays, activityKey(date)]),
        }));
      },
      recordPomodoroCompletion: (date = todayKey()) => {
        set((state) => ({
          activityDays: uniqueSortedDays([...state.activityDays, activityKey(date)]),
        }));
      },
    }),
    {
      name: "focusflow-dashboard",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (state) => ({
        theme: state.theme,
        countdowns: state.countdowns.map(normalizeCountdown),
        tasks: state.tasks,
        pomodoro: state.pomodoro,
        activityDays: uniqueSortedDays(state.activityDays),
      }),
    },
  ),
);

export function selectCountdownsSorted(countdowns: CountdownItem[]) {
  return [...countdowns].sort((a, b) => a.targetAt - b.targetAt);
}

export function selectTasksOrdered(tasks: TaskItem[]) {
  return [...tasks].sort((a, b) => a.order - b.order);
}

export function selectFocusStats(state: FocusFlowState) {
  const now = Date.now();
  const today = todayKey();
  const completedTasks = state.tasks.filter((task) => task.completed).length;
  const pendingTasks = state.tasks.length - completedTasks;
  const upcomingDeadlines = state.tasks.filter(
    (task) =>
      !task.completed &&
      task.dueDate &&
      safeStorageDate(task.dueDate) >= now &&
      safeStorageDate(task.dueDate) <= now + 1000 * 60 * 60 * 24 * 3,
  ).length;
  const totalFocusMinutesToday =
    state.pomodoro.focusMinutesByDate[today] ?? 0;
  const focusSessionsToday = state.pomodoro.sessionsByDate[today] ?? 0;
  const countdownsRunning = state.countdowns.filter(
    (item) => item.status === "running" || item.status === "paused",
  ).length;

  return {
    totalTasks: state.tasks.length,
    completedTasks,
    pendingTasks,
    focusSessionsToday,
    totalFocusMinutesToday,
    upcomingDeadlines,
    countdownsRunning,
  };
}

export function getCountdownRemainingForView(item: CountdownItem, now: number) {
  return getCountdownRemaining(item, now);
}

export function getPomodoroRemainingForView(pomodoro: PomodoroState, now: number) {
  return getPomodoroRemaining(pomodoro, now);
}

export function getStreak(activityDays: string[]) {
  const dates = uniqueSortedDays(activityDays);
  if (dates.length === 0) return 0;
  const recent = new Set(dates);
  let streak = 0;
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  while (recent.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
