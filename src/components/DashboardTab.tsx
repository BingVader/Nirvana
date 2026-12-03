import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessMode, GuardedApp, Hobby } from '../types';
import { COLORS, getHobbyTheme } from '../theme';
import { calculateStreak, getTodayKey } from '../utils/dateUtils';
import { ContributionHeatmap } from './ContributionHeatmap';
import { HobbyIcon } from './HobbyIcon';

interface DashboardTabProps {
  hobbies: Hobby[];
  guardedApps: GuardedApp[];
  accessMode: AccessMode;
  acquiredBankMins: number;
  conversionRatio: number;
  aggregatedActivity: Record<string, number>;
  todayCreationMins: number;
  todayConsumptionMins: number;
  onStartTimer: (hobbyId: string) => void;
  onQuickLog: (hobbyId: string, dateKey?: string) => void;
  onGoToGuard: () => void;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  hobbies,
  guardedApps,
  accessMode,
  acquiredBankMins,
  conversionRatio,
  aggregatedActivity,
  todayCreationMins,
  todayConsumptionMins,
  onStartTimer,
  onQuickLog,
  onGoToGuard,
}) => {
  const todayKey = getTodayKey();
  const totalToday = todayCreationMins + todayConsumptionMins;
  const creationPct = totalToday === 0 ? 50 : Math.round((todayCreationMins / totalToday) * 100);
  const consumptionPct = totalToday === 0 ? 50 : 100 - creationPct;

  const totalRemainingCap = guardedApps
    .filter((a) => a.isGuarded)
    .reduce((sum, a) => sum + Math.max(0, a.dailyCapMins - a.usedTodayMins), 0);

  const emptyCount = hobbies.filter((h) => (h.activity[todayKey] ?? 0) === 0).length;

  return (
    <View style={styles.container}>
      {/* Header & Status Pill */}
      <View style={styles.headerRow}>
        <View style={styles.headerTextWrap}>
          <Text style={styles.eyebrow}>NIRVANA</Text>
          <Text style={styles.title}>Create before you consume</Text>
        </View>

        <Pressable
          onPress={onGoToGuard}
          style={[
            styles.statusPill,
            accessMode === 'earned_access' ? styles.statusPillAmber : styles.statusPillEmerald,
          ]}
        >
          <Ionicons
            name={accessMode === 'earned_access' ? 'sparkles' : 'shield-checkmark'}
            size={14}
            color={accessMode === 'earned_access' ? COLORS.amberLight : COLORS.emeraldLight}
          />
          <Text
            style={[
              styles.statusPillText,
              { color: accessMode === 'earned_access' ? '#FDE68A' : '#A7F3D0' },
            ]}
          >
            {accessMode === 'earned_access'
              ? `Bank: ${acquiredBankMins}m`
              : `Cap Left: ${totalRemainingCap}m`}
          </Text>
        </Pressable>
      </View>

      {/* Creation vs Consumption Summary Card */}
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <Text style={styles.cardLabel}>Today&apos;s Balance</Text>
          <Text style={styles.cardMeta}>
            {accessMode === 'earned_access'
              ? `${conversionRatio}:1 hobby-to-app ratio`
              : 'Daily Cap Mode active'}
          </Text>
        </View>

        <View style={styles.statGrid}>
          <View style={[styles.statBox, styles.statBoxEmerald]}>
            <Text style={styles.statLabelEmerald}>Creation</Text>
            <Text style={styles.statValueEmerald}>
              {todayCreationMins}
              <Text style={styles.statUnit}>m</Text>
            </Text>
          </View>
          <View style={[styles.statBox, styles.statBoxAmber]}>
            <Text style={styles.statLabelAmber}>Consumption</Text>
            <Text style={styles.statValueAmber}>
              {todayConsumptionMins}
              <Text style={styles.statUnit}>m</Text>
            </Text>
          </View>
        </View>

        {/* Ratio Bar */}
        <View style={styles.ratioTrack}>
          <View style={[styles.ratioCreate, { flex: Math.max(4, creationPct) }]} />
          <View style={[styles.ratioConsume, { flex: Math.max(4, consumptionPct) }]} />
        </View>
        <View style={styles.ratioCaptionRow}>
          <Text style={styles.ratioCaption}>
            {todayCreationMins === 0
              ? 'Start a hobby session to tip the scale'
              : `${creationPct}% intentional creation`}
          </Text>
          <Text style={styles.ratioCaption}>{consumptionPct}% guarded apps</Text>
        </View>
      </View>

      {/* Master All Creation Heatmap */}
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <View>
            <Text style={styles.sectionTitle}>All Creation</Text>
            <Text style={styles.cardMeta}>Combined daily output across all hobbies</Text>
          </View>
          <View style={styles.badgeEmerald}>
            <Text style={styles.badgeEmeraldText}>14 weeks</Text>
          </View>
        </View>

        <View style={{ marginTop: 8 }}>
          <ContributionHeatmap
            activity={aggregatedActivity}
            weeks={14}
            highlightTodayEmpty={todayCreationMins === 0}
            label="Tap any square to inspect"
          />
        </View>
      </View>

      {/* Quick-Start Studio */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Quick-Start Studio</Text>
        <Text style={styles.cardMeta}>{emptyCount} empty today</Text>
      </View>

      {hobbies.map((hobby) => {
        const todayMins = hobby.activity[todayKey] ?? 0;
        const streak = calculateStreak(hobby.activity);
        const isEmptyToday = todayMins === 0;
        const hTheme = getHobbyTheme(hobby.color);

        return (
          <View key={hobby.id} style={styles.hobbyCard}>
            <View style={styles.hobbyTopRow}>
              <View style={styles.hobbyLeft}>
                <View
                  style={[
                    styles.hobbyIconBox,
                    { backgroundColor: hTheme.bg, borderColor: hTheme.border },
                  ]}
                >
                  <HobbyIcon icon={hobby.icon} size={18} color={hTheme.light} />
                </View>
                <View style={styles.hobbyInfo}>
                  <View style={styles.hobbyNameRow}>
                    <Text style={styles.hobbyName} numberOfLines={1}>
                      {hobby.name}
                    </Text>
                    <View
                      style={
                        isEmptyToday
                          ? styles.pillAmber
                          : [
                              styles.pillEmerald,
                              { backgroundColor: hTheme.bg, borderColor: hTheme.border },
                            ]
                      }
                    >
                      <Text
                        style={
                          isEmptyToday
                            ? styles.pillAmberText
                            : [styles.pillEmeraldText, { color: hTheme.light }]
                        }
                      >
                        {isEmptyToday ? 'Empty today' : `${todayMins}m today`}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.hobbyMetaRow}>
                    <Ionicons name="flame" size={12} color={COLORS.amberLight} />
                    <Text style={styles.hobbyMetaAmber}>{streak}d streak</Text>
                    <Text style={styles.hobbyMetaDot}>•</Text>
                    <Text style={styles.hobbyMetaMuted}>Goal {hobby.dailyGoalMins}m/day</Text>
                  </View>
                </View>
              </View>

              <View style={styles.hobbyActions}>
                <Pressable onPress={() => onQuickLog(hobby.id)} style={styles.iconActionBtn}>
                  <Ionicons name="add" size={18} color={COLORS.text} />
                </Pressable>
                <Pressable
                  onPress={() => onStartTimer(hobby.id)}
                  style={[styles.focusBtn, { backgroundColor: hTheme.base }]}
                >
                  <Ionicons name="play" size={13} color="#020617" />
                  <Text style={styles.focusBtnText}>Focus</Text>
                </Pressable>
              </View>
            </View>

            <ContributionHeatmap
              activity={hobby.activity}
              weeks={12}
              compact
              highlightTodayEmpty={isEmptyToday}
              colorKey={hobby.color}
              onEditDate={(dk) => onQuickLog(hobby.id, dk)}
            />
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 14,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTextWrap: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: COLORS.emeraldLight,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillAmber: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
  },
  statusPillEmerald: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 15,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  cardMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  statBox: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderWidth: 1,
    padding: 12,
  },
  statBoxEmerald: {
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  statBoxAmber: {
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  statLabelEmerald: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6EE7B7',
  },
  statLabelAmber: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FCD34D',
  },
  statValueEmerald: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.emeraldLight,
    marginTop: 2,
  },
  statValueAmber: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.amberLight,
    marginTop: 2,
  },
  statUnit: {
    fontSize: 13,
    fontWeight: '500',
  },
  ratioTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    flexDirection: 'row',
    padding: 2,
    gap: 2,
    overflow: 'hidden',
  },
  ratioCreate: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.emeraldLight,
  },
  ratioConsume: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.amber,
  },
  ratioCaptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  ratioCaption: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  badgeEmerald: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  badgeEmeraldText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6EE7B7',
  },
  hobbyCard: {
    borderRadius: 16,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 13,
    gap: 10,
  },
  hobbyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  hobbyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  hobbyIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hobbyInfo: {
    flex: 1,
  },
  hobbyNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  hobbyName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  pillAmber: {
    backgroundColor: COLORS.amberBg,
    borderColor: COLORS.amberBorder,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  pillAmberText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FCD34D',
  },
  pillEmerald: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
  },
  pillEmeraldText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#6EE7B7',
  },
  hobbyMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  hobbyMetaAmber: {
    fontSize: 11,
    color: '#FCD34D',
    fontWeight: '500',
  },
  hobbyMetaDot: {
    fontSize: 11,
    color: COLORS.textDim,
  },
  hobbyMetaMuted: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  hobbyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  focusBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.emerald,
  },
  focusBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#020617',
  },
});
