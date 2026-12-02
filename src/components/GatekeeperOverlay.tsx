import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AccessMode,
  ActiveMiniSession,
  GatekeeperOverlayState,
  GuardedApp,
  Hobby,
} from '../types';
import { COLORS } from '../theme';
import { calculateStreak, getTodayKey } from '../utils/dateUtils';
import { ContributionHeatmap } from './ContributionHeatmap';
import { HobbyIcon } from './HobbyIcon';

interface GatekeeperOverlayProps {
  overlay: GatekeeperOverlayState;
  app: GuardedApp | undefined;
  accessMode: AccessMode;
  maxAvailableMins: number;
  conversionRatio: number;
  hobbies: Hobby[];
  activeMiniSession: ActiveMiniSession | null;
  onCancelToNirvana: () => void;
  onStartMiniSession: (appId: string, durationMins: number) => void;
  onRedirectToTimer: (hobbyId: string) => void;
  onRedirectToQuickLog: (hobbyId: string) => void;
  onFastForwardMiniSession: () => void;
  onReCheckIn: (appId: string) => void;
}

const MINI_PRESETS = [2, 5, 10, 15];

function formatMMSS(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const GatekeeperOverlay: React.FC<GatekeeperOverlayProps> = ({
  overlay,
  app,
  accessMode,
  maxAvailableMins,
  conversionRatio,
  hobbies,
  activeMiniSession,
  onCancelToNirvana,
  onStartMiniSession,
  onRedirectToTimer,
  onRedirectToQuickLog,
  onFastForwardMiniSession,
  onReCheckIn,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<number>(5);
  const [customMins, setCustomMins] = useState<string>('');
  const pulseAnim = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (overlay?.stage !== 'breathing') return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.9,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [overlay?.stage, pulseAnim]);

  if (!overlay || !app) return null;

  const todayKey = getTodayKey();
  const sortedHobbies = [...hobbies].sort((a, b) => {
    const aEmpty = (a.activity[todayKey] ?? 0) === 0 ? 0 : 1;
    const bEmpty = (b.activity[todayKey] ?? 0) === 0 ? 0 : 1;
    return aEmpty - bEmpty;
  });

  const renderContent = () => {
    // Stage 1: Breathing Pause
    if (overlay.stage === 'breathing') {
      return (
        <View style={styles.centerContainer}>
          <View style={styles.topBar}>
            <Pressable onPress={onCancelToNirvana} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={16} color={COLORS.textMuted} />
              <Text style={styles.backText}>Step back</Text>
            </Pressable>
            <View style={styles.pillAmber}>
              <Text style={styles.pillAmberText}>Opening {app.name}</Text>
            </View>
          </View>

          <View style={styles.breathCenter}>
            <Animated.View
              style={[
                styles.breathOuterCircle,
                { transform: [{ scale: pulseAnim }] },
              ]}
            >
              <View style={styles.breathInnerCircle}>
                <Ionicons name="leaf-outline" size={22} color={COLORS.emeraldLight} />
                <Text style={styles.breathSeconds}>{overlay.secondsLeft}s</Text>
              </View>
            </Animated.View>

            <Text style={styles.breathTitle}>Take a breath before you scroll</Text>
            <Text style={styles.breathSubtitle}>
              Notice the impulse without judgment. Is this how you want to spend your next few
              minutes?
            </Text>
          </View>

          <Pressable onPress={onCancelToNirvana} style={styles.returnEmeraldBtn}>
            <Text style={styles.returnEmeraldText}>Return to Nirvana Instead</Text>
          </Pressable>
        </View>
      );
    }

    // Stage 2: Decision (Available Time > 0m)
    if (overlay.stage === 'decision' && maxAvailableMins > 0) {
      const parsedCustom = Number(customMins);
      const effectiveDuration =
        customMins.trim() !== '' && !Number.isNaN(parsedCustom) && parsedCustom > 0
          ? Math.min(maxAvailableMins, Math.floor(parsedCustom))
          : Math.min(maxAvailableMins, selectedPreset);

      const topEmptyHobby =
        sortedHobbies.find((h) => (h.activity[todayKey] ?? 0) === 0) ?? sortedHobbies[0];

      return (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.topBar}>
            <Pressable onPress={onCancelToNirvana} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={16} color={COLORS.textMuted} />
              <Text style={styles.backText}>Back</Text>
            </Pressable>
            <View style={styles.pillAmber}>
              <Text style={styles.pillAmberText}>{maxAvailableMins}m available</Text>
            </View>
          </View>

          <View style={{ gap: 4 }}>
            <Text style={styles.heading}>Choose your intention for {app.name}</Text>
            <Text style={styles.subText}>
              {accessMode === 'earned_access'
                ? `Drawing from your Acquired Time Bank (${maxAvailableMins}m earned).`
                : `Daily Cap remaining for ${app.name}: ${maxAvailableMins}m.`}
            </Text>
          </View>

          {topEmptyHobby && (
            <View style={styles.redirectCard}>
              <View style={styles.topBar}>
                <Text style={styles.redirectEyebrow}>RECOMMENDED REDIRECT</Text>
                {(topEmptyHobby.activity[todayKey] ?? 0) === 0 && (
                  <View style={styles.pillAmber}>
                    <Text style={styles.pillAmberText}>Today&apos;s square is empty</Text>
                  </View>
                )}
              </View>

              <View style={styles.redirectRow}>
                <View style={styles.redirectIconBox}>
                  <HobbyIcon icon={topEmptyHobby.icon} size={20} color={COLORS.emeraldLight} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.redirectTitle}>Switch to {topEmptyHobby.name}</Text>
                  <Text style={styles.subText}>
                    {calculateStreak(topEmptyHobby.activity)}d streak • Keep momentum alive
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => onRedirectToTimer(topEmptyHobby.id)}
                style={styles.primaryEmeraldBtn}
              >
                <Ionicons name="play" size={14} color="#020617" />
                <Text style={styles.primaryDarkText}>
                  Start {topEmptyHobby.name} Session Instead
                </Text>
              </Pressable>
            </View>
          )}

          <View style={styles.card}>
            <View style={styles.topBar}>
              <Text style={styles.cardTitle}>Or pick a Mini-Session</Text>
              <Text style={styles.subText}>Max {maxAvailableMins}m</Text>
            </View>

            <View style={styles.presetRow}>
              {MINI_PRESETS.map((preset) => {
                const disabled = preset > maxAvailableMins;
                const isSelected = customMins === '' && effectiveDuration === preset;
                return (
                  <Pressable
                    key={preset}
                    disabled={disabled}
                    onPress={() => {
                      setCustomMins('');
                      setSelectedPreset(preset);
                    }}
                    style={[
                      styles.presetBtn,
                      disabled && styles.presetDisabled,
                      isSelected && styles.presetSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetText,
                        disabled && { color: COLORS.textDim },
                        isSelected && { color: '#FCD34D' },
                      ]}
                    >
                      {preset}m
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              keyboardType="numeric"
              placeholder={`Custom (1–${maxAvailableMins}m)`}
              placeholderTextColor={COLORS.textDim}
              value={customMins}
              onChangeText={setCustomMins}
              style={styles.input}
            />

            <Pressable
              disabled={effectiveDuration <= 0}
              onPress={() => onStartMiniSession(app.id, effectiveDuration)}
              style={[styles.primaryAmberBtn, effectiveDuration <= 0 && { opacity: 0.4 }]}
            >
              <Text style={styles.primaryDarkText}>
                Enter {app.name} for {effectiveDuration}m
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      );
    }

    // Stage 3: Strict Lockout (0m — Zero Bypass)
    if (overlay.stage === 'lockout' || (overlay.stage === 'decision' && maxAvailableMins <= 0)) {
      return (
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.topBar}>
            <Pressable onPress={onCancelToNirvana} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={16} color={COLORS.textMuted} />
              <Text style={styles.backText}>Nirvana</Text>
            </Pressable>
            <View style={styles.pillAmber}>
              <Ionicons name="lock-closed" size={11} color="#FCD34D" />
              <Text style={styles.pillAmberText}>0m Available</Text>
            </View>
          </View>

          <View style={styles.lockoutBanner}>
            <Text style={styles.heading}>{app.name} is resting for now</Text>
            <Text style={styles.subText}>
              {accessMode === 'earned_access'
                ? `Your Acquired Time Bank is at 0m. Practice a hobby (${conversionRatio}m = 1m access) to unlock time.`
                : `You've used your full daily allowance for ${app.name}. Channel this moment into your craft instead.`}
            </Text>
          </View>

          <View style={styles.topBar}>
            <Text style={styles.cardTitle}>Redirect to a Hobby</Text>
            <Text style={styles.amberNote}>Empty today squares highlighted</Text>
          </View>

          {sortedHobbies.map((hobby) => {
            const todayMins = hobby.activity[todayKey] ?? 0;
            const isEmpty = todayMins === 0;
            const streak = calculateStreak(hobby.activity);

            return (
              <View
                key={hobby.id}
                style={[styles.card, isEmpty && { borderColor: COLORS.amberBorder }]}
              >
                <View style={styles.topBar}>
                  <View style={styles.redirectRow}>
                    <View style={styles.hobbyIconSmall}>
                      <HobbyIcon icon={hobby.icon} size={16} color={COLORS.emeraldLight} />
                    </View>
                    <View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.cardTitle}>{hobby.name}</Text>
                        {isEmpty && (
                          <View style={styles.pillAmber}>
                            <Text style={styles.pillAmberText}>Empty today</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.subText}>{streak}d streak</Text>
                    </View>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable
                      onPress={() => onRedirectToQuickLog(hobby.id)}
                      style={styles.smallLogBtn}
                    >
                      <Ionicons name="add" size={14} color={COLORS.emeraldLight} />
                      <Text style={styles.smallLogText}>Log</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => onRedirectToTimer(hobby.id)}
                      style={styles.smallFocusBtn}
                    >
                      <Ionicons name="play" size={12} color="#020617" />
                      <Text style={styles.smallFocusText}>Focus</Text>
                    </Pressable>
                  </View>
                </View>

                <ContributionHeatmap
                  activity={hobby.activity}
                  weeks={10}
                  compact
                  highlightTodayEmpty={isEmpty}
                  colorKey={hobby.color}
                />
              </View>
            );
          })}
        </ScrollView>
      );
    }

    // Stage 4: In-App Simulated Mini-Session
    if (overlay.stage === 'in_app' && activeMiniSession) {
      return (
        <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
          <View style={styles.inAppBanner}>
            <View style={styles.topBar}>
              <Text style={styles.cardTitle}>
                Nirvana Mini-Session • {app.name}
              </Text>
              <Text style={styles.countdownText}>
                {formatMMSS(activeMiniSession.remainingSeconds)}
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={onFastForwardMiniSession} style={styles.ffBtn}>
                <Ionicons name="play-forward" size={13} color="#FDE68A" />
                <Text style={styles.ffText}>Fast-Forward Expiry (Test)</Text>
              </Pressable>
              <Pressable onPress={onCancelToNirvana} style={styles.exitEarlyBtn}>
                <Text style={styles.exitEarlyText}>Exit Early</Text>
              </Pressable>
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.simHeader}>
              <View style={[styles.simAppBadge, { backgroundColor: app.accentColor }]}>
                <Text style={styles.simAppCode}>{app.shortCode}</Text>
              </View>
              <Text style={styles.cardTitle}>{app.name}</Text>
              <Text style={[styles.subText, { marginLeft: 'auto' }]}>Simulated App View</Text>
            </View>

            {[1, 2, 3].map((item) => (
              <View key={item} style={styles.simCard}>
                <View style={styles.simAvatarRow}>
                  <View style={styles.simAvatar} />
                  <View style={{ gap: 4 }}>
                    <View style={styles.simLineLong} />
                    <View style={styles.simLineShort} />
                  </View>
                </View>
                <View style={styles.simMedia}>
                  <Text style={styles.subText}>
                    Simulated {app.category} Card #{item}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>
      );
    }

    // Stage 5: Mini-Session Expired
    if (overlay.stage === 'expired') {
      return (
        <View style={styles.centerContainer}>
          <View style={[styles.topBar, { justifyContent: 'flex-end' }]}>
            <View style={styles.pillEmerald}>
              <Text style={styles.pillEmeraldText}>Pulled back to Nirvana</Text>
            </View>
          </View>

          <View style={styles.breathCenter}>
            <View style={styles.expiredIconBox}>
              <Ionicons name="time-outline" size={34} color={COLORS.amberLight} />
            </View>
            <Text style={styles.breathTitle}>Mini-session complete</Text>
            <Text style={styles.breathSubtitle}>
              You spent {overlay.minutesSpent}m in {app.name}. You have {maxAvailableMins}m
              remaining.
            </Text>
          </View>

          <View style={{ width: '100%', gap: 10 }}>
            <Pressable onPress={onCancelToNirvana} style={styles.primaryEmeraldBtn}>
              <Ionicons name="sparkles" size={16} color="#020617" />
              <Text style={styles.primaryDarkText}>Return to Nirvana</Text>
            </Pressable>
            {maxAvailableMins > 0 && (
              <Pressable
                onPress={() => onReCheckIn(app.id)}
                style={styles.secondaryFullBtn}
              >
                <Text style={styles.secondaryFullText}>
                  New Intentional Check-In ({maxAvailableMins}m left)
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      );
    }

    return null;
  };

  return (
    <Modal visible={Boolean(overlay)} animationType="fade" transparent={false}>
      <SafeAreaView style={styles.modalSafe}>{renderContent()}</SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalSafe: { flex: 1, backgroundColor: COLORS.bgDeep },
  centerContainer: {
    flex: 1,
    padding: 22,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scrollContent: { padding: 18, gap: 14, paddingBottom: 32 },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  backText: { fontSize: 13, color: COLORS.textMuted, fontWeight: '600' },
  pillAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillAmberText: { fontSize: 11, fontWeight: '700', color: '#FCD34D' },
  pillEmerald: {
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pillEmeraldText: { fontSize: 11, fontWeight: '700', color: '#6EE7B7' },
  breathCenter: { alignItems: 'center', gap: 16, paddingHorizontal: 12 },
  breathOuterCircle: {
    width: 168,
    height: 168,
    borderRadius: 84,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 2,
    borderColor: 'rgba(52, 211, 153, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathInnerCircle: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: '#0F172A',
    borderWidth: 3,
    borderColor: COLORS.emeraldLight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  breathSeconds: { fontSize: 30, fontWeight: '700', color: COLORS.text },
  breathTitle: { fontSize: 20, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  breathSubtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 280,
  },
  returnEmeraldBtn: {
    width: '100%',
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
  },
  returnEmeraldText: { fontSize: 13, fontWeight: '700', color: '#6EE7B7' },
  heading: { fontSize: 18, fontWeight: '700', color: COLORS.text },
  subText: { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  redirectCard: {
    borderRadius: 18,
    backgroundColor: '#132A2E',
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    padding: 15,
    gap: 12,
  },
  redirectEyebrow: { fontSize: 11, fontWeight: '700', color: COLORS.emeraldLight },
  redirectRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  redirectIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  redirectTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  primaryEmeraldBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: COLORS.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryAmberBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: COLORS.amber,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDarkText: { fontSize: 13, fontWeight: '700', color: '#020617' },
  card: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 14,
    gap: 12,
  },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  presetRow: { flexDirection: 'row', gap: 8 },
  presetBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  presetDisabled: { opacity: 0.4 },
  presetSelected: { backgroundColor: COLORS.amberBg, borderColor: COLORS.amberLight },
  presetText: { fontSize: 13, fontWeight: '700', color: '#CBD5E1' },
  input: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    color: COLORS.text,
    fontSize: 13,
  },
  lockoutBanner: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    padding: 15,
    gap: 6,
  },
  amberNote: { fontSize: 11, color: '#FCD34D', fontWeight: '600' },
  hobbyIconSmall: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: COLORS.emeraldBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
  },
  smallLogText: { fontSize: 11, fontWeight: '600', color: COLORS.text },
  smallFocusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.emerald,
  },
  smallFocusText: { fontSize: 11, fontWeight: '700', color: '#020617' },
  inAppBanner: {
    backgroundColor: '#1E293B',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.amberBorder,
    padding: 14,
    gap: 10,
  },
  countdownText: { fontSize: 16, fontWeight: '800', color: '#FCD34D' },
  ffBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
  },
  ffText: { fontSize: 11, fontWeight: '700', color: '#FDE68A' },
  exitEarlyBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    backgroundColor: '#334155',
    justifyContent: 'center',
  },
  exitEarlyText: { fontSize: 11, fontWeight: '600', color: COLORS.text },
  simHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1E293B',
  },
  simAppBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simAppCode: { fontSize: 11, fontWeight: '800', color: '#FFF' },
  simCard: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 14,
    gap: 10,
  },
  simAvatarRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  simAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#334155' },
  simLineLong: { width: 100, height: 10, borderRadius: 4, backgroundColor: '#334155' },
  simLineShort: { width: 60, height: 8, borderRadius: 4, backgroundColor: '#1E293B' },
  simMedia: {
    height: 110,
    borderRadius: 12,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expiredIconBox: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryFullBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  secondaryFullText: { fontSize: 13, fontWeight: '600', color: COLORS.text },
});
