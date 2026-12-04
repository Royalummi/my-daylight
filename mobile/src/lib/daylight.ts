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

export async function loadState(): Promise<DaylightState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as Partial<DaylightState>;
    return { ...initialState, ...parsed };
  } catch {
    return initialState;
  }
}

export async function saveState(state: DaylightState) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
