import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme';
import { getNextStreakMilestone, STREAK_MILESTONES } from '../utils/dateUtils';

interface HobbyMilestoneProgressProps {
  streak: number;
}

export const HobbyMilestoneProgress: React.FC<HobbyMilestoneProgressProps> = ({ streak }) => {
  const nextMilestone = getNextStreakMilestone(streak);
  const remainingDays = nextMilestone === null ? 0 : nextMilestone - streak;

  return (
    <View style={styles.container}>
      <View style={styles.headingRow}>
        <Text style={styles.heading}>Milestones</Text>
        <Text style={styles.progressText}>
          {nextMilestone === null ? '365-day mastery reached' : `Next: ${nextMilestone} days · ${remainingDays} to go`}
        </Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.milestonesRow}>
        {STREAK_MILESTONES.map((milestone) => {
          const unlocked = streak >= milestone;
          return (
            <View key={milestone} style={[styles.milestone, unlocked ? styles.unlocked : styles.locked]}>
              <Text style={[styles.milestoneText, unlocked && styles.unlockedText]}>{milestone}d</Text>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { gap: 8 },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  heading: { color: COLORS.text, fontWeight: '700', fontSize: 12 },
  progressText: { color: COLORS.textMuted, fontSize: 10 },
  milestonesRow: { flexDirection: 'row', gap: 6 },
  milestone: { minWidth: 38, alignItems: 'center', paddingHorizontal: 8, paddingVertical: 5, borderWidth: 1, borderRadius: 999 },
  unlocked: { backgroundColor: COLORS.emeraldBg, borderColor: COLORS.emeraldBorder },
  locked: { backgroundColor: COLORS.bg, borderColor: COLORS.cardBorder },
  milestoneText: { color: COLORS.textDim, fontSize: 10, fontWeight: '700' },
  unlockedText: { color: COLORS.emeraldLight },
});
