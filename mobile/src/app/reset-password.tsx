import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '../lib/supabase';
import { colors } from '../theme';

type LinkStatus = 'checking' | 'ready' | 'invalid';

export default function ResetPasswordScreen() {
  const url = Linking.useLinkingURL();
  const [linkStatus, setLinkStatus] = useState<LinkStatus>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    if (!url) return;
    let alive = true;
    void (async () => {
      try {
        const parsed = new URL(url);
        const params = new URLSearchParams(parsed.hash.replace(/^#/, ''));
        const type = params.get('type') ?? parsed.searchParams.get('type');
        const accessToken = params.get('access_token') ?? parsed.searchParams.get('access_token');
        const refreshToken = params.get('refresh_token') ?? parsed.searchParams.get('refresh_token');
        const linkError = params.get('error_description') ?? parsed.searchParams.get('error_description');
        if (linkError) throw new Error(linkError.replaceAll('+', ' '));
        if (type !== 'recovery' || !accessToken || !refreshToken) throw new Error('This reset link is invalid or has expired. Request a fresh one from Sign in.');
        const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
        if (error) throw error;
        if (alive) setLinkStatus('ready');
      } catch (error) {
        if (alive) {
          setStatus(error instanceof Error ? error.message : 'This reset link is invalid or has expired.');
          setLinkStatus('invalid');
        }
      }
    })();
    return () => { alive = false; };
  }, [url]);

  async function updatePassword() {
    if (password.length < 8) { setStatus('Choose a password with at least 8 characters.'); return; }
    if (password !== confirmPassword) { setStatus('Those passwords do not match.'); return; }
    setBusy(true); setStatus('');
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setStatus(error.message); return; }
    setStatus('Your password is updated. You can continue to Daylight.');
  }

  return <SafeAreaView style={styles.safe}>
    <View style={styles.page}>
      <View style={styles.card}>
        <View style={styles.icon}><Ionicons name="lock-closed-outline" size={23} color={colors.orange} /></View>
        <Text style={styles.title}>Choose a new password</Text>
        <Text style={styles.copy}>Use at least 8 characters, then confirm it below.</Text>
        {linkStatus === 'checking' ? <View style={styles.loading}><ActivityIndicator color={colors.orange} /><Text style={styles.copy}>Checking your secure link…</Text></View> : null}
        {linkStatus === 'ready' ? <>
          <View style={styles.inputWrap}><TextInput value={password} onChangeText={setPassword} placeholder="New password" placeholderTextColor={colors.muted} secureTextEntry={!showPassword} autoCapitalize="none" autoComplete="new-password" style={styles.input} /><Pressable accessibilityLabel={showPassword ? 'Hide password' : 'Show password'} onPress={() => setShowPassword(!showPassword)} hitSlop={10} style={styles.eye}><Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} /></Pressable></View>
          <TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm new password" placeholderTextColor={colors.muted} secureTextEntry={!showPassword} autoCapitalize="none" autoComplete="new-password" style={styles.input} />
          <Pressable disabled={busy} onPress={() => void updatePassword()} style={styles.button}>{busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Update password</Text>}</Pressable>
        </> : null}
        {status ? <Text accessibilityLiveRegion="polite" style={[styles.status, linkStatus === 'invalid' && styles.error]}>{status}</Text> : null}
        {linkStatus === 'invalid' || status.startsWith('Your password is updated') ? <Pressable onPress={() => router.replace('/assistant')} style={styles.secondary}><Text style={styles.secondaryText}>{linkStatus === 'invalid' ? 'Return to sign in' : 'Continue to Daylight'}</Text></Pressable> : null}
      </View>
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  page: { flex: 1, padding: 20, justifyContent: 'center' },
  card: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 20, padding: 21 },
  icon: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.orangeSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  title: { color: colors.ink, fontSize: 21, fontWeight: '700' },
  copy: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 7 },
  inputWrap: { justifyContent: 'center' },
  input: { minHeight: 49, borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: '#FBFCFD', paddingHorizontal: 13, paddingVertical: 11, paddingRight: 46, marginTop: 13, color: colors.ink, fontSize: 14 },
  eye: { position: 'absolute', right: 15, top: 27 },
  button: { minHeight: 48, borderRadius: 13, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 20 },
  status: { color: colors.green, fontSize: 12, lineHeight: 18, marginTop: 13 },
  error: { color: colors.danger },
  secondary: { alignSelf: 'flex-start', marginTop: 15, paddingVertical: 5 },
  secondaryText: { color: colors.orange, fontSize: 13, fontWeight: '700' },
});

