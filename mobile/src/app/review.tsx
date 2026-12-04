import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, PageHeader, SectionTitle } from '../components/ui';
import { useDaylight } from '../lib/DaylightContext';
import { todayKey } from '../lib/daylight';
import { colors } from '../theme';

type ReviewKind = 'daily' | 'weekly';
function weekKey() {
  const date = new Date();
  const start = new Date(date.getFullYear(), 0, 1);
  const week = Math.ceil((((date.getTime() - start.getTime()) / 86400000) + start.getDay() + 1) / 7);
  return `${date.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export default function ReviewScreen() {
  const { data, update } = useDaylight();
  const [kind, setKind] = useState<ReviewKind>('daily');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const today = todayKey();
  const key = kind === 'daily' ? today : weekKey();
  const saved = useMemo(() => data.reviews.find((item) => item.kind === kind && item.date === key), [data.reviews, kind, key]);
  const note = drafts[`${kind}:${key}`] ?? saved?.note ?? '';

  function save() {
    if (!note.trim()) { Alert.alert('Add a thought first', 'A sentence is enough.'); return; }
    const review = { id: `${kind}:${key}`, kind, date: key, note: note.trim() };
    update((state) => ({ ...state, reviews: [review, ...state.reviews.filter((item) => item.id !== review.id)] }));
    Alert.alert('Saved for you', kind === 'daily' ? 'Your daily reflection is saved on this phone.' : 'Your weekly review is saved on this phone.');
  }

  return <SafeAreaView style={styles.safe} edges={['top']}><ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
    <PageHeader kicker="Close the loop" title="Take a moment." subtitle="Notice what moved you forward, then start fresh." />
    <View style={styles.toggle}>
      {(['daily', 'weekly'] as const).map((item) => <Pressable key={item} onPress={() => setKind(item)} style={[styles.toggleButton, kind === item && styles.toggleActive]}><Text style={[styles.toggleText, kind === item && styles.toggleTextActive]}>{item === 'daily' ? 'Daily review' : 'Weekly review'}</Text></Pressable>)}
    </View>
    <Card style={styles.promptCard}><View style={styles.promptIcon}><Ionicons name={kind === 'daily' ? 'moon-outline' : 'calendar-outline'} size={21} color={colors.green} /></View><Text style={styles.promptTitle}>{kind === 'daily' ? 'What went well today?' : 'What are you proud of this week?'}</Text><Text style={styles.promptBody}>{kind === 'daily' ? 'What mattered, what felt good, and what can wait for tomorrow?' : 'Where did your energy go? What do you want more of next week?'}</Text><TextInput multiline textAlignVertical="top" value={note} onChangeText={(value) => setDrafts((current) => ({ ...current, [`${kind}:${key}`]: value }))} placeholder="A few honest words are enough…" placeholderTextColor="#9AA59F" style={styles.noteInput} /></Card>
    <Pressable style={styles.saveButton} onPress={save}><Text style={styles.saveText}>Save my reflection</Text><Ionicons name="arrow-forward" size={17} color="#fff" /></Pressable>
    <SectionTitle title="Past reflections" />
    {data.reviews.slice(0, 6).length ? data.reviews.slice(0, 6).map((review) => <Card key={review.id} style={styles.past}><View style={styles.pastHeader}><Text style={styles.pastKind}>{review.kind === 'daily' ? 'DAILY' : 'WEEKLY'}</Text><Text style={styles.pastDate}>{review.date}</Text></View><Text style={styles.pastText}>{review.note}</Text></Card>) : <View style={styles.empty}><Text style={styles.emptyTitle}>Your story is just starting.</Text><Text style={styles.emptyBody}>Reviews stay here on your phone.</Text></View>}
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: colors.canvas }, page: { paddingHorizontal: 20, paddingBottom: 30 }, toggle: { flexDirection: 'row', backgroundColor: '#E9ECE7', borderRadius: 15, padding: 4, marginBottom: 14 }, toggleButton: { flex: 1, minHeight: 41, alignItems: 'center', justifyContent: 'center', borderRadius: 12 }, toggleActive: { backgroundColor: '#fff', shadowColor: '#244339', shadowOpacity: 0.08, shadowRadius: 5, elevation: 1 }, toggleText: { color: colors.muted, fontSize: 12, fontWeight: '600' }, toggleTextActive: { color: colors.green, fontWeight: '800' }, promptCard: { padding: 19 }, promptIcon: { width: 40, height: 40, backgroundColor: colors.greenSoft, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, promptTitle: { color: colors.ink, fontWeight: '700', fontSize: 18, marginTop: 15 }, promptBody: { color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 6 }, noteInput: { minHeight: 145, textAlignVertical: 'top', backgroundColor: '#F7F8F4', borderColor: colors.line, borderWidth: 1, borderRadius: 15, padding: 14, color: colors.ink, fontSize: 13, lineHeight: 19, marginTop: 17 }, saveButton: { marginTop: 13, minHeight: 54, borderRadius: 16, backgroundColor: colors.green, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 9 }, saveText: { color: '#fff', fontWeight: '700', fontSize: 14 }, past: { marginBottom: 9, padding: 15 }, pastHeader: { flexDirection: 'row', justifyContent: 'space-between' }, pastKind: { color: colors.green, fontSize: 9, letterSpacing: 1.2, fontWeight: '800' }, pastDate: { color: colors.muted, fontSize: 10 }, pastText: { color: colors.ink, fontSize: 12, lineHeight: 18, marginTop: 8 }, empty: { alignItems: 'center', padding: 21 }, emptyTitle: { color: colors.ink, fontSize: 13, fontWeight: '700' }, emptyBody: { color: colors.muted, fontSize: 11, marginTop: 5 } });
