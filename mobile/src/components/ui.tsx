import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export function PageHeader({ kicker, title, subtitle }: { kicker: string; title: string; subtitle?: string }) {
  return <View style={styles.header}><Text style={styles.kicker}>{kicker.toUpperCase()}</Text><Text style={styles.title}>{title}</Text>{subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}</View>;
}

export function SectionTitle({ title, action, onAction, subtitle }: { title: string; action?: string; onAction?: () => void; subtitle?: string }) {
  return <View style={styles.section}><View><Text style={styles.sectionText}>{title}</Text>{subtitle && <Text style={styles.sectionSub}>{subtitle}</Text>}</View>{action && <Pressable onPress={onAction}><Text style={styles.action}>{action}</Text></Pressable>}</View>;
}

export function Card({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function EmptyState({ icon, title, body }: { icon: keyof typeof Ionicons.glyphMap; title: string; body: string }) {
  return <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name={icon} size={21} color={colors.green} /></View><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyBody}>{body}</Text></View>;
}

const styles = StyleSheet.create({
  header: { paddingTop: 7, paddingBottom: 17 }, kicker: { color: colors.orange, fontSize: 10, fontWeight: '800', letterSpacing: 1.35 }, title: { color: colors.ink, fontSize: 30, lineHeight: 36, letterSpacing: -0.7, fontWeight: '700', marginTop: 5 }, subtitle: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 4 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 23, marginBottom: 10 }, sectionText: { fontSize: 15, fontWeight: '700', color: colors.ink }, sectionSub: { color: colors.muted, fontSize: 11, marginTop: 4 }, action: { fontSize: 12, fontWeight: '700', color: colors.orange },
  card: { borderRadius: 18, backgroundColor: colors.surface, padding: 16, borderWidth: 1, borderColor: colors.line },
  empty: { paddingVertical: 16, alignItems: 'center' }, emptyIcon: { backgroundColor: colors.greenSoft, width: 42, height: 42, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }, emptyTitle: { fontSize: 14, fontWeight: '700', color: colors.ink }, emptyBody: { color: colors.muted, fontSize: 12, marginTop: 4, textAlign: 'center', lineHeight: 18 },
});

