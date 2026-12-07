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
  date?: string;
  time?: string;
  remind?: boolean;
  webReminder?: boolean;
};

export type DaylightState = {
  tasks: DayTask[];
  priorities: string[];
  habits: { id: string; name: string; completedDate?: string; date?: string; webDone?: boolean }[];
  studySessions: { id: string; topic: string; minutes: number; date: string; week?: string }[];
  careerActions: { id: string; title: string; done: boolean; week?: string }[];
  contentIdeas: { id: string; title: string; status: string }[];
  reviews: { id: string; date: string; kind: 'daily' | 'weekly'; note: string; answers?: Record<string, unknown> }[];
  priorityArchive?: { id: string; text: string; date: string }[];
  cloudExtras?: Record<string, unknown>;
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
  const raw = value as Record<string, unknown>;
  const native = Array.isArray(raw.studySessions) || Array.isArray(raw.careerActions) || Array.isArray(raw.contentIdeas);
  const asRows = (key: string) => Array.isArray(raw[key]) ? raw[key] as Record<string, unknown>[] : [];
  const knownKeys = ['tasks', 'priorities', 'habits', 'studySessions', 'careerActions', 'contentIdeas', 'reviews', 'study', 'career', 'content', 'priorityArchive', 'cloudExtras'];
  const extras = Object.fromEntries(Object.entries(raw).filter(([key]) => !knownKeys.includes(key)));

  if (native) {
    const candidate = raw as unknown as Partial<DaylightState>;
    const validTasks = Array.isArray(candidate.tasks) && candidate.tasks.every((task) => task && typeof task.id === 'string' && typeof task.title === 'string' && typeof task.completed === 'boolean');
    const validPriorities = Array.isArray(candidate.priorities) && candidate.priorities.every((priority) => typeof priority === 'string');
    const validHabits = Array.isArray(candidate.habits) && candidate.habits.every((habit) => habit && typeof habit.id === 'string' && typeof habit.name === 'string');
    const validStudies = Array.isArray(candidate.studySessions) && candidate.studySessions.every((session) => session && typeof session.id === 'string' && typeof session.topic === 'string' && typeof session.minutes === 'number' && typeof session.date === 'string');
    const validCareer = Array.isArray(candidate.careerActions) && candidate.careerActions.every((action) => action && typeof action.id === 'string' && typeof action.title === 'string' && typeof action.done === 'boolean');
    const validIdeas = Array.isArray(candidate.contentIdeas) && candidate.contentIdeas.every((idea) => idea && typeof idea.id === 'string' && typeof idea.title === 'string' && typeof idea.status === 'string');
    const validReviews = Array.isArray(candidate.reviews) && candidate.reviews.every((review) => review && typeof review.id === 'string' && typeof review.date === 'string' && (review.kind === 'daily' || review.kind === 'weekly') && typeof review.note === 'string');
    if (!validTasks || !validPriorities || !validHabits || !validStudies || !validCareer || !validIdeas || !validReviews) return null;
    return { ...initialState, ...candidate, tasks: candidate.tasks!.map((task) => ({ ...task, notificationId: undefined, systemAlarm: false })), cloudExtras: candidate.cloudExtras ?? extras };
  }

  const webTasks = asRows('tasks');
  const webPriorities = asRows('priorities').filter((item) => typeof item.id === 'string' && typeof item.text === 'string' && typeof item.date === 'string') as { id: string; text: string; date: string }[];
  const webHabits = asRows('habits');
  const webStudy = asRows('study');
  const webCareer = asRows('career');
  const webContent = asRows('content');
  const webReviews = asRows('reviews');
  if (!['tasks', 'priorities', 'habits', 'study', 'career', 'content', 'reviews'].some((key) => Array.isArray(raw[key]))) return null;
  const today = todayKey();
  return {
    ...initialState,
    tasks: webTasks.filter((item) => typeof item.id === 'string' && typeof item.text === 'string').map((item) => ({
      id: String(item.id), title: String(item.text), completed: item.done === true,
      date: typeof item.date === 'string' ? item.date : undefined,
      time: typeof item.time === 'string' ? item.time : undefined,
      remind: item.remind === true, webReminder: item.remind === true,
    })),
    priorities: webPriorities.filter((item) => item.date === today).map((item) => item.text).slice(0, 3),
    priorityArchive: webPriorities,
    habits: webHabits.filter((item) => typeof item.id === 'string' && typeof item.name === 'string').map((item) => ({
      id: String(item.id), name: String(item.name), date: typeof item.date === 'string' ? item.date : undefined,
      webDone: item.done === true, completedDate: item.done === true && item.date === today ? today : undefined,
    })),
    studySessions: webStudy.filter((item) => typeof item.id === 'string' && typeof item.topic === 'string' && typeof item.minutes === 'number').map((item) => ({
      id: String(item.id), topic: String(item.topic), minutes: Number(item.minutes), date: typeof item.date === 'string' ? item.date : typeof item.week === 'string' ? item.week : today, week: typeof item.week === 'string' ? item.week : undefined,
    })),
    careerActions: webCareer.filter((item) => typeof item.id === 'string' && typeof item.text === 'string').map((item) => ({ id: String(item.id), title: String(item.text), done: item.done === true, week: typeof item.week === 'string' ? item.week : undefined })),
    contentIdeas: webContent.filter((item) => typeof item.id === 'string' && typeof item.text === 'string').map((item) => ({ id: String(item.id), title: String(item.text), status: typeof item.status === 'string' ? item.status : 'Idea' })),
    reviews: webReviews.filter((item) => typeof item.date === 'string' && (item.kind === 'daily' || item.kind === 'weekly')).map((item, index) => ({
      id: typeof item.id === 'string' ? item.id : `web-review-${item.kind}-${item.date}-${index}`,
      date: String(item.date), kind: item.kind as 'daily' | 'weekly', note: typeof item.note === 'string' ? item.note : Object.values(item.answers ?? {}).filter((answer): answer is string => typeof answer === 'string').join('\n\n'),
      answers: item.answers && typeof item.answers === 'object' && !Array.isArray(item.answers) ? item.answers as Record<string, unknown> : undefined,
    })),
    cloudExtras: extras,
  };
}

export function stateForCloud(state: DaylightState): Record<string, unknown> {
  const today = todayKey();
  const archived = (state.priorityArchive ?? []).filter((item) => item.date !== today);
  const todaysPriorities = state.priorities.filter(Boolean).slice(0, 3).map((text, index) => {
    const old = (state.priorityArchive ?? []).find((item) => item.date === today && item.text === text);
    return { id: old?.id ?? `native-${today}-${index}`, text, date: today };
  });
  return {
    ...(state.cloudExtras ?? {}),
    tasks: state.tasks.map((task) => ({
      id: task.id, text: task.title, done: task.completed,
      ...(task.date ? { date: task.date } : {}),
      ...(task.time ? { time: task.time } : task.reminderAt ? { time: new Date(task.reminderAt).toTimeString().slice(0, 5) } : {}),
      ...(task.remind || task.webReminder || task.reminderAt ? { remind: true } : {}),
    })),
    priorities: [...archived, ...todaysPriorities],
    habits: state.habits.map((habit) => ({ id: habit.id, name: habit.name, done: habit.completedDate === today, date: today })),
    study: state.studySessions.map((session) => ({ id: session.id, topic: session.topic, minutes: session.minutes, week: session.week ?? session.date })),
    career: state.careerActions.map((action) => ({ id: action.id, text: action.title, week: action.week ?? today, ...(action.done ? { done: true } : {}) })),
    content: state.contentIdeas.map((idea) => ({ id: idea.id, text: idea.title, status: idea.status })),
    reviews: state.reviews.map((review) => ({ id: review.id, kind: review.kind, date: review.date, answers: review.answers ?? { reflection: review.note } })),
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

