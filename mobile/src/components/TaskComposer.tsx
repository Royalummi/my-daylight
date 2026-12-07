import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { ResultCode, startActivityAsync } from 'expo-intent-launcher';
import { useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { DayTask, scheduleReminder } from '../lib/daylight';
import { colors } from '../theme';

export function TaskComposer({ visible, onClose, onSave, initialTitle = '' }: {
  visible: boolean;
  onClose: () => void;
  onSave: (task: DayTask) => void;
  initialTitle?: string;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [reminder, setReminder] = useState<Date | null>(null);
  const [pickerValue, setPickerValue] = useState(new Date(2000, 0, 1, 9));
  const [showPicker, setShowPicker] = useState(false);

  function close() {
    setTitle('');
    setReminder(null);
    setShowPicker(false);
    onClose();
  }

  function onTimeChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === 'android') setShowPicker(false);
    if (event.type === 'set' && selected) setReminder(selected);
  }

  async function save() {
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      Alert.alert('Add a task name', 'Give this task a short name first.');
      return;
    }
    let notificationId: string | undefined;
    if (reminder) {
      if (reminder.getTime() <= Date.now()) {
        Alert.alert('Choose a future time', 'This reminder time has already passed.');
        return;
      }
      try {
        notificationId = await scheduleReminder(cleanTitle, reminder);
      } catch (error) {
        Alert.alert('Reminder not set', error instanceof Error ? error.message : 'Please try again.');
        return;
      }
    }
    onSave({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title: cleanTitle, completed: false, reminderAt: reminder?.toISOString(), notificationId });
    setTitle('');
    setReminder(null);
    setShowPicker(false);
    onClose();
  }

  async function setSamsungAlarm() {
    if (!reminder) return;
    if (!title.trim()) {
      Alert.alert('Add a task name', 'Give this alarm a short label first.');
      return;
    }
    try {
      const result = await startActivityAsync('android.intent.action.SET_ALARM', { extra: {
        'android.intent.extra.alarm.HOUR': reminder.getHours(),
        'android.intent.extra.alarm.MINUTES': reminder.getMinutes(),
        'android.intent.extra.alarm.MESSAGE': title.trim(),
        'android.intent.extra.alarm.SKIP_UI': false,
      } });
      if (result.resultCode === ResultCode.Success) {
        onSave({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title: title.trim(), completed: false, reminderAt: reminder.toISOString(), systemAlarm: true });
        setTitle('');
        setReminder(null);
        setShowPicker(false);
        onClose();
      }
    } catch {
      Alert.alert('Could not open Clock', 'Open Samsung Clock and add this alarm there.');
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.scrim}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.eyebrow}>MAKE ROOM FOR IT</Text>
          <Text style={styles.title}>Add to your day</Text>
          <TextInput autoFocus value={title} onChangeText={setTitle} placeholder="What would you like to do?" placeholderTextColor={colors.muted} style={styles.input} returnKeyType="done" onSubmitEditing={() => void save()} />
          <Pressable style={styles.timeButton} onPress={() => { setPickerValue(reminder ?? new Date()); setShowPicker(true); }}>
            <Ionicons name="time-outline" size={22} color={colors.orange} />
            <View style={{ flex: 1 }}>
              <Text style={styles.timeTitle}>{reminder ? reminder.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : 'Add a reminder'}</Text>
              <Text style={styles.timeHint}>An app notification at a time you choose</Text>
            </View>
            {reminder ? <Pressable accessibilityLabel="Remove reminder time" hitSlop={12} onPress={() => setReminder(null)}><Ionicons name="close-circle" size={20} color={colors.muted} /></Pressable> : <Ionicons name="chevron-forward" size={17} color={colors.muted} />}
          </Pressable>
          {showPicker && <DateTimePicker value={pickerValue} mode="time" display="spinner" onChange={onTimeChange} />}
          <Pressable style={styles.save} onPress={() => void save()}><Text style={styles.saveText}>Add to today</Text></Pressable>
          {reminder && Platform.OS === 'android' && <Pressable style={styles.clockButton} onPress={() => void setSamsungAlarm()}><Ionicons name="alarm-outline" size={22} color={colors.orange} /><View style={{ flex: 1 }}><Text style={styles.clockTitle}>Set a real alarm in Samsung Clock</Text><Text style={styles.clockHint}>Clock opens for you to confirm it</Text></View><Ionicons name="chevron-forward" size={17} color={colors.muted} /></Pressable>}
          <Pressable style={styles.cancel} onPress={close}><Text style={styles.cancelText}>Maybe later</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#14262266' },
  sheet: { backgroundColor: colors.canvas, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingBottom: 34 },
  handle: { alignSelf: 'center', width: 38, height: 4, borderRadius: 4, backgroundColor: '#C9D0C8', marginBottom: 24 },
  eyebrow: { color: colors.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  title: { color: colors.ink, fontSize: 25, fontWeight: '700', marginTop: 8, marginBottom: 18 },
  input: { backgroundColor: colors.surface, minHeight: 58, borderRadius: 16, paddingHorizontal: 17, fontSize: 16, color: colors.ink, borderWidth: 1, borderColor: colors.line },
  timeButton: { marginTop: 13, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, padding: 15, flexDirection: 'row', alignItems: 'center', gap: 13 },
  timeTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' }, timeHint: { color: colors.muted, fontSize: 11, marginTop: 3 },
  save: { backgroundColor: colors.green, borderRadius: 16, minHeight: 54, marginTop: 22, justifyContent: 'center', alignItems: 'center' }, saveText: { color: '#fff', fontSize: 15, fontWeight: '700' }, clockButton: { marginTop: 11, minHeight: 58, borderRadius: 15, backgroundColor: colors.orangeSoft, borderWidth: 1, borderColor: '#F3DEC8', padding: 12, flexDirection: 'row', alignItems: 'center', gap: 11 }, clockIcon: { fontSize: 22, color: '#A85B25' }, clockTitle: { fontSize: 12, fontWeight: '700', color: colors.ink }, clockHint: { marginTop: 3, fontSize: 10, color: colors.muted }, cancel: { alignItems: 'center', padding: 14 }, cancelText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
});

