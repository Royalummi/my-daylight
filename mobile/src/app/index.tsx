import { Ionicons } from '@expo/vector-icons';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import * as Speech from 'expo-speech';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TaskComposer } from '../components/TaskComposer';
import { Card, SectionTitle } from '../components/ui';
import { TaskRow } from '../components/TaskRow';
import { useDaylight } from '../lib/DaylightContext';
import { cancelTaskReminder, DayTask, setTaskCompletion, todayKey } from '../lib/daylight';
import { colors } from '../theme';

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

export default function TodayScreen() {
  const { data, ready, update, userId, syncStatus } = useDaylight();
  const [composer, setComposer] = useState(false);
  const [voiceDraft, setVoiceDraft] = useState('');
  const [listening, setListening] = useState(false);
  const completedCount = data.tasks.filter((task) => task.completed).length;
  const completedHabits = data.habits.filter((habit) => habit.completedDate === todayKey()).length;
  const studyMinutesToday = data.studySessions.filter((session) => session.date === todayKey()).reduce((sum, session) => sum + session.minutes, 0);
  const completionRate = data.tasks.length ? Math.round(completedCount / data.tasks.length * 100) : 0;
  const dateLabel = useMemo(() => new Intl.DateTimeFormat('en-IN', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()), []);

  useEffect(() => {
    const resultSub = ExpoSpeechRecognitionModule.addListener('result', (event) => {
      const spoken = event.results?.[0]?.transcript?.trim();
      if (event.isFinal && spoken) {
        setVoiceDraft(spoken);
        setListening(false);
        ExpoSpeechRecognitionModule.stop();
        setComposer(true);
      }
    });
    const errorSub = ExpoSpeechRecognitionModule.addListener('error', (event) => {
      setListening(false);
      Alert.alert('Could not hear that', event.message || 'Please try the voice button again.');
    });
    const endSub = ExpoSpeechRecognitionModule.addListener('end', () => setListening(false));
    return () => { resultSub.remove(); errorSub.remove(); endSub.remove(); };
  }, []);

  async function startVoice() {
    try {
      const permissions = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permissions.granted) {
        Alert.alert('Microphone permission needed', 'Allow speech recognition to add a task by voice.');
        return;
      }
      void Speech.stop();
      setListening(true);
      ExpoSpeechRecognitionModule.start({ lang: 'en-IN', interimResults: false, maxAlternatives: 1 });
    } catch {
      setListening(false);
      Alert.alert('Voice input unavailable', 'Try again or add your task with the + button.');
    }
  }

  function addTask(task: DayTask) {
    update((current) => ({ ...current, tasks: [task, ...current.tasks] }));
    setVoiceDraft('');
  }

  function toggleTask(task: DayTask) {
    void setTaskCompletion(task, !task.completed).then((nextTask) => update((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === task.id ? nextTask : item) })));
  }

  function deleteTask(task: DayTask) {
    void cancelTaskReminder(task).then(() => update((current) => ({ ...current, tasks: current.tasks.filter((item) => item.id !== task.id) })));
  }

  function toggleHabit(id: string) {
    const today = todayKey();
    update((current) => ({ ...current, habits: current.habits.map((habit) => habit.id === id ? { ...habit, completedDate: habit.completedDate === today ? undefined : today } : habit) }));
  }

  function speakPlan() {
    const priorities = data.priorities.map((item) => item.trim()).filter(Boolean);
    const remaining = data.tasks.filter((task) => !task.completed).map((task) => task.title);
    const summary = [
      `${greeting()}. Here is a quick look at today.`,
      priorities.length ? `Your priorities are: ${priorities.join('. ')}` : '',
      remaining.length ? `You have ${remaining.length} tasks left: ${remaining.join('. ')}` : 'There are no unfinished tasks right now.',
    ].filter(Boolean).join(' ');
    Speech.speak(summary, { language: 'en-IN', rate: 0.94 });
  }

  if (!ready) return <SafeAreaView style={styles.safe}><View style={styles.loading}><Text style={styles.loadingText}>Getting your day ready…</Text></View></SafeAreaView>;

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <ScrollView contentContainerStyle={styles.page} showsVerticalScrollIndicator={false}>
      <View style={styles.topline}><View style={styles.brand}><View style={styles.brandIcon}><Ionicons name="sunny" size={17} color={colors.orange} /></View><Text style={styles.brandText}>daylight</Text></View><View style={styles.topActions}><View accessibilityLabel={syncStatus === 'synced' ? 'Synced to your account' : syncStatus === 'offline' ? 'Saved on device; sync paused' : syncStatus === 'device' ? 'Saved on this device only' : 'Syncing your data'} style={[styles.syncPill, syncStatus === 'offline' && styles.syncOffline]}><Ionicons name={syncStatus === 'synced' ? 'cloud-done-outline' : syncStatus === 'offline' ? 'cloud-offline-outline' : syncStatus === 'device' ? 'phone-portrait-outline' : 'cloud-upload-outline'} size={14} color={syncStatus === 'offline' ? colors.danger : colors.orange} /><Text style={[styles.syncText, syncStatus === 'offline' && styles.syncTextOffline]}>{syncStatus === 'synced' ? 'Synced' : syncStatus === 'offline' ? 'Offline' : syncStatus === 'device' ? 'On device' : 'Syncing'}</Text></View><Pressable accessibilityLabel="Your profile" onPress={() => Alert.alert('Your space', userId ? 'Your Daylight data is connected to your signed-in Supabase account.' : 'Your Daylight data is saved on this phone. Sign in from Ask AI to sync it to your Supabase account.')} style={styles.profile}><Ionicons name="person-outline" size={18} color={colors.ink} /></Pressable></View></View>
      <View style={styles.greeting}><Text style={styles.greetingDate}>{dateLabel.toUpperCase()}</Text><Text style={styles.greetingTitle}>{greeting()}.</Text><Text style={styles.greetingSub}>Your day, in focus.</Text></View>

      <Card style={styles.focusCard}>
        <View style={styles.focusTop}><View style={styles.focusMetric}><Text style={styles.focusKicker}>TODAY’S PROGRESS</Text><Text style={styles.focusTitle}>{completedCount}<Text style={styles.focusDenom}> / {data.tasks.length}</Text></Text><Text style={styles.focusSmall}>{completedCount === data.tasks.length && data.tasks.length ? 'You showed up today.' : 'Tasks completed'}</Text></View><View style={styles.progressBadge}><Text style={styles.progressPercent}>{completionRate}%</Text><Text style={styles.progressLabel}>DONE</Text></View></View>
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${completionRate}%` }]} /></View>
        <View style={styles.statRow}>
          <View style={styles.stat}><View style={styles.statIcon}><Ionicons name="checkbox-outline" size={14} color={colors.orange} /></View><Text style={styles.statValue}>{Math.max(data.tasks.length - completedCount, 0)}</Text><Text style={styles.statLabel}>LEFT</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><View style={styles.statIcon}><Ionicons name="leaf-outline" size={14} color={colors.orange} /></View><Text style={styles.statValue}>{completedHabits}<Text style={styles.statTotal}>/{data.habits.length}</Text></Text><Text style={styles.statLabel}>HABITS</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><View style={styles.statIcon}><Ionicons name="school-outline" size={14} color={colors.orange} /></View><Text style={styles.statValue}>{studyMinutesToday}<Text style={styles.statTotal}>m</Text></Text><Text style={styles.statLabel}>MBA STUDY</Text></View>
        </View>
      </Card>

      <SectionTitle title="Your top 3" />
      <Card style={{ paddingTop: 7, paddingBottom: 7 }}>
        {[0, 1, 2].map((index) => <View key={index} style={styles.priorityRow}><Text style={styles.priorityNumber}>0{index + 1}</Text><TextInput value={data.priorities[index] ?? ''} onChangeText={(value) => update((current) => { const priorities = [...current.priorities]; priorities[index] = value; return { ...current, priorities }; })} placeholder={['The one thing that matters most', 'A second important thing', 'If I have the space'][index]} placeholderTextColor="#9AA59F" style={styles.priorityInput} /></View>)}
      </Card>

      <SectionTitle title="Today’s tasks" action="+ Add" onAction={() => setComposer(true)} />
      <Card style={styles.taskCard}>
        {data.tasks.length ? data.tasks.map((task) => <TaskRow key={task.id} task={task} onToggle={() => toggleTask(task)} onDelete={() => deleteTask(task)} />) : <View style={styles.emptyTasks}><Text style={styles.emptyTitle}>A little structure, on your terms.</Text><Text style={styles.emptyBody}>Add one task to give today a starting point.</Text><Pressable style={styles.addFirst} onPress={() => setComposer(true)}><Ionicons name="add" size={17} color="#fff" /><Text style={styles.addFirstText}>Add a task</Text></Pressable></View>}
      </Card>

      <SectionTitle title="Small promises" subtitle="A gentle check-in, no streak pressure." />
      <Card style={styles.habitsCard}>
        {data.habits.map((habit) => {
          const complete = habit.completedDate === todayKey();
          return <Pressable key={habit.id} onPress={() => toggleHabit(habit.id)} style={styles.habitRow}><View style={[styles.habitIcon, complete && styles.habitIconDone]}><Ionicons name={complete ? 'checkmark' : 'leaf-outline'} size={16} color={complete ? '#fff' : colors.green} /></View><Text style={[styles.habitText, complete && styles.habitDone]}>{habit.name}</Text><Text style={styles.habitCheck}>{complete ? 'Done for today' : 'Tap when done'}</Text></Pressable>;
        })}
      </Card>

      <View style={styles.voiceHint}><View style={styles.voiceHintIcon}><Ionicons name="mic-outline" size={18} color={colors.green} /></View><Text style={styles.voiceHintText}>Speak a task, or hear a quick plan.</Text><Pressable accessibilityLabel="Hear today's plan" onPress={speakPlan} style={styles.speakButton}><Ionicons name="volume-high-outline" size={18} color={colors.green} /></Pressable><Pressable accessibilityLabel={listening ? 'Stop voice input' : 'Add task by voice'} onPress={() => listening ? ExpoSpeechRecognitionModule.stop() : void startVoice()} style={[styles.micButton, listening && styles.micListening]}><Ionicons name={listening ? 'stop' : 'mic'} size={20} color="#fff" /></Pressable></View>
      <Text style={styles.footer}>Your day, gently in focus.</Text>
    </ScrollView>
    <TaskComposer key={voiceDraft || 'manual'} visible={composer} initialTitle={voiceDraft} onClose={() => { setComposer(false); setVoiceDraft(''); setListening(false); }} onSave={addTask} />
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, page: { paddingHorizontal: 20, paddingBottom: 26 }, loading: { flex: 1, justifyContent: 'center', alignItems: 'center' }, loadingText: { color: colors.muted, fontSize: 14 },
  topline: { height: 45, alignItems: 'center', justifyContent: 'space-between', flexDirection: 'row' }, brand: { flexDirection: 'row', alignItems: 'center', gap: 8 }, brandIcon: { width: 29, height: 29, borderRadius: 10, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center' }, brandText: { fontWeight: '800', fontSize: 16, letterSpacing: -0.3, color: colors.ink }, topActions: { flexDirection: 'row', alignItems: 'center', gap: 8 }, syncPill: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: '#FFFFFF', borderColor: colors.line, borderWidth: 1, borderRadius: 11, paddingHorizontal: 9 }, syncOffline: { backgroundColor: '#FFF4F4', borderColor: '#F3DADB' }, syncText: { color: colors.muted, fontSize: 10, fontWeight: '700' }, syncTextOffline: { color: colors.danger }, profile: { backgroundColor: '#fff', borderColor: colors.line, borderWidth: 1, width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  greeting: { paddingTop: 14, paddingBottom: 14 }, greetingDate: { color: colors.orange, fontSize: 9, letterSpacing: 1.25, fontWeight: '800' }, greetingTitle: { color: colors.ink, fontSize: 25, lineHeight: 30, letterSpacing: -0.6, fontWeight: '700', marginTop: 4 }, greetingSub: { color: colors.muted, fontSize: 12, marginTop: 2 },
  focusCard: { backgroundColor: colors.ink, borderColor: colors.ink, padding: 17, borderRadius: 20 }, focusTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, focusMetric: { flex: 1 }, focusKicker: { color: '#F6A16D', fontWeight: '800', fontSize: 9, letterSpacing: 1.2 }, focusTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 30, lineHeight: 35, marginTop: 3 }, focusDenom: { color: '#A9B6C9', fontWeight: '600', fontSize: 18 }, progressBadge: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#1B3456', borderColor: '#38516F', borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, progressPercent: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 }, progressLabel: { color: '#A9B6C9', fontWeight: '700', fontSize: 7, letterSpacing: 1 }, progressTrack: { height: 6, backgroundColor: '#314660', borderRadius: 6, marginTop: 14, overflow: 'hidden' }, progressFill: { height: 6, backgroundColor: colors.orange, borderRadius: 6 }, focusSmall: { fontSize: 10, color: '#B5C0D0', marginTop: 3 }, statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 15, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#2D415B' }, stat: { flex: 1, alignItems: 'center' }, statIcon: { width: 24, height: 24, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#273B55', marginBottom: 4 }, statValue: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' }, statTotal: { color: '#A9B6C9', fontSize: 10, fontWeight: '600' }, statLabel: { color: '#A9B6C9', fontSize: 7, letterSpacing: 0.65, fontWeight: '700', marginTop: 3 }, statDivider: { width: 1, height: 36, backgroundColor: '#2D415B' },
  priorityRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, borderBottomColor: '#EEF1F5', borderBottomWidth: 1 }, priorityNumber: { fontSize: 11, fontWeight: '800', color: colors.orange, width: 21 }, priorityInput: { flex: 1, color: colors.ink, paddingVertical: 10, fontSize: 13 }, taskCard: { paddingTop: 4, paddingBottom: 4 }, emptyTasks: { paddingVertical: 15, alignItems: 'center' }, emptyTitle: { color: colors.ink, fontWeight: '700', fontSize: 14 }, emptyBody: { color: colors.muted, textAlign: 'center', fontSize: 12, marginTop: 5 }, addFirst: { marginTop: 13, borderRadius: 12, paddingHorizontal: 15, paddingVertical: 9, flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: colors.ink }, addFirstText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  habitsCard: { paddingTop: 5, paddingBottom: 5 }, habitRow: { minHeight: 51, alignItems: 'center', flexDirection: 'row', gap: 11, borderBottomWidth: 1, borderBottomColor: '#EEF1F5' }, habitIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center' }, habitIconDone: { backgroundColor: colors.ink }, habitText: { flex: 1, color: colors.ink, fontSize: 13, fontWeight: '600' }, habitDone: { color: colors.muted, textDecorationLine: 'line-through' }, habitCheck: { fontSize: 10, color: colors.muted },
  voiceHint: { marginTop: 18, backgroundColor: '#fff', borderColor: colors.line, borderWidth: 1, borderRadius: 16, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }, voiceHintIcon: { width: 31, height: 31, borderRadius: 10, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center' }, voiceHintText: { flex: 1, color: colors.muted, fontSize: 11, lineHeight: 15 }, speakButton: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.greenSoft, justifyContent: 'center', alignItems: 'center' }, micButton: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' }, micListening: { backgroundColor: colors.danger }, footer: { textAlign: 'center', color: '#9AA5B4', fontSize: 11, marginTop: 20 },
});

