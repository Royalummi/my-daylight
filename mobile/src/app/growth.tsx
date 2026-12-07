import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, EmptyState, PageHeader, SectionTitle } from '../components/ui';
import { useDaylight } from '../lib/DaylightContext';
import { todayKey } from '../lib/daylight';
import { colors } from '../theme';

export default function GrowthScreen() {
  const { data, update } = useDaylight();
  const [topic, setTopic] = useState('');
  const [careerTitle, setCareerTitle] = useState('');
  const [idea, setIdea] = useState('');
  const today = todayKey();
  const studyMinutes = useMemo(() => data.studySessions.filter((session) => session.date === today).reduce((sum, session) => sum + session.minutes, 0), [data.studySessions, today]);
  const weekMinutes = useMemo(() => { const start = new Date(); start.setDate(start.getDate() - ((start.getDay() + 6) % 7)); start.setHours(0, 0, 0, 0); return data.studySessions.filter((session) => new Date(`${session.date}T00:00:00`) >= start).reduce((sum, session) => sum + session.minutes, 0); }, [data.studySessions]);

  function addStudy(minutes: number) {
    const clean = topic.trim() || 'MBA study';
    update((state) => ({ ...state, studySessions: [{ id: `${Date.now()}`, topic: clean, minutes, date: today }, ...state.studySessions] }));
    setTopic('');
  }
  function addCareer() {
    const clean = careerTitle.trim(); if (!clean) return;
    update((state) => ({ ...state, careerActions: [{ id: `${Date.now()}`, title: clean, done: false }, ...state.careerActions] })); setCareerTitle('');
  }
  function addIdea() {
    const clean = idea.trim(); if (!clean) return;
    update((state) => ({ ...state, contentIdeas: [{ id: `${Date.now()}`, title: clean, status: 'Idea' }, ...state.contentIdeas] })); setIdea('');
  }

  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    <PageHeader kicker="Invest in yourself" title="Keep growing." subtitle="A little progress in the places that matter to you." />

    <Card style={styles.studyCard}><View style={styles.studyTop}><View><Text style={styles.kicker}>MBA STUDY</Text><Text style={styles.studyMinutes}>{studyMinutes}<Text style={styles.minutesUnit}> min today</Text></Text></View><View style={styles.studyIcon}><Ionicons name="school-outline" size={22} color={colors.green} /></View></View><View style={styles.weekLine}><Text style={styles.weekLabel}>This week</Text><Text style={styles.weekValue}>{Math.floor(weekMinutes / 60)}h {weekMinutes % 60}m</Text></View><View style={styles.weekTrack}><View style={[styles.weekFill, { width: `${Math.min(weekMinutes / 300 * 100, 100)}%` }]} /></View><TextInput value={topic} onChangeText={setTopic} placeholder="Topic (optional) · e.g. Marketing" placeholderTextColor="#9AA59F" style={styles.input} /><View style={styles.sessionButtons}>{[25, 50].map((minutes) => <Pressable key={minutes} onPress={() => addStudy(minutes)} style={styles.sessionButton}><Ionicons name="play" size={11} color={colors.green} /><Text style={styles.sessionText}>Log {minutes} min</Text></Pressable>)}</View></Card>

    <SectionTitle title="Career next steps" subtitle="Turn ambition into one small action." />
    <Card style={styles.card}><View style={styles.inlineForm}><TextInput value={careerTitle} onChangeText={setCareerTitle} placeholder="Reach out, learn, update…" placeholderTextColor="#9AA59F" style={styles.inlineInput} onSubmitEditing={addCareer} returnKeyType="done" /><Pressable onPress={addCareer} style={styles.plus}><Ionicons name="add" size={20} color="#fff" /></Pressable></View>{data.careerActions.length ? data.careerActions.map((item) => <Pressable key={item.id} style={styles.actionRow} onPress={() => update((state) => ({ ...state, careerActions: state.careerActions.map((action) => action.id === item.id ? { ...action, done: !action.done } : action) }))}><Ionicons name={item.done ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={item.done ? colors.green : '#93A09A'} /><Text style={[styles.actionTitle, item.done && styles.actionDone]}>{item.title}</Text></Pressable>) : <EmptyState icon="briefcase-outline" title="Your next move starts here" body="Add one career action you can take this week." />}</Card>

    <SectionTitle title="Content ideas" subtitle="Collect a thought before it slips away." />
    <Card style={styles.card}><View style={styles.inlineForm}><TextInput value={idea} onChangeText={setIdea} placeholder="A post, story, or lesson…" placeholderTextColor="#9AA59F" style={styles.inlineInput} onSubmitEditing={addIdea} returnKeyType="done" /><Pressable onPress={addIdea} style={styles.plus}><Ionicons name="add" size={20} color="#fff" /></Pressable></View>{data.contentIdeas.length ? data.contentIdeas.map((item) => <View key={item.id} style={styles.ideaRow}><View style={styles.ideaDot} /><Text style={styles.ideaTitle}>{item.title}</Text><Text style={styles.ideaTag}>{item.status}</Text></View>) : <EmptyState icon="bulb-outline" title="Keep your ideas close" body="Drop in a thought whenever inspiration shows up." />}</Card>
    <Text style={styles.footer}>Steady beats spectacular.</Text>
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, page: { paddingHorizontal: 18, paddingBottom: 30 }, studyCard: { backgroundColor: '#FFFFFF', borderColor: colors.line }, studyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, kicker: { fontSize: 9, letterSpacing: 1.4, color: colors.orange, fontWeight: '800' }, studyMinutes: { fontSize: 29, fontWeight: '800', color: colors.ink, marginTop: 6 }, minutesUnit: { fontSize: 13, fontWeight: '500', color: colors.muted }, studyIcon: { width: 43, height: 43, borderRadius: 13, backgroundColor: colors.orangeSoft, justifyContent: 'center', alignItems: 'center' }, weekLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 }, weekLabel: { color: colors.muted, fontSize: 11 }, weekValue: { color: colors.ink, fontSize: 11, fontWeight: '700' }, weekTrack: { height: 5, borderRadius: 5, backgroundColor: '#EEF1F5', overflow: 'hidden', marginTop: 7 }, weekFill: { height: 5, borderRadius: 5, backgroundColor: colors.orange }, input: { backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11, marginTop: 15, borderWidth: 1, borderColor: colors.line, color: colors.ink, fontSize: 12 }, sessionButtons: { flexDirection: 'row', gap: 8, marginTop: 10 }, sessionButton: { flexDirection: 'row', gap: 6, alignItems: 'center', borderColor: '#F4D7C4', borderWidth: 1, backgroundColor: colors.orangeSoft, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 }, sessionText: { fontSize: 11, color: colors.ink, fontWeight: '700' }, card: { paddingTop: 12, paddingBottom: 12 }, inlineForm: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 4 }, inlineInput: { flex: 1, backgroundColor: '#F7F8FA', borderWidth: 1, borderColor: colors.line, borderRadius: 12, minHeight: 44, paddingHorizontal: 12, color: colors.ink, fontSize: 12 }, plus: { width: 39, height: 39, borderRadius: 12, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }, actionRow: { minHeight: 43, flexDirection: 'row', alignItems: 'center', gap: 9, borderBottomWidth: 1, borderBottomColor: '#EEF1F5' }, actionTitle: { color: colors.ink, fontSize: 12, flex: 1 }, actionDone: { color: colors.muted, textDecorationLine: 'line-through' }, ideaRow: { flexDirection: 'row', alignItems: 'center', minHeight: 39, gap: 8, borderBottomWidth: 1, borderBottomColor: '#EEF1F5' }, ideaDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.orange }, ideaTitle: { flex: 1, color: colors.ink, fontSize: 12 }, ideaTag: { color: colors.muted, fontSize: 9, backgroundColor: colors.plumSoft, overflow: 'hidden', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 9 }, footer: { textAlign: 'center', marginTop: 21, color: '#9AA5B4', fontSize: 11 } });

