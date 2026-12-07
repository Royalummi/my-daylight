import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { startActivityAsync } from 'expo-intent-launcher';
import * as Notifications from 'expo-notifications';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TaskComposer } from '../components/TaskComposer';
import { Card, EmptyState, PageHeader, SectionTitle } from '../components/ui';
import { TaskRow } from '../components/TaskRow';
import { useDaylight } from '../lib/DaylightContext';
import { cancelTaskReminder, DayTask, setTaskCompletion } from '../lib/daylight';
import { colors } from '../theme';

export default function PlanScreen() {
  const { data, update } = useDaylight();
  const [composer, setComposer] = useState(false);
  const tasks = useMemo(() => [...data.tasks].sort((a, b) => Number(a.completed) - Number(b.completed) || (a.reminderAt ?? '').localeCompare(b.reminderAt ?? '')), [data.tasks]);
  function toggle(task: DayTask) { void setTaskCompletion(task, !task.completed).then((nextTask) => update((state) => ({ ...state, tasks: state.tasks.map((item) => item.id === task.id ? nextTask : item) }))); }
  function remove(task: DayTask) { void cancelTaskReminder(task).then(() => update((state) => ({ ...state, tasks: state.tasks.filter((item) => item.id !== task.id) }))); }
  function add(task: DayTask) { update((state) => ({ ...state, tasks: [task, ...state.tasks] })); }
  function askForPreciseDelivery() {
    if (Platform.OS !== 'android') return;
    Alert.alert('Allow closer-timed reminders?', 'Android can defer some reminders to save battery. You can allow Daylight to use Android’s Alarms & reminders access for closer timing. This does not create Samsung Clock alarms.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Android settings', onPress: () => { void Notifications.requestExactAlarmPermissionsAsync().catch(() => Alert.alert('Could not open settings', 'You can enable Alarms & reminders in Daylight’s Android app settings.')); } },
    ]);
  }
  async function setClockAlarm() {
    try {
      await startActivityAsync('android.intent.action.SET_ALARM', { extra: { 'android.intent.extra.alarm.MESSAGE': 'Daylight' } });
    } catch {
      Alert.alert('Could not open Clock', 'Open Samsung Clock and set the alarm there.');
    }
  }
  const withReminder = tasks.filter((task) => (task.reminderAt || task.time) && !task.completed);
  const anytime = tasks.filter((task) => (!task.reminderAt && !task.time) || task.completed);

  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
    <PageHeader kicker="A little structure" title="Plan your day." subtitle="Make space for the important things, with room to breathe." />
    <Card style={styles.summary}><View style={styles.summaryIcon}><Ionicons name="sparkles-outline" size={21} color={colors.orange} /></View><View style={{ flex: 1 }}><Text style={styles.summaryTitle}>{tasks.filter((task) => !task.completed).length} things left in your plan</Text><Text style={styles.summaryBody}>Small steps are still progress.</Text></View><Pressable accessibilityLabel="Add a task" style={styles.addCircle} onPress={() => setComposer(true)}><Ionicons name="add" size={21} color="#fff" /></Pressable></Card>
    <Pressable style={styles.clockLaunch} onPress={() => void setClockAlarm()}><View style={styles.clockLaunchIcon}><Ionicons name="alarm-outline" size={20} color="#A85B25" /></View><View style={{ flex: 1 }}><Text style={styles.clockLaunchTitle}>Set a Samsung Clock alarm</Text><Text style={styles.clockLaunchText}>A real Android alarm that rings from Clock</Text></View><Ionicons name="open-outline" size={16} color={colors.muted} /></Pressable>
    <SectionTitle title="At a time" subtitle="Android reminders notify you; web reminders only work while the web app is open." />
    <Card style={styles.list}>{withReminder.length ? withReminder.map((task) => <TaskRow key={task.id} task={task} onToggle={() => toggle(task)} onDelete={() => remove(task)} />) : <EmptyState icon="alarm-outline" title="No reminders yet" body="Add a task and choose a reminder time." />}</Card>
    <SectionTitle title="Whenever works" />
    <Card style={styles.list}>{anytime.length ? anytime.map((task) => <TaskRow key={task.id} task={task} onToggle={() => toggle(task)} onDelete={() => remove(task)} />) : <EmptyState icon="checkmark-done-outline" title="A clear list" body="Add a task when something comes to mind." />}</Card>
    <View style={styles.note}><Ionicons name="information-circle-outline" size={17} color={colors.muted} /><Text style={styles.noteText}>Daylight reminders are app notifications. Android may deliver them a little later when precise timing access is off.</Text></View>
    <View style={styles.note}><Ionicons name="alarm-outline" size={17} color={colors.muted} /><Text style={styles.noteText}>Samsung Clock alarms are owned by Clock. Removing a related task in Daylight won’t cancel that alarm.</Text></View>
    {Platform.OS === 'android' && <Pressable style={styles.precise} onPress={askForPreciseDelivery}><Text style={styles.preciseText}>Set up closer-timed reminders</Text><Ionicons name="chevron-forward" size={15} color={colors.green} /></Pressable>}
  </ScrollView><TaskComposer visible={composer} onClose={() => setComposer(false)} onSave={add} /></SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, page: { paddingHorizontal: 18, paddingBottom: 30 }, summary: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#FFFFFF', borderColor: colors.line }, summaryIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center' }, summaryTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' }, summaryBody: { color: colors.muted, fontSize: 11, marginTop: 4 }, addCircle: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.orange, justifyContent: 'center', alignItems: 'center' }, clockLaunch: { marginTop: 11, flexDirection: 'row', alignItems: 'center', gap: 11, borderRadius: 16, borderWidth: 1, borderColor: '#F5D9C7', backgroundColor: colors.orangeSoft, padding: 12 }, clockLaunchIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#FFE4D3', justifyContent: 'center', alignItems: 'center' }, clockLaunchTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' }, clockLaunchText: { color: colors.muted, fontSize: 10, marginTop: 3 }, list: { paddingVertical: 4 }, note: { flexDirection: 'row', gap: 8, marginTop: 17, paddingHorizontal: 3, alignItems: 'flex-start' }, noteText: { flex: 1, fontSize: 11, lineHeight: 17, color: colors.muted }, precise: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, marginTop: 12, paddingVertical: 8, paddingHorizontal: 3 }, preciseText: { color: colors.ink, fontSize: 11, fontWeight: '700' } });

