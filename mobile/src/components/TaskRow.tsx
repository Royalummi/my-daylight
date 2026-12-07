import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DayTask } from '../lib/daylight';
import { colors } from '../theme';

export function TaskRow({ task, onToggle, onDelete }: { task: DayTask; onToggle: () => void; onDelete?: () => void }) {
  const time = task.reminderAt ? new Date(task.reminderAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : task.time ? new Date(`2000-01-01T${task.time}:00`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : null;
  return <View style={styles.row}>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: task.completed }} onPress={onToggle} style={[styles.check, task.completed && styles.checked]}>
      {task.completed && <Ionicons name="checkmark" size={14} color="#fff" />}
    </Pressable>
    <View style={styles.copy}><Text style={[styles.label, task.completed && styles.done]}>{task.title}</Text>{time && <Text style={styles.time}><Ionicons name={task.systemAlarm ? 'alarm-outline' : 'notifications-outline'} size={12} color={colors.green} />  {task.systemAlarm ? 'Clock alarm' : task.webReminder ? 'Web app reminder' : 'Reminder'} · {time}</Text>}</View>
    {onDelete && <Pressable accessibilityLabel="Delete task" onPress={onDelete} hitSlop={10} style={styles.remove}><Ionicons name="close" size={17} color={colors.muted} /></Pressable>}
  </View>;
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', minHeight: 53, borderBottomWidth: 1, borderBottomColor: colors.line, gap: 12 }, check: { width: 22, height: 22, borderRadius: 7, borderWidth: 1.5, borderColor: '#BBC4D0', alignItems: 'center', justifyContent: 'center' }, checked: { backgroundColor: colors.orange, borderColor: colors.orange }, copy: { flex: 1 }, label: { fontSize: 14, lineHeight: 19, color: colors.ink, fontWeight: '500' }, done: { textDecorationLine: 'line-through', color: colors.muted }, time: { fontSize: 11, color: colors.muted, marginTop: 3 }, remove: { padding: 6 } });

