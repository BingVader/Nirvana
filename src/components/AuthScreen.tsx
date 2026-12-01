import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme';
import { AuthUser, api, getServerUrl, setServerUrl } from '../services/api';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: AuthUser) => void;
  onContinueOffline: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthenticated,
  onContinueOffline,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState('');

  useEffect(() => {
    getServerUrl().then(setServerUrlInput);
  }, []);

  const handleSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      if (serverUrlInput.trim()) {
        await setServerUrl(serverUrlInput);
      }
      const res =
        mode === 'login'
          ? await api.login(email, password)
          : await api.signup(name, email, password);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach Nirvana server. Check Server URL below.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      if (serverUrlInput.trim()) {
        await setServerUrl(serverUrlInput);
      }
      const res = await api.login('demo@nirvana.app', 'nirvana123');
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Check Server URL below or use Offline Mode)`
          : 'Could not connect to server.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.root}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brandWrap}>
          <View style={styles.logoCircle}>
            <Ionicons name="leaf" size={28} color={COLORS.emeraldLight} />
          </View>
          <Text style={styles.eyebrow}>NIRVANA</Text>
          <Text style={styles.title}>Create before you consume</Text>
          <Text style={styles.subtitle}>
            Sign in to sync your hobbies, daily markings, streaks, and Gatekeeper limits.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.segmentWrap}>
            <Pressable
              onPress={() => {
                setMode('login');
                setError(null);
              }}
              style={[styles.segmentBtn, mode === 'login' && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, mode === 'login' && { color: '#020617' }]}>
                Sign In
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode('signup');
                setError(null);
              }}
              style={[styles.segmentBtn, mode === 'signup' && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, mode === 'signup' && { color: '#020617' }]}>
                Create Account
              </Text>
            </Pressable>
          </View>

          {mode === 'signup' && (
            <View style={styles.field}>
              <Text style={styles.label}>Your Name</Text>
              <TextInput
                placeholder="e.g., Alex"
                placeholderTextColor={COLORS.textDim}
                value={name}
                onChangeText={setName}
                style={styles.input}
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="you@example.com"
              placeholderTextColor={COLORS.textDim}
              value={email}
              onChangeText={setEmail}
              style={styles.input}
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              secureTextEntry
              placeholder="Min 6 characters"
              placeholderTextColor={COLORS.textDim}
              value={password}
              onChangeText={setPassword}
              style={styles.input}
            />
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            style={[styles.primaryBtn, loading && { opacity: 0.6 }]}
          >
            {loading ? (
              <ActivityIndicator color="#020617" />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === 'login' ? 'Enter Nirvana' : 'Create & Seed Studio'}
              </Text>
            )}
          </Pressable>

          <Pressable
            onPress={handleDemoLogin}
            disabled={loading}
            style={styles.demoBtn}
          >
            <Ionicons name="sparkles-outline" size={15} color={COLORS.amberLight} />
            <Text style={styles.demoBtnText}>Quick Sign In (demo@nirvana.app)</Text>
          </Pressable>
        </View>

        {/* Server URL & Offline Fallback */}
        <View style={styles.footerCard}>
          <Pressable
            onPress={() => setShowServerConfig((v) => !v)}
            style={styles.serverToggle}
          >
            <View style={styles.rowGap6}>
              <Ionicons name="server-outline" size={14} color={COLORS.textMuted} />
              <Text style={styles.serverLabel}>Backend Server URL</Text>
            </View>
            <Ionicons
              name={showServerConfig ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={COLORS.textMuted}
            />
          </Pressable>

          {showServerConfig && (
            <View style={{ gap: 8, marginTop: 8 }}>
              <TextInput
                autoCapitalize="none"
                placeholder="http://192.168.1.x:4000"
                placeholderTextColor={COLORS.textDim}
                value={serverUrlInput}
                onChangeText={setServerUrlInput}
                style={styles.input}
              />
              <Text style={styles.hintText}>
                On a phone over `--tunnel`, set this to your PC&apos;s Wi-Fi IP (e.g.
                http://192.168.x.x:4000) or an ngrok backend URL.
              </Text>
            </View>
          )}

          <Pressable onPress={onContinueOffline} style={styles.offlineBtn}>
            <Text style={styles.offlineText}>Continue in Local Offline Mode</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 18,
  },
  brandWrap: { alignItems: 'center', gap: 6 },
  logoCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 2,
    color: COLORS.emeraldLight,
  },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  subtitle: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 290,
  },
  card: {
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 16,
    gap: 12,
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segmentActive: { backgroundColor: COLORS.emerald },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  field: { gap: 5 },
  label: { fontSize: 12, fontWeight: '600', color: '#CBD5E1' },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    color: COLORS.text,
    fontSize: 13,
  },
  errorBox: {
    borderRadius: 10,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    padding: 10,
  },
  errorText: { fontSize: 12, color: '#FDE68A' },
  primaryBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 14, fontWeight: '700', color: '#020617' },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
  },
  demoBtnText: { fontSize: 12, fontWeight: '700', color: '#FDE68A' },
  footerCard: {
    borderRadius: 16,
    backgroundColor: 'rgba(30, 41, 59, 0.55)',
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 12,
    gap: 10,
  },
  serverToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  serverLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
  hintText: { fontSize: 11, color: COLORS.textDim, lineHeight: 16 },
  offlineBtn: { alignItems: 'center', paddingVertical: 4 },
  offlineText: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted },
});
