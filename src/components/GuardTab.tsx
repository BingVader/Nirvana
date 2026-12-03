import React, { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessMode, GuardedApp } from '../types';
import { COLORS } from '../theme';
import { RangeControl } from './RangeControl';
import { getInstalledDeviceApps, InstalledDeviceApp } from '../services/installedApps';
import { APP_PACKAGE_MAP } from '../services/nativeBlocker';

interface GuardTabProps {
  accessMode: AccessMode;
  onChangeAccessMode: (mode: AccessMode) => void;
  acquiredBankMins: number;
  conversionRatio: number;
  onChangeConversionRatio: (ratio: number) => void;
  breathPauseEnabled: boolean;
  onToggleBreathPause: (enabled: boolean) => void;
  breathDurationSecs: number;
  onChangeBreathDuration: (secs: number) => void;
  guardedApps: GuardedApp[];
  onToggleAppGuard: (appId: string) => void;
  onUpdateAppCap: (appId: string, newCap: number) => void;
  onAddInstalledApp: (app: InstalledDeviceApp) => Promise<void>;
  onUpdateInstagramScope: (appId: string, scope: 'whole_app' | 'reels_only') => void;
  nativeStatus?: {
    supported: boolean;
    accessibilityEnabled: boolean;
    overlayEnabled: boolean;
    reelsAccessibilityEnabled?: boolean;
  };
  onOpenAccessibility?: () => void;
  onOpenOverlay?: () => void;
  onOpenReelsAccessibility?: () => void;
  onOpenReelsFreeInstagram?: () => void;
}

const BREATH_PILLS = [3, 5, 10, 15, 30];

export const GuardTab: React.FC<GuardTabProps> = ({
  accessMode,
  onChangeAccessMode,
  acquiredBankMins,
  conversionRatio,
  onChangeConversionRatio,
  breathPauseEnabled,
  onToggleBreathPause,
  breathDurationSecs,
  onChangeBreathDuration,
  guardedApps,
  onToggleAppGuard,
  onUpdateAppCap,
  onAddInstalledApp,
  onUpdateInstagramScope,
  nativeStatus,
  onOpenAccessibility,
  onOpenOverlay,
  onOpenReelsAccessibility,
  onOpenReelsFreeInstagram,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [deviceApps, setDeviceApps] = useState<InstalledDeviceApp[]>([]);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const openPicker = async () => {
    setPickerOpen(true);
    setPickerLoading(true);
    setPickerError(null);
    try {
      setDeviceApps(await getInstalledDeviceApps());
    } catch (error) {
      setPickerError(error instanceof Error ? error.message : 'Could not read installed apps.');
    } finally {
      setPickerLoading(false);
    }
  };
  const selectedPackages = new Set(
    guardedApps.map((app) => app.packageName || APP_PACKAGE_MAP[app.id] || app.id)
  );
  const matchingApps = deviceApps.filter((app) =>
    `${app.name} ${app.packageName}`.toLowerCase().includes(search.toLowerCase()) &&
    !selectedPackages.has(app.packageName)
  );
  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.eyebrow}>GATEKEEPER</Text>
        <Text style={styles.title}>Intentional Friction &amp; Limits</Text>
      </View>

      {/* Native Android Blocker Status Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap6}>
            <Ionicons name="phone-portrait-outline" size={16} color={COLORS.emeraldLight} />
            <Text style={styles.sectionLabel}>Android System Blocker</Text>
          </View>
          <View
            style={
              nativeStatus?.supported &&
              nativeStatus.accessibilityEnabled &&
              nativeStatus.overlayEnabled
                ? styles.badgeEmerald
                : styles.badgeAmber
            }
          >
            <Text
              style={[
                styles.badgeSmallText,
                {
                  color:
                    nativeStatus?.supported &&
                    nativeStatus.accessibilityEnabled &&
                    nativeStatus.overlayEnabled
                      ? '#6EE7B7'
                      : '#FCD34D',
                },
              ]}
            >
              {nativeStatus?.supported
                ? nativeStatus.accessibilityEnabled && nativeStatus.overlayEnabled
                  ? 'Active on Device'
                  : 'Setup Needed'
                : 'Expo Go (Sim Mode)'}
            </Text>
          </View>
        </View>

        {!nativeStatus?.supported ? (
          <Text style={styles.helperText}>
            Expo Go sandboxes background app detection. Build &amp; install the standalone{' '}
            <Text style={styles.helperBold}>.apk</Text> to enable real OS-level blocking for
            Instagram, YouTube, TikTok, Reddit, X, and any installed app.
          </Text>
        ) : (
          <View style={{ gap: 8 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.metaText}>1. Usage Access (payment-app safe)</Text>
              <Pressable
                onPress={onOpenAccessibility}
                style={[
                  styles.permBtn,
                  nativeStatus.accessibilityEnabled && styles.permBtnDone,
                ]}
              >
                <Text
                  style={[
                    styles.permBtnText,
                    nativeStatus.accessibilityEnabled && { color: '#6EE7B7' },
                  ]}
                >
                  {nativeStatus.accessibilityEnabled ? 'Enabled' : 'Enable'}
                </Text>
              </Pressable>
            </View>
            <View style={styles.rowBetween}>
              <Text style={styles.metaText}>2. Display Over Other Apps</Text>
              <Pressable
                onPress={onOpenOverlay}
                style={[styles.permBtn, nativeStatus.overlayEnabled && styles.permBtnDone]}
              >
                <Text
                  style={[
                    styles.permBtnText,
                    nativeStatus.overlayEnabled && { color: '#6EE7B7' },
                  ]}
                >
                  {nativeStatus.overlayEnabled ? 'Allowed' : 'Allow'}
                </Text>
              </Pressable>
            </View>
            <View style={styles.rowBetween}>
              <Text style={styles.metaText}>3. Reels &amp; Shorts Blocker (IG/YT only)</Text>
              <Pressable
                onPress={onOpenReelsAccessibility}
                style={[
                  styles.permBtn,
                  nativeStatus.reelsAccessibilityEnabled && styles.permBtnDone,
                ]}
              >
                <Text
                  style={[
                    styles.permBtnText,
                    nativeStatus.reelsAccessibilityEnabled && { color: '#6EE7B7' },
                  ]}
                >
                  {nativeStatus.reelsAccessibilityEnabled ? 'Enabled' : 'Enable'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {/* Mode Toggle Card */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionLabel}>Access Enforcement Mode</Text>
          <Text style={styles.metaText}>Switch anytime</Text>
        </View>

        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => onChangeAccessMode('daily_cap')}
            style={[
              styles.segmentBtn,
              accessMode === 'daily_cap' && styles.segmentActiveEmerald,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                accessMode === 'daily_cap' && { color: '#6EE7B7' },
              ]}
            >
              Daily Cap Mode
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onChangeAccessMode('earned_access')}
            style={[
              styles.segmentBtn,
              accessMode === 'earned_access' && styles.segmentActiveAmber,
            ]}
          >
            <Text
              style={[
                styles.segmentText,
                accessMode === 'earned_access' && { color: '#FCD34D' },
              ]}
            >
              Earned Access
            </Text>
          </Pressable>
        </View>

        {accessMode === 'daily_cap' ? (
          <Text style={styles.helperText}>
            Each guarded app has its own daily allowance. Once a cap reaches{' '}
            <Text style={styles.helperBold}>0m</Text>, strict lockout activates with no bypass.
          </Text>
        ) : (
          <View style={styles.bankBox}>
            <View style={styles.rowBetween}>
              <View style={styles.rowGap6}>
                <Ionicons name="sparkles" size={16} color={COLORS.amberLight} />
                <Text style={styles.bankLabel}>Acquired Time Bank</Text>
              </View>
              <Text style={styles.bankValue}>{acquiredBankMins}m</Text>
            </View>

            <View style={styles.ratioRow}>
              <Text style={styles.metaText}>
                Conversion ({conversionRatio}m hobby = 1m app)
              </Text>
              <TextInput
                accessibilityLabel="Hobby minutes per app minute"
                keyboardType="number-pad"
                value={String(conversionRatio)}
                onChangeText={(value) => {
                  const parsed = Number.parseInt(value, 10);
                  if (Number.isFinite(parsed) && parsed > 0 && parsed <= 600) {
                    onChangeConversionRatio(parsed);
                  }
                }}
                style={styles.ratioInput}
              />
              <Text style={styles.metaText}>: 1</Text>
            </View>
          </View>
        )}
      </View>

      {/* Breath Pause Toggle & Duration Control */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap6}>
            <Ionicons name="leaf-outline" size={16} color={COLORS.emeraldLight} />
            <Text style={styles.sectionLabel}>Breath Pause</Text>
          </View>
          <View style={styles.rowGap6}>
            {breathPauseEnabled && (
              <View style={styles.breathBadge}>
                <Text style={styles.breathBadgeText}>{breathDurationSecs}s</Text>
              </View>
            )}
            <Switch
              value={breathPauseEnabled}
              onValueChange={onToggleBreathPause}
              trackColor={{ false: '#334155', true: COLORS.emerald }}
              thumbColor="#F8FAFC"
            />
          </View>
        </View>

        {!breathPauseEnabled ? (
          <Text style={styles.helperText}>
            Off — guarded apps go straight to your limit or lockout screen.
          </Text>
        ) : (
          <>
            <View style={styles.pillsRow}>
              {BREATH_PILLS.map((sec) => {
                const active = breathDurationSecs === sec;
                return (
                  <Pressable
                    key={sec}
                    onPress={() => onChangeBreathDuration(sec)}
                    style={[styles.pillBtn, active && styles.pillBtnActive]}
                  >
                    <Text style={[styles.pillBtnText, active && { color: '#020617' }]}>
                      {sec}s
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <RangeControl
              min={3}
              max={30}
              step={1}
              value={breathDurationSecs}
              onChange={onChangeBreathDuration}
            />

            <View style={styles.rowBetween}>
              <Text style={styles.dimText}>3s (Quick)</Text>
              <Text style={styles.dimText}>30s (Deep Pause)</Text>
            </View>
          </>
        )}
      </View>

      {/* Guarded Apps List */}
      <View style={styles.rowBetween}>
        <Text style={styles.listTitle}>Guarded Apps</Text>
        <Text style={styles.metaText}>Tap Simulate to test intercept</Text>
      </View>

      <Pressable onPress={openPicker} style={styles.addDeviceAppButton}>
        <Ionicons name="phone-portrait-outline" size={16} color={COLORS.emeraldLight} />
        <Text style={styles.addDeviceAppText}>Choose apps from this device</Text>
        <Ionicons name="add-circle-outline" size={18} color={COLORS.emeraldLight} />
      </Pressable>

      <Modal visible={pickerOpen} animationType="slide" transparent onRequestClose={() => setPickerOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.pickerCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionLabel}>Installed apps</Text>
              <Pressable onPress={() => setPickerOpen(false)} accessibilityLabel="Close app picker">
                <Ionicons name="close" size={22} color={COLORS.textMuted} />
              </Pressable>
            </View>
            <TextInput placeholder="Search apps" placeholderTextColor={COLORS.textDim} value={search} onChangeText={setSearch} style={styles.searchInput} />
            {pickerLoading ? <ActivityIndicator color={COLORS.emeraldLight} /> : null}
            {pickerError ? <Text style={styles.pickerError}>{pickerError}</Text> : null}
            {!pickerLoading && !pickerError && matchingApps.length === 0 ? <Text style={styles.metaText}>No more matching apps found.</Text> : null}
            <ScrollView style={styles.appPickerList} keyboardShouldPersistTaps="handled">
              {matchingApps.map((app) => (
                <Pressable key={app.packageName} style={styles.deviceAppRow} onPress={async () => {
                  await onAddInstalledApp(app);
                  setDeviceApps((prev) => prev.filter((candidate) => candidate.packageName !== app.packageName));
                }}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.appName}>{app.name}</Text>
                    <Text style={styles.metaText}>{app.packageName}</Text>
                  </View>
                  <Ionicons name="add-circle" size={22} color={COLORS.emeraldLight} />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {guardedApps.map((app) => {
        const remainingCap = Math.max(0, app.dailyCapMins - app.usedTodayMins);
        const effectiveAvailable =
          accessMode === 'daily_cap' ? remainingCap : acquiredBankMins;
        const isLockedOut = app.isGuarded && effectiveAvailable <= 0;

        return (
          <View key={app.id} style={styles.appCard}>
            <View style={styles.appTopRow}>
              <View style={styles.appLeft}>
                <View
                  style={[
                    styles.appIcon,
                    { borderColor: app.accentColor, backgroundColor: 'rgba(15,23,42,0.9)' },
                  ]}
                >
                  <Text style={styles.appIconText}>{app.shortCode}</Text>
                </View>

                <View style={{ flex: 1 }}>
                  <View style={styles.rowGap6}>
                    <Text style={styles.appName}>{app.name}</Text>
                    {app.isGuarded ? (
                      <View style={isLockedOut ? styles.badgeAmber : styles.badgeEmerald}>
                        <Ionicons
                          name={isLockedOut ? 'lock-closed' : 'time-outline'}
                          size={10}
                          color={isLockedOut ? '#FCD34D' : '#6EE7B7'}
                        />
                        <Text
                          style={[
                            styles.badgeSmallText,
                            { color: isLockedOut ? '#FCD34D' : '#6EE7B7' },
                          ]}
                        >
                          {effectiveAvailable}m left
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.badgeMuted}>
                        <Text style={styles.badgeMutedText}>Unguarded</Text>
                      </View>
                    )}
                  </View>
                  <Text style={styles.metaText}>
                    {app.category} • Used {app.usedTodayMins}m today
                  </Text>
                </View>
              </View>

              <Switch
                value={app.isGuarded}
                onValueChange={() => onToggleAppGuard(app.id)}
                trackColor={{ false: '#334155', true: COLORS.emerald }}
                thumbColor="#F8FAFC"
              />
            </View>

            {app.isGuarded && accessMode === 'daily_cap' && (
              <View style={styles.capBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.metaText}>Daily Allowance</Text>
                  <View style={styles.rowGap6}>
                    <Pressable
                      onPress={() => onUpdateAppCap(app.id, 0)}
                      style={[
                        styles.blockPill,
                        app.dailyCapMins === 0 && styles.blockPillActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.blockPillText,
                          app.dailyCapMins === 0 && { color: '#FCD34D' },
                        ]}
                      >
                        0m Block
                      </Text>
                    </Pressable>
                    <Text style={styles.capValue}>
                      {app.dailyCapMins === 0 ? 'Blocked' : `${app.dailyCapMins}m`}
                    </Text>
                  </View>
                </View>
                <RangeControl
                  min={0}
                  max={120}
                  step={5}
                  value={app.dailyCapMins}
                  onChange={(val) => onUpdateAppCap(app.id, val)}
                />
              </View>
            )}

            {(app.packageName === 'com.instagram.android' || app.id === 'instagram' ||
              app.packageName === 'com.google.android.youtube' || app.id === 'youtube') && (() => {
              const isInsta = app.packageName === 'com.instagram.android' || app.id === 'instagram';
              const shortName = isInsta ? 'Reels' : 'Shorts';
              const current = app.instagramBlockScope || 'whole_app';
              return (
                <View style={styles.instagramScopeBox}>
                  <Text style={styles.metaText}>{isInsta ? 'Instagram' : 'YouTube'} restriction scope</Text>
                  <View style={styles.scopeRow}>
                    {(['reels_only', 'whole_app'] as const).map((scope) => {
                      const selected = current === scope;
                      return (
                        <Pressable key={scope} onPress={() => onUpdateInstagramScope(app.id, scope)} style={[styles.scopeButton, selected && styles.scopeButtonActive]}>
                          <Text style={[styles.scopeButtonText, selected && styles.scopeButtonTextActive]}>{scope === 'reels_only' ? `${shortName} only` : 'Whole app'}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <Text style={styles.scopeNote}>
                    {isInsta && current === 'reels_only'
                      ? 'Use Reels-Free Instagram inside Nirvana: keeps Home, Stories, Profile & Messages while hiding Reels (zero payment-app issues).'
                      : current === 'reels_only'
                        ? `The app opens normally. When ${shortName} appears, Nirvana backs you out and shows the gate.`
                        : 'Every launch of the app goes through the gate.'}
                  </Text>
                  {isInsta && onOpenReelsFreeInstagram && (
                    <Pressable
                      onPress={onOpenReelsFreeInstagram}
                      style={styles.reelsFreeBtn}
                    >
                      <Ionicons name="shield-checkmark-outline" size={15} color="#020617" />
                      <Text style={styles.reelsFreeBtnText}>Open Reels-Free Instagram</Text>
                    </Pressable>
                  )}
                </View>
              );
            })()}

          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: COLORS.amberLight },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  card: {
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 15,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionLabel: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  metaText: { fontSize: 11, color: COLORS.textMuted },
  dimText: { fontSize: 10, color: COLORS.textDim },
  segmentWrap: {
    flexDirection: 'row',
    gap: 6,
    padding: 4,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#1E293B',
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segmentActiveEmerald: {
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  segmentActiveAmber: {
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
  },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  helperText: { fontSize: 12, color: COLORS.textMuted, lineHeight: 18 },
  helperBold: { color: COLORS.text, fontWeight: '700' },
  bankBox: {
    borderRadius: 12,
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    padding: 12,
    gap: 10,
  },
  bankLabel: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  bankValue: { fontSize: 16, fontWeight: '700', color: COLORS.amberLight },
  ratioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#1E293B',
  },
  ratioInput: { minWidth: 48, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#1E293B', color: COLORS.text, textAlign: 'center', fontWeight: '700' },
  addDeviceAppButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 13, borderRadius: 12, backgroundColor: COLORS.emeraldBg, borderWidth: 1, borderColor: COLORS.emeraldBorder },
  addDeviceAppText: { flex: 1, marginLeft: 8, color: COLORS.emeraldLight, fontWeight: '700', fontSize: 13 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(2,6,23,0.78)' },
  pickerCard: { maxHeight: '82%', minHeight: '55%', padding: 18, gap: 12, borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.cardBorder },
  searchInput: { padding: 11, borderRadius: 10, backgroundColor: COLORS.bg, color: COLORS.text, borderWidth: 1, borderColor: COLORS.cardBorder },
  pickerError: { color: COLORS.amberLight, fontSize: 12, lineHeight: 18 },
  appPickerList: { flexGrow: 0 },
  deviceAppRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: COLORS.cardBorder },
  instagramScopeBox: { padding: 10, gap: 8, borderRadius: 10, backgroundColor: 'rgba(15,23,42,0.75)' },
  scopeRow: { flexDirection: 'row', gap: 8 },
  scopeButton: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 8, backgroundColor: '#1E293B' },
  scopeButtonActive: { backgroundColor: COLORS.amber },
  scopeButtonText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
  scopeButtonTextActive: { color: '#020617' },
  scopeNote: { color: COLORS.textDim, fontSize: 10, lineHeight: 14 },
  breathBadge: {
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  breathBadgeText: { fontSize: 12, fontWeight: '700', color: '#6EE7B7' },
  pillsRow: { flexDirection: 'row', gap: 6 },
  pillBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  pillBtnActive: { backgroundColor: COLORS.emerald, borderColor: COLORS.emeraldLight },
  pillBtnText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  listTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  appCard: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 14,
    gap: 10,
  },
  appTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  appLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  appIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appIconText: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  appName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  badgeAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeEmerald: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeSmallText: { fontSize: 10, fontWeight: '700' },
  badgeMuted: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeMutedText: { fontSize: 10, color: COLORS.textMuted },
  capBox: {
    borderRadius: 12,
    backgroundColor: 'rgba(15,23,42,0.7)',
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 10,
    gap: 6,
  },
  capValue: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  simBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
  },
  simBtnMuted: { opacity: 0.6 },
  simBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  permBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
  },
  permBtnDone: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  permBtnText: { fontSize: 11, fontWeight: '700', color: '#FCD34D' },
  blockPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#334155',
  },
  blockPillActive: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  blockPillText: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },
  reelsFreeBtn: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: COLORS.emerald,
  },
  reelsFreeBtnText: { fontSize: 12, fontWeight: '700', color: '#020617' },
});
