import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessMode, GuardedApp } from '../types';
import { COLORS } from '../theme';
import { RangeControl } from './RangeControl';

interface GuardTabProps {
  accessMode: AccessMode;
  onChangeAccessMode: (mode: AccessMode) => void;
  acquiredBankMins: number;
  conversionRatio: number;
  onChangeConversionRatio: (ratio: number) => void;
  breathDurationSecs: number;
  onChangeBreathDuration: (secs: number) => void;
  guardedApps: GuardedApp[];
  onToggleAppGuard: (appId: string) => void;
  onUpdateAppCap: (appId: string, newCap: number) => void;
  onSimulateLaunch: (appId: string) => void;
}

const BREATH_PILLS = [3, 5, 10, 15, 30];
const RATIO_OPTIONS = [1, 2, 3, 4];

export const GuardTab: React.FC<GuardTabProps> = ({
  accessMode,
  onChangeAccessMode,
  acquiredBankMins,
  conversionRatio,
  onChangeConversionRatio,
  breathDurationSecs,
  onChangeBreathDuration,
  guardedApps,
  onToggleAppGuard,
  onUpdateAppCap,
  onSimulateLaunch,
}) => {
  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.eyebrow}>GATEKEEPER</Text>
        <Text style={styles.title}>Intentional Friction &amp; Limits</Text>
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
              <View style={styles.ratioPills}>
                {RATIO_OPTIONS.map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => onChangeConversionRatio(r)}
                    style={[
                      styles.ratioPill,
                      conversionRatio === r && styles.ratioPillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.ratioPillText,
                        conversionRatio === r && { color: '#020617' },
                      ]}
                    >
                      {r}:1
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Breath Pause Duration Control */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap6}>
            <Ionicons name="leaf-outline" size={16} color={COLORS.emeraldLight} />
            <Text style={styles.sectionLabel}>Breath Pause Duration</Text>
          </View>
          <View style={styles.breathBadge}>
            <Text style={styles.breathBadgeText}>{breathDurationSecs}s</Text>
          </View>
        </View>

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
      </View>

      {/* Guarded Apps List */}
      <View style={styles.rowBetween}>
        <Text style={styles.listTitle}>Guarded Apps</Text>
        <Text style={styles.metaText}>Tap Simulate to test intercept</Text>
      </View>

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
                  <Text style={styles.capValue}>{app.dailyCapMins}m</Text>
                </View>
                <RangeControl
                  min={5}
                  max={120}
                  step={5}
                  value={app.dailyCapMins}
                  onChange={(val) => onUpdateAppCap(app.id, val)}
                />
              </View>
            )}

            <Pressable
              onPress={() => onSimulateLaunch(app.id)}
              style={[styles.simBtn, !app.isGuarded && styles.simBtnMuted]}
            >
              <Ionicons
                name={app.isGuarded ? 'shield-outline' : 'play-outline'}
                size={14}
                color={app.isGuarded ? COLORS.amberLight : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.simBtnText,
                  !app.isGuarded && { color: COLORS.textMuted },
                ]}
              >
                {app.isGuarded ? 'Simulate App Launch' : 'Launch (Unguarded)'}
              </Text>
            </Pressable>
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
  ratioPills: { flexDirection: 'row', gap: 4 },
  ratioPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#1E293B',
  },
  ratioPillActive: { backgroundColor: COLORS.amber },
  ratioPillText: { fontSize: 11, fontWeight: '700', color: '#CBD5E1' },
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
});
