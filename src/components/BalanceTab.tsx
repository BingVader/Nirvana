import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { DailyConsumptionHistory, GuardedApp, Hobby } from '../types';
import { COLORS } from '../theme';
import {
  addDays,
  calculateStreak,
  formatDateKey,
  formatMinutesToHours,
  formatShortWeekday,
  getTodayKey,
  getTotalMinutes,
} from '../utils/dateUtils';
import { HobbyIcon } from './HobbyIcon';

interface BalanceTabProps {
  hobbies: Hobby[];
  guardedApps: GuardedApp[];
  pastConsumption: DailyConsumptionHistory[];
  todayConsumptionMins: number;
  conversionRatio: number;
}

export const BalanceTab: React.FC<BalanceTabProps> = ({
  hobbies,
  guardedApps,
  pastConsumption,
  todayConsumptionMins,
  conversionRatio,
}) => {
  const today = new Date();
  const todayKey = getTodayKey();

  const weekData = Array.from({ length: 7 }, (_, idx) => {
    const dt = addDays(today, idx - 6);
    const key = formatDateKey(dt);
    const creation = hobbies.reduce((sum, h) => sum + (h.activity[key] ?? 0), 0);
    const consumption =
      key === todayKey
        ? todayConsumptionMins
        : pastConsumption.find((p) => p.dateKey === key)?.minutes ?? 0;

    return {
      dateKey: key,
      label: key === todayKey ? 'Today' : formatShortWeekday(key),
      creation,
      consumption,
    };
  });

  const maxDayMins = Math.max(
    60,
    ...weekData.map((d) => Math.max(d.creation, d.consumption))
  );

  const weeklyCreationTotal = weekData.reduce((s, d) => s + d.creation, 0);
  const weeklyConsumptionTotal = weekData.reduce((s, d) => s + d.consumption, 0);
  const weeklyEarnedEquivalent = Math.floor(weeklyCreationTotal / conversionRatio);

  const rankedHobbies = [...hobbies]
    .map((h) => ({
      hobby: h,
      streak: calculateStreak(h.activity),
      totalMins: getTotalMinutes(h.activity),
    }))
    .sort((a, b) => b.streak - a.streak || b.totalMins - a.totalMins);

  const topHobby = rankedHobbies[0];
  const bestStreak = topHobby?.streak ?? 0;

  const milestones = [
    { label: '3-Day Spark', target: 3, unlocked: bestStreak >= 3 },
    { label: '7-Day Rhythm', target: 7, unlocked: bestStreak >= 7 },
    { label: '14-Day Flow', target: 14, unlocked: bestStreak >= 14 },
    { label: '30-Day Mastery', target: 30, unlocked: bestStreak >= 30 },
  ];

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.eyebrow}>INSIGHTS</Text>
        <Text style={styles.title}>Weekly Balance &amp; Rhythm</Text>
      </View>

      {/* Weekly Creation vs Consumption Bar Chart */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.sectionTitle}>Creation vs. Consumption</Text>
            <Text style={styles.metaText}>Last 7 days (minutes per day)</Text>
          </View>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: COLORS.emeraldLight }]} />
              <Text style={styles.legendLabelEmerald}>Create</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: COLORS.amber }]} />
              <Text style={styles.legendLabelAmber}>Scroll</Text>
            </View>
          </View>
        </View>

        <View style={styles.chartRow}>
          {weekData.map((day) => {
            const createH = day.creation === 0 ? 4 : Math.max(6, Math.round((day.creation / maxDayMins) * 90));
            const consumeH = day.consumption === 0 ? 4 : Math.max(6, Math.round((day.consumption / maxDayMins) * 90));
            return (
              <View key={day.dateKey} style={styles.barCol}>
                <View style={styles.barsPair}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: createH,
                        backgroundColor: day.creation === 0 ? '#334155' : COLORS.emeraldLight,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bar,
                      {
                        height: consumeH,
                        backgroundColor: day.consumption === 0 ? '#334155' : COLORS.amber,
                      },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.dayLabel,
                    day.label === 'Today' && { color: COLORS.emeraldLight },
                  ]}
                >
                  {day.label}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.summaryRow}>
          <View style={styles.summaryBox}>
            <Text style={styles.metaText}>7-Day Creation</Text>
            <Text style={styles.summaryEmerald}>
              {formatMinutesToHours(weeklyCreationTotal)}
            </Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.metaText}>7-Day Guarded Apps</Text>
            <Text style={styles.summaryAmber}>
              {formatMinutesToHours(weeklyConsumptionTotal)}
            </Text>
          </View>
        </View>
      </View>

      {/* Earned vs Spent */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowGap6}>
            <Ionicons name="sparkles" size={16} color={COLORS.amberLight} />
            <Text style={styles.sectionTitle}>Time Earned vs. Spent</Text>
          </View>
          <Text style={styles.earnedText}>+{weeklyEarnedEquivalent}m earned</Text>
        </View>

        <View style={{ gap: 10 }}>
          {guardedApps
            .filter((a) => a.isGuarded)
            .map((app) => {
              const pct = Math.min(100, Math.round((app.usedTodayMins / app.dailyCapMins) * 100));
              return (
                <View key={app.id} style={{ gap: 4 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.appLabel}>{app.name}</Text>
                    <Text style={styles.metaText}>
                      {app.usedTodayMins}m / {app.dailyCapMins}m today
                    </Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressAmber, { width: `${pct}%` }]} />
                  </View>
                </View>
              );
            })}
        </View>
      </View>

      {/* Consistency & Milestones */}
      <View style={styles.card}>
        <View style={styles.rowGap6}>
          <Ionicons name="trending-up" size={16} color={COLORS.emeraldLight} />
          <Text style={styles.sectionTitle}>Consistency &amp; Milestones</Text>
        </View>

        {topHobby && (
          <View style={styles.topHobbyBox}>
            <View style={styles.rowGap10}>
              <View style={styles.topIconBox}>
                <HobbyIcon icon={topHobby.hobby.icon} size={18} color={COLORS.emeraldLight} />
              </View>
              <View>
                <Text style={styles.topEyebrow}>Most Consistent</Text>
                <Text style={styles.topName}>{topHobby.hobby.name}</Text>
              </View>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <View style={styles.rowGap4}>
                <Ionicons name="flame" size={14} color={COLORS.amberLight} />
                <Text style={styles.topStreak}>{topHobby.streak}d</Text>
              </View>
              <Text style={styles.metaText}>
                {formatMinutesToHours(topHobby.totalMins)} total
              </Text>
            </View>
          </View>
        )}

        <View style={styles.milestonesGrid}>
          {milestones.map((m) => (
            <View
              key={m.label}
              style={[
                styles.milestoneCard,
                m.unlocked ? styles.milestoneUnlocked : styles.milestoneLocked,
              ]}
            >
              <Ionicons
                name="ribbon-outline"
                size={16}
                color={m.unlocked ? COLORS.emeraldLight : COLORS.textDim}
              />
              <View>
                <Text
                  style={[
                    styles.milestoneTitle,
                    { color: m.unlocked ? '#A7F3D0' : COLORS.textDim },
                  ]}
                >
                  {m.label}
                </Text>
                <Text style={styles.milestoneSub}>
                  {m.unlocked ? 'Unlocked' : `${m.target}-day streak`}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 14, paddingBottom: 24 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1, color: COLORS.emeraldLight },
  title: { fontSize: 20, fontWeight: '700', color: COLORS.text, marginTop: 2 },
  card: {
    borderRadius: 18,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    padding: 15,
    gap: 12,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap6: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rowGap10: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowGap4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  metaText: { fontSize: 11, color: COLORS.textMuted },
  legendRow: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendLabelEmerald: { fontSize: 11, color: '#6EE7B7' },
  legendLabelAmber: { fontSize: 11, color: '#FCD34D' },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 118,
    paddingTop: 10,
  },
  barCol: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: 6 },
  barsPair: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, height: 92 },
  bar: { width: 9, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  dayLabel: { fontSize: 10, fontWeight: '600', color: COLORS.textMuted },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(51,65,85,0.6)',
  },
  summaryBox: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: 'rgba(15,23,42,0.8)',
    padding: 10,
  },
  summaryEmerald: { fontSize: 16, fontWeight: '700', color: COLORS.emeraldLight, marginTop: 2 },
  summaryAmber: { fontSize: 16, fontWeight: '700', color: COLORS.amberLight, marginTop: 2 },
  earnedText: { fontSize: 11, fontWeight: '600', color: '#6EE7B7' },
  appLabel: { fontSize: 12, fontWeight: '600', color: COLORS.text },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: COLORS.bg, overflow: 'hidden' },
  progressAmber: { height: '100%', borderRadius: 999, backgroundColor: COLORS.amber },
  topHobbyBox: {
    borderRadius: 12,
    backgroundColor: 'rgba(15,23,42,0.85)',
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.emeraldBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topEyebrow: { fontSize: 11, fontWeight: '600', color: '#6EE7B7' },
  topName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  topStreak: { fontSize: 14, fontWeight: '700', color: '#FCD34D' },
  milestonesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  milestoneCard: {
    width: '48%',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  milestoneUnlocked: {
    backgroundColor: COLORS.emeraldBg,
    borderColor: COLORS.emeraldBorder,
  },
  milestoneLocked: {
    backgroundColor: 'rgba(15,23,42,0.6)',
    borderColor: '#1E293B',
  },
  milestoneTitle: { fontSize: 12, fontWeight: '700' },
  milestoneSub: { fontSize: 10, color: COLORS.textMuted },
});
