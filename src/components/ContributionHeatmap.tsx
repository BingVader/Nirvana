import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, getHobbyTheme } from '../theme';
import { buildHeatmapGrid, formatReadableDate, getTodayKey } from '../utils/dateUtils';

interface ContributionHeatmapProps {
  activity: Record<string, number>;
  weeks?: number;
  compact?: boolean;
  highlightTodayEmpty?: boolean;
  label?: string;
  colorKey?: string;
  onEditDate?: (dateKey: string) => void;
}

function getCellColor(minutes: number, shades: [string, string, string, string]): string {
  if (minutes <= 0) return shades[0];
  if (minutes <= 15) return shades[1];
  if (minutes <= 45) return shades[2];
  return shades[3];
}

export const ContributionHeatmap: React.FC<ContributionHeatmapProps> = ({
  activity,
  weeks = 14,
  compact = false,
  highlightTodayEmpty = false,
  label,
  colorKey,
  onEditDate,
}) => {
  const theme = getHobbyTheme(colorKey);
  const grid = useMemo(() => buildHeatmapGrid(weeks), [weeks]);
  const todayKey = getTodayKey();
  const [selectedCell, setSelectedCell] = useState<{ dateKey: string; mins: number } | null>(null);

  return (
    <View style={styles.container}>
      {(label || selectedCell) && (
        <View style={styles.headerRow}>
          <Text style={styles.label}>{label ?? 'Activity'}</Text>
          {selectedCell && (
            <Pressable
              disabled={!onEditDate}
              onPress={() => onEditDate?.(selectedCell.dateKey)}
              style={[
                styles.tooltipPill,
                { backgroundColor: theme.bg, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.tooltipText, { color: theme.light }]}>
                {selectedCell.dateKey === todayKey
                  ? 'Today'
                  : formatReadableDate(selectedCell.dateKey)}{' '}
                • {selectedCell.mins}m{onEditDate ? '  ✎ Edit' : ''}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={styles.gridRow}>
        {grid.map((col, colIdx) => (
          <View key={colIdx} style={styles.column}>
            {col.map((dateKey, rowIdx) => {
              if (!dateKey) {
                return (
                  <View
                    key={`empty-${colIdx}-${rowIdx}`}
                    style={[styles.cell, compact ? styles.cellCompact : styles.cellFull, styles.cellTransparent]}
                  />
                );
              }

              const mins = activity[dateKey] ?? 0;
              const isToday = dateKey === todayKey;
              const isSelected = selectedCell?.dateKey === dateKey;
              const bg = getCellColor(mins, theme.shades);

              let borderColor = 'rgba(51, 65, 85, 0.45)';
              let borderWidth = 1;
              if (isToday && mins === 0 && highlightTodayEmpty) {
                borderColor = COLORS.amberLight;
                borderWidth = 1.5;
              } else if (isToday && mins > 0) {
                borderColor = theme.light;
                borderWidth = 1.5;
              } else if (isToday) {
                borderColor = '#94A3B8';
              }

              if (isSelected) {
                borderColor = '#F8FAFC';
                borderWidth = 1.5;
              }

              return (
                <Pressable
                  key={dateKey}
                  onPress={() =>
                    setSelectedCell((prev) =>
                      prev?.dateKey === dateKey ? null : { dateKey, mins }
                    )
                  }
                  style={[
                    styles.cell,
                    compact ? styles.cellCompact : styles.cellFull,
                    { backgroundColor: bg, borderColor, borderWidth },
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>

      {!compact && (
        <View style={styles.legendRow}>
          <Text style={styles.legendText}>{weeks} weeks ago</Text>
          <View style={styles.legendBoxes}>
            <Text style={styles.legendText}>Less</Text>
            <View style={[styles.legendDot, { backgroundColor: theme.shades[0], borderWidth: 1, borderColor: '#334155' }]} />
            <View style={[styles.legendDot, { backgroundColor: theme.shades[1] }]} />
            <View style={[styles.legendDot, { backgroundColor: theme.shades[2] }]} />
            <View style={[styles.legendDot, { backgroundColor: theme.shades[3] }]} />
            <Text style={styles.legendText}>More</Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    minHeight: 20,
  },
  label: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  tooltipPill: {
    backgroundColor: 'rgba(6, 95, 70, 0.55)',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  tooltipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#A7F3D0',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 3,
    width: '100%',
  },
  column: {
    flex: 1,
    gap: 3,
  },
  cell: {
    width: '100%',
    borderRadius: 3,
  },
  cellCompact: {
    height: 10,
  },
  cellFull: {
    height: 12,
  },
  cellTransparent: {
    backgroundColor: 'transparent',
    borderWidth: 0,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  legendText: {
    fontSize: 10,
    color: COLORS.textDim,
  },
  legendBoxes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 2,
  },
});
