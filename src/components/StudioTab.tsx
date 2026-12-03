import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Hobby } from '../types';
import { COLORS, getHobbyTheme } from '../theme';
import {
  calculateStreak,
  formatMinutesToHours,
  getTodayKey,
  getTotalMinutes,
} from '../utils/dateUtils';
import { ContributionHeatmap } from './ContributionHeatmap';
import { HobbyIcon } from './HobbyIcon';
import { HobbyMilestoneProgress } from './HobbyMilestoneProgress';

interface StudioTabProps {
  hobbies: Hobby[];
  onStartTimer: (hobbyId: string) => void;
  onQuickLog: (hobbyId: string, dateKey?: string) => void;
  onOpenAddHobby: () => void;
  onDeleteHobby: (hobbyId: string, keepData: boolean) => void;
}

export const StudioTab: React.FC<StudioTabProps> = ({
  hobbies,
  onStartTimer,
  onQuickLog,
  onOpenAddHobby,
  onDeleteHobby,
}) => {
  const todayKey = getTodayKey();
  const confirmDelete = (hobby: Hobby) => {
    const hasActivity = Object.values(hobby.activity).some((minutes) => minutes > 0);
    if (hasActivity) {
      Alert.alert(
        `Remove ${hobby.name}?`,
        'This hobby has logged activity. Keep its history in your account, or remove the hobby and all its logged data?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Keep logged data', onPress: () => onDeleteHobby(hobby.id, true) },
          { text: 'Delete everything', style: 'destructive', onPress: () => onDeleteHobby(hobby.id, false) },
        ]
      );
      return;
    }
    Alert.alert(`Remove ${hobby.name}?`, 'This hobby has no logged activity.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove hobby', style: 'destructive', onPress: () => onDeleteHobby(hobby.id, false) },
    ]);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>STUDIO</Text>
          <Text style={styles.title}>Your Craft &amp; Habits</Text>
        </View>
        <Pressable onPress={onOpenAddHobby} style={styles.addBtn}>
          <Ionicons name="add-circle-outline" size={16} color={COLORS.emeraldLight} />
          <Text style={styles.addBtnText}>New Hobby</Text>
        </Pressable>
      </View>

      {hobbies.filter((hobby) => !hobby.isArchived).map((hobby) => {
        const todayMins = hobby.activity[todayKey] ?? 0;
        const streak = calculateStreak(hobby.activity);
        const totalMins = getTotalMinutes(hobby.activity);
        const goalPct = Math.min(100, Math.round((todayMins / hobby.dailyGoalMins) * 100));
        const hTheme = getHobbyTheme(hobby.color);

        return (
          <View key={hobby.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.cardLeft}>
                <View
                  style={[
                    styles.iconBox,
                    { backgroundColor: hTheme.bg, borderColor: hTheme.border },
                  ]}
                >
                  <HobbyIcon icon={hobby.icon} size={20} color={hTheme.light} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.hobbyName}>{hobby.name}</Text>
                  <Text style={styles.tagline}>{hobby.tagline}</Text>
                </View>
              </View>

              <View style={styles.cardRight}>
                <Pressable onPress={() => confirmDelete(hobby)} style={styles.deleteBtn} accessibilityLabel={`Remove ${hobby.name}`}>
                  <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
                </Pressable>
                <View style={styles.streakBadge}>
                  <Ionicons name="flame" size={13} color={COLORS.amberLight} />
                  <Text style={styles.streakText}>{streak}d</Text>
                </View>
                <View style={styles.totalRow}>
                  <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
                  <Text style={styles.totalText}>{formatMinutesToHours(totalMins)}</Text>
                </View>
              </View>
            </View>

            <View style={styles.goalSection}>
              <View style={styles.goalRow}>
                <Text style={styles.goalLabel}>
                  Today: <Text style={styles.goalBold}>{todayMins}m</Text> / {hobby.dailyGoalMins}m
                </Text>
                <Text style={todayMins > 0 ? [styles.goalDone, { color: hTheme.light }] : styles.goalEmpty}>
                  {todayMins > 0 ? `${goalPct}% complete` : 'Square still empty'}
                </Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${goalPct}%`, backgroundColor: hTheme.light }]} />
              </View>
            </View>

            <View style={styles.heatmapWrap}>
              <ContributionHeatmap
                activity={hobby.activity}
                weeks={14}
                highlightTodayEmpty={todayMins === 0}
                label="14-Week Consistency"
                colorKey={hobby.color}
                onEditDate={(dk) => onQuickLog(hobby.id, dk)}
              />
            </View>

            <View style={styles.milestonesWrap}>
              <HobbyMilestoneProgress streak={streak} />
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => onStartTimer(hobby.id)}
                style={[styles.primaryBtn, { backgroundColor: hTheme.base }]}
              >
                <Ionicons name="play" size={14} color="#020617" />
                <Text style={styles.primaryBtnText}>Start Focus Timer</Text>
              </Pressable>
              <Pressable onPress={() => onQuickLog(hobby.id)} style={styles.secondaryBtn}>
                <Ionicons name="add" size={16} color={hTheme.light} />
                <Text style={styles.secondaryBtnText}>Quick Manual Log</Text>
              </Pressable>
            </View>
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
    alignItems: 'center',
    justifyContent: 'space-between',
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A7F3D0',
  },
  card: {
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 15,
    gap: 12,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  cardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hobbyName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  tagline: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  cardRight: {
    alignItems: 'flex-end',
    gap: 4,
  },
  deleteBtn: { padding: 5, marginBottom: 4 },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
  },
  streakText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FCD34D',
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  totalText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  goalSection: {
    gap: 5,
  },
  goalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  goalLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  goalBold: {
    color: COLORS.text,
    fontWeight: '700',
  },
  goalDone: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.emeraldLight,
  },
  goalEmpty: {
    fontSize: 11,
    fontWeight: '600',
    color: '#FCD34D',
  },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.emeraldLight,
  },
  heatmapWrap: {
    borderRadius: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderWidth: 1,
    borderColor: '#1E293B',
    padding: 10,
  },
  milestonesWrap: { borderRadius: 12, backgroundColor: 'rgba(15, 23, 42, 0.78)', borderWidth: 1, borderColor: '#1E293B', padding: 10 },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.emerald,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#020617',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
});
