import { Ionicons } from '@expo/vector-icons';
import type { Session } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, PageHeader } from '../components/ui';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { daylightApiUrl, supabase } from '../lib/supabase';
import { colors } from '../theme';

type ChatMessage = { role: 'user' | 'assistant'; content: string };
const CONSENT_KEY = 'daylight-ai-consent-v2';
const PROMPTS = [
  'Help me make a calm, realistic plan for today.',
  'Teach me one MBA concept in simple terms, then quiz me.',
  'Help me reflect on today. Ask one question at a time.',
];

export default function AssistantScreen() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [consent, setConsent] = useState(false);
  const [acceptedConsent, setAcceptedConsent] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [forgotPassword, setForgotPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollRef = useRef<ScrollViewInstance | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([supabase.auth.getSession(), AsyncStorage.getItem(CONSENT_KEY)]).then(([auth, storedConsent]) => {
      if (!alive) return;
      setSession(auth.data.session);
      setConsent(storedConsent === 'yes');
      setCheckingSession(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  async function signIn() {
    const cleanEmail = email.trim();
    if (!cleanEmail || password.length < 6) { setStatus('Enter your email and a password with at least 6 characters.'); return; }
    setBusy(true); setStatus('');
    const result = isSignUp
      ? await supabase.auth.signUp({ email: cleanEmail, password })
      : await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    setBusy(false);
    if (result.error) { setStatus(result.error.message); return; }
    if (isSignUp && !result.data.session) setStatus('Check your email to confirm your account, then sign in here.');
    else setStatus('');
  }

  async function sendPasswordReset() {
    const cleanEmail = email.trim();
    if (!cleanEmail) { setStatus('Enter your email address first.'); return; }
    setBusy(true); setStatus('');
    try {
      const redirectTo = Linking.createURL('reset-password');
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
      if (error) throw error;
      setForgotPassword(false);
      setStatus('If an account uses that address, password reset instructions are on their way. Check your inbox and spam folder.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not send the reset email. Please try again.');
    } finally { setBusy(false); }
  }

  async function enableAi() {
    await AsyncStorage.setItem(CONSENT_KEY, 'yes');
    setConsent(true); setAcceptedConsent(false); setStatus('');
  }

  async function disableAi() {
    await AsyncStorage.removeItem(CONSENT_KEY);
    setConsent(false); setAcceptedConsent(false); setMessages([]); setStatus('AI chat disabled on this phone.');
  }

  async function sendMessage(text = input) {
    const clean = text.trim();
    if (!clean || busy || !session || !consent) return;
    const history = [...messages, { role: 'user' as const, content: clean }].slice(-8);
    setMessages(history); setInput(''); setBusy(true); setStatus('Daylight is thinking…');
    try {
      const response = await fetch(`${daylightApiUrl}/api/assistant`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ consent: true, messages: history }),
      });
      const result = await response.json() as { reply?: string; error?: string };
      if (!response.ok) throw new Error(result.error || 'Daylight could not reply. Please try again.');
      if (!result.reply?.trim()) throw new Error('Daylight did not receive a reply. Please try again.');
      setMessages((current) => [...current, { role: 'assistant', content: result.reply!.trim() }]);
      setStatus('');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Connection problem. Please try again.');
    } finally { setBusy(false); }
  }

  useEffect(() => { scrollRef.current?.scrollToEnd({ animated: true }); }, [messages, status]);

  if (checkingSession) return <SafeAreaView style={styles.safe}><View style={styles.center}><ActivityIndicator color={colors.green} /></View></SafeAreaView>;

  return <SafeAreaView style={styles.safe} edges={['top']}>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={8}>
      <View style={styles.header}><PageHeader kicker="Your thinking partner" title="Ask Daylight." subtitle="Plan, study, reflect, or shape an idea." />{session ? <Pressable accessibilityLabel="Sign out" onPress={() => { void supabase.auth.signOut(); setMessages([]); }} style={styles.signOut}><Ionicons name="log-out-outline" size={19} color={colors.green} /></Pressable> : null}</View>

      {!session ? <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Card style={styles.authCard}>
          <View style={styles.avatar}><Ionicons name="sunny" size={22} color="#A85B25" /></View>
          <Text style={styles.cardTitle}>{forgotPassword ? 'Reset your password' : isSignUp ? 'Create your Daylight account' : 'Sign in to continue'}</Text>
          <Text style={styles.copy}>{forgotPassword ? 'We’ll email you a secure link to choose a new password.' : isSignUp ? 'Daylight is invite-only. New accounts can only be created with an email address approved by the owner.' : 'Sign in to sync your Daylight data to your Supabase account. AI chat is separate and only sends messages when you enable it.'}</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="Email address" placeholderTextColor="#929E97" keyboardType="email-address" autoCapitalize="none" autoComplete="email" style={styles.field} />
          {!forgotPassword && <View style={styles.passwordWrap}><TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#929E97" secureTextEntry={!showPassword} autoComplete={isSignUp ? 'new-password' : 'password'} style={[styles.field, styles.passwordField]} /><Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword(!showPassword)} hitSlop={10} style={styles.passwordToggle}><Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} /></Pressable></View>}
          <Pressable disabled={busy} onPress={() => void (forgotPassword ? sendPasswordReset() : signIn())} style={styles.primary}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{forgotPassword ? 'Send reset link' : isSignUp ? 'Create account' : 'Sign in'}</Text>}</Pressable>
          {!isSignUp && !forgotPassword && <Pressable onPress={() => { setForgotPassword(true); setStatus(''); }}><Text style={styles.forgot}>Forgot password?</Text></Pressable>}
          <Pressable onPress={() => { setIsSignUp(!isSignUp); setForgotPassword(false); setStatus(''); }}><Text style={styles.switch}>{isSignUp ? 'Already have an account? Sign in' : forgotPassword ? 'Back to sign in' : 'New to Daylight? Create an account'}</Text></Pressable>
          {status ? <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text> : null}
        </Card>
      </ScrollView> : !consent ? <ScrollView contentContainerStyle={styles.page}>
        <Card style={styles.privacyCard}>
          <View style={styles.avatar}><Ionicons name="lock-closed-outline" size={21} color={colors.green} /></View>
          <Text style={styles.cardTitle}>Private by design</Text>
          <Text style={styles.copy}>Only messages you send are processed by Groq GPT-OSS 20B. Your tasks, reminders, and dashboard data are not included. Chat history stays in memory for this visit. Groq offers a free usage tier with limits and may retain requests briefly for abuse and reliability monitoring. Avoid passwords, account details, and highly sensitive information.</Text>
          <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: acceptedConsent }} onPress={() => setAcceptedConsent(!acceptedConsent)} style={styles.consentRow}><Ionicons name={acceptedConsent ? 'checkbox' : 'square-outline'} size={22} color={acceptedConsent ? colors.green : colors.muted} /><Text style={styles.consentText}>I understand and want to enable AI replies on this device.</Text></Pressable>
          <Pressable disabled={!acceptedConsent} onPress={() => void enableAi()} style={[styles.primary, !acceptedConsent && styles.disabled]}><Text style={styles.primaryText}>Enable AI chat</Text></Pressable>
        </Card>
      </ScrollView> : <View style={styles.chatShell}>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.messages} keyboardShouldPersistTaps="handled">
          {!messages.length ? <View style={styles.welcome}><View style={styles.avatar}><Ionicons name="sparkles" size={22} color="#A85B25" /></View><Text style={styles.cardTitle}>What would help right now?</Text><Text style={styles.copy}>Pick a starting point, or ask in your own words.</Text>{PROMPTS.map((prompt) => <Pressable key={prompt} onPress={() => void sendMessage(prompt)} style={styles.prompt}><Text style={styles.promptText}>{prompt}</Text><Ionicons name="arrow-up-outline" size={16} color={colors.green} /></Pressable>)}</View> : messages.map((message, index) => <View key={`${index}-${message.role}`} style={[styles.bubble, message.role === 'user' ? styles.userBubble : styles.assistantBubble]}><Text style={[styles.bubbleText, message.role === 'user' && styles.userText]}>{message.content}</Text></View>)}
          {busy ? <View style={[styles.bubble, styles.assistantBubble, styles.thinking]}><ActivityIndicator size="small" color={colors.green} /><Text style={styles.copy}>Thinking…</Text></View> : null}
        </ScrollView>
        {status && !busy ? <Text accessibilityLiveRegion="polite" style={styles.chatStatus}>{status}</Text> : null}
        <View style={styles.composer}><TextInput value={input} onChangeText={setInput} placeholder="Message Daylight…" placeholderTextColor="#929E97" multiline maxLength={1200} style={styles.input} /><Pressable accessibilityLabel="Send message" disabled={!input.trim() || busy} onPress={() => void sendMessage()} style={[styles.send, (!input.trim() || busy) && styles.disabled]}><Ionicons name="arrow-up" size={20} color="#fff" /></Pressable></View>
        <Text style={styles.footnote}>AI replies may be imperfect. Check important information before acting.</Text>
        <Pressable onPress={() => void disableAi()} style={styles.disable}><Text style={styles.disableText}>Disable AI chat</Text></Pressable>
      </View>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas }, fill: { flex: 1 }, center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between' }, signOut: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', marginTop: 8 }, page: { paddingHorizontal: 20, paddingBottom: 24, flexGrow: 1, justifyContent: 'center' },
  authCard: { padding: 20 }, privacyCard: { padding: 21 }, avatar: { width: 45, height: 45, borderRadius: 16, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }, cardTitle: { color: colors.ink, fontSize: 19, fontWeight: '700', letterSpacing: -0.3 }, copy: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7 }, field: { borderWidth: 1, borderColor: colors.line, backgroundColor: '#FBFCF9', borderRadius: 13, paddingHorizontal: 13, paddingVertical: 12, marginTop: 12, color: colors.ink, fontSize: 13 }, passwordWrap: { position: 'relative', justifyContent: 'center' }, passwordField: { paddingRight: 48 }, passwordToggle: { position: 'absolute', right: 15, top: 24, alignItems: 'center', justifyContent: 'center' }, primary: { minHeight: 46, borderRadius: 13, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center', marginTop: 14, paddingHorizontal: 14 }, primaryText: { color: '#fff', fontWeight: '700', fontSize: 13 }, disabled: { opacity: 0.42 }, forgot: { color: colors.orange, textAlign: 'right', fontWeight: '700', fontSize: 12, marginTop: 13 }, switch: { color: colors.green, textAlign: 'center', fontWeight: '700', fontSize: 12, marginTop: 15 }, status: { color: colors.danger, fontSize: 12, lineHeight: 17, marginTop: 12 },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 19 }, consentText: { flex: 1, color: colors.ink, fontSize: 12, lineHeight: 17 }, chatShell: { flex: 1 }, messages: { paddingHorizontal: 20, paddingBottom: 14, flexGrow: 1 }, welcome: { flex: 1, justifyContent: 'center', paddingVertical: 20 }, prompt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, borderWidth: 1, borderColor: colors.line, borderRadius: 15, backgroundColor: colors.surface, paddingHorizontal: 14, paddingVertical: 13, marginTop: 9 }, promptText: { flex: 1, color: colors.ink, fontSize: 12, lineHeight: 17 }, bubble: { maxWidth: '88%', paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18, marginTop: 10 }, userBubble: { alignSelf: 'flex-end', backgroundColor: colors.green }, assistantBubble: { alignSelf: 'flex-start', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line }, bubbleText: { color: colors.ink, fontSize: 13, lineHeight: 19 }, userText: { color: '#fff' }, thinking: { flexDirection: 'row', alignItems: 'center', gap: 9 }, chatStatus: { color: colors.danger, paddingHorizontal: 20, fontSize: 11, marginBottom: 7 }, composer: { minHeight: 52, marginHorizontal: 14, borderRadius: 19, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, paddingLeft: 14, paddingRight: 6, paddingVertical: 5, flexDirection: 'row', alignItems: 'center', gap: 8 }, input: { flex: 1, maxHeight: 110, color: colors.ink, fontSize: 13, paddingTop: 9, paddingBottom: 8 }, send: { width: 39, height: 39, borderRadius: 14, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' }, footnote: { color: colors.muted, fontSize: 9, textAlign: 'center', marginTop: 7, marginBottom: 2 }, disable: { alignSelf: 'center', paddingVertical: 7 }, disableText: { color: colors.muted, fontSize: 10 },
});

