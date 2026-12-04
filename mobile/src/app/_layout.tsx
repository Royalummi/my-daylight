import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DaylightProvider } from '../lib/DaylightContext';
import { colors } from '../theme';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function AppTabs() {
  useEffect(() => {
    if (Platform.OS === 'android') {
      void Notifications.setNotificationChannelAsync('daylight-reminders', {
        name: 'Daylight reminders', importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 220, 120, 220], lightColor: colors.orange,
      });
    }
  }, []);

  return (
    <Tabs screenOptions={{
      headerShown: false,
      sceneStyle: { backgroundColor: colors.canvas },
      tabBarActiveTintColor: colors.green,
      tabBarInactiveTintColor: '#82908B',
      tabBarLabelStyle: { fontSize: 10, fontWeight: '600', marginBottom: 2 },
      tabBarStyle: { backgroundColor: '#FFFFFF', borderTopColor: colors.line, height: 66, paddingTop: 7, paddingBottom: 5 },
    }}>
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: ({ color, size }) => <Ionicons name="sunny-outline" size={size} color={typeof color === 'string' ? color : colors.green} /> }} />
      <Tabs.Screen name="plan" options={{ title: 'Plan', tabBarIcon: ({ color, size }) => <Ionicons name="calendar-clear-outline" size={size} color={typeof color === 'string' ? color : colors.green} /> }} />
      <Tabs.Screen name="growth" options={{ title: 'Growth', tabBarIcon: ({ color, size }) => <Ionicons name="trending-up-outline" size={size} color={typeof color === 'string' ? color : colors.green} /> }} />
      <Tabs.Screen name="review" options={{ title: 'Review', tabBarIcon: ({ color, size }) => <Ionicons name="book-outline" size={size} color={typeof color === 'string' ? color : colors.green} /> }} />
    </Tabs>
  );
}

export default function RootLayout() {
  return <SafeAreaProvider><DaylightProvider><AppTabs /></DaylightProvider></SafeAreaProvider>;
}
