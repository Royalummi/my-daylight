import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

export type DayTask = {
  id: string;
  title: string;
  completed: boolean;
  reminderAt?: string;
  notificationId?: string;
  systemAlarm?: boolean;
};

export type DaylightState = {
  tasks: DayTask[];
  priorities: string[];
  habits: { id: string; name: string; completedDate?: string }[];
  studySessions: { id: string; topic: string; minutes: number; date: string }[];
  careerActions: { id: string; title: string; done: boolean }[];
  contentIdeas: { id: string; title: string; status: string }[];
  reviews: { id: string; date: string; kind: 'daily' | 'weekly'; note: string }[];
};

const STORAGE_KEY = 'daylight-native-v1';
const storageKey = (userId?: string | null) => userId ? `${STORAGE_KEY}:user:${userId}` : STORAGE_KEY;
const dirtyKey = (userId: string) => `${STORAGE_KEY}:dirty:${userId}`;

export const initialState: DaylightState = {
  tasks: [],
  priorities: ['', '', ''],
  habits: [
    { id: 'mba-reading', name: 'MBA study' },
    { id: 'move', name: 'Move for 20 minutes' },
    { id: 'publish', name: 'Create something' },
  ],
  studySessions: [],
  careerActions: [],
  contentIdeas: [],
  reviews: [],
};

export async function loadState(userId?: string | null): Promise<DaylightState> {
  try {
    const raw = await AsyncStorage.getItem(storageKey(userId));
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as Partial<DaylightState>;
    return { ...initialState, ...parsed };
  } catch {
    return initialState;
  }
}

export async function saveState(state: DaylightState, userId?: string | null) {
  await AsyncStorage.setItem(storageKey(userId), JSON.stringify(state));
}

export async function hasSavedState(userId?: string | null) {
  return (await AsyncStorage.getItem(storageKey(userId))) !== null;
}

export async function clearLegacyState() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

export async function isStateDirty(userId: string) {
  return (await AsyncStorage.getItem(dirtyKey(userId))) === 'yes';
}

export async function markStateDirty(userId: string) {
  await AsyncStorage.setItem(dirtyKey(userId), 'yes');
}

export async function clearStateDirty(userId: string) {
  await AsyncStorage.removeItem(dirtyKey(userId));
}

export function parseDaylightState(value: unknown): DaylightState | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const candidate = value as Partial<DaylightState>;
  const validTasks = Array.isArray(candidate.tasks) && candidate.tasks.every((task) => task && typeof task.id === 'string' && typeof task.title === 'string' && typeof task.completed === 'boolean');
  const validPriorities = Array.isArray(candidate.priorities) && candidate.priorities.every((priority) => typeof priority === 'string');
  const validHabits = Array.isArray(candidate.habits) && candidate.habits.every((habit) => habit && typeof habit.id === 'string' && typeof habit.name === 'string');
  const validStudies = Array.isArray(candidate.studySessions) && candidate.studySessions.every((session) => session && typeof session.id === 'string' && typeof session.topic === 'string' && typeof session.minutes === 'number' && typeof session.date === 'string');
  const validCareer = Array.isArray(candidate.careerActions) && candidate.careerActions.every((action) => action && typeof action.id === 'string' && typeof action.title === 'string' && typeof action.done === 'boolean');
  const validIdeas = Array.isArray(candidate.contentIdeas) && candidate.contentIdeas.every((idea) => idea && typeof idea.id === 'string' && typeof idea.title === 'string' && typeof idea.status === 'string');
  const validReviews = Array.isArray(candidate.reviews) && candidate.reviews.every((review) => review && typeof review.id === 'string' && typeof review.date === 'string' && (review.kind === 'daily' || review.kind === 'weekly') && typeof review.note === 'string');
  if (!validTasks || !validPriorities || !validHabits || !validStudies || !validCareer || !validIdeas || !validReviews) return null;
  return {
    tasks: candidate.tasks!.map((task) => ({ ...task, notificationId: undefined, systemAlarm: false })),
    priorities: candidate.priorities!,
    habits: candidate.habits!,
    studySessions: candidate.studySessions!,
    careerActions: candidate.careerActions!,
    contentIdeas: candidate.contentIdeas!,
    reviews: candidate.reviews!,
  };
}

export function stateForCloud(state: DaylightState): DaylightState {
  return {
    ...state,
    tasks: state.tasks.map(({ notificationId: _notificationId, systemAlarm: _systemAlarm, ...task }) => task),
  };
}

export function restoreDeviceReminderData(cloudState: DaylightState, localState: DaylightState): DaylightState {
  const localTasks = new Map(localState.tasks.map((task) => [task.id, task]));
  return {
    ...cloudState,
    tasks: cloudState.tasks.map((task) => {
      const localTask = localTasks.get(task.id);
      if (!localTask || localTask.reminderAt !== task.reminderAt) return task;
      return { ...task, notificationId: localTask.notificationId, systemAlarm: localTask.systemAlarm };
    }),
  };
}

export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function scheduleReminder(title: string, when: Date) {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daylight-reminders', {
      name: 'Daylight reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 220, 120, 220],
      lightColor: '#F5A562',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  const permission = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Notifications are turned off for Daylight.');
  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'A moment for this',
      body: title,
      sound: 'default',
      data: { screen: 'today' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: when,
      channelId: 'daylight-reminders',
      ...(Platform.OS === 'android' ? { delivery: 'bestEffort' as const } : {}),
    },
  });
}

export async function setTaskCompletion(task: DayTask, completed: boolean): Promise<DayTask> {
  if (completed && task.notificationId) {
    await Notifications.cancelScheduledNotificationAsync(task.notificationId).catch(() => undefined);
    return { ...task, completed, notificationId: undefined };
  }
  if (!completed && !task.systemAlarm && task.reminderAt && new Date(task.reminderAt).getTime() > Date.now()) {
    try {
      const notificationId = await scheduleReminder(task.title, new Date(task.reminderAt));
      return { ...task, completed, notificationId };
    } catch {
      return { ...task, completed, notificationId: undefined };
    }
  }
  return { ...task, completed };
}

export async function cancelTaskReminder(task: DayTask) {
  if (task.notificationId) await Notifications.cancelScheduledNotificationAsync(task.notificationId).catch(() => undefined);
}

