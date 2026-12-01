import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessMode, Hobby } from '../types';
import { COLORS } from '../theme';
import { HobbyIcon } from './HobbyIcon';
import { RangeControl } from './RangeControl';

interface QuickLogModalProps {
  hobby: Hobby | undefined;
  accessMode: AccessMode;
  conversionRatio: number;
  onLog: (hobbyId: string, minutes: number) => void;
  onClose: () => void;
}

const PRESETS = [10, 15, 30, 45, 60];

export const QuickLogModal: React.FC<QuickLogModalProps> = ({
  hobby,
  accessMode,
  conversionRatio,
  onLog,
  onClose,
}) => {
  const [minutes, setMinutes] = useState<number>(20);

  if (!hobby) return null;

  const earnedMins = Math.floor(minutes / conversionRatio);

  return (
    <Modal visible={Boolean(hobby)} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View style={styles.iconBox}>
                <HobbyIcon icon={hobby.icon} size={18} color={COLORS.emeraldLight} />
              </View>
              <View>
                <Text style={styles.title}>Log Offline {hobby.name}</Text>
                <Text style={styles.sub}>Lights up today&apos;s square immediately</Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <View style={styles.presetsRow}>
            {PRESETS.map((p) => {
              const active = minutes === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => setMinutes(p)}
                  style={[styles.presetBtn, active && styles.presetActive]}
                >
                  <Text style={[styles.presetText, active && { color: '#020617' }]}>
                    {p}m
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.sub}>Custom duration</Text>
              <Text style={styles.minsValue}>{minutes} mins</Text>
            </View>
            <RangeControl
              min={5}
              max={120}
              step={5}
              value={minutes}
              onChange={setMinutes}
            />
          </View>

          {accessMode === 'earned_access' && (
            <View style={styles.bankNote}>
              <Text style={styles.bankNoteText}>
                Adds +{earnedMins}m to your Acquired Time Bank ({conversionRatio}:1)
              </Text>
            </View>
          )}

          <Pressable onPress={() => onLog(hobby.id, minutes)} style={styles.saveBtn}>
            <Ionicons name="checkmark" size={18} color="#020617" />
            <Text style={styles.saveText}>Save {minutes}m Session</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  sheet: {
    borderRadius: 24,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 18,
    gap: 16,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sub: { fontSize: 11, color: COLORS.textMuted },
  closeBtn: { padding: 4 },
  presetsRow: { flexDirection: 'row', gap: 8 },
  presetBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
  },
  presetActive: { backgroundColor: COLORS.emerald, borderColor: COLORS.emeraldLight },
  presetText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  minsValue: { fontSize: 13, fontWeight: '700', color: '#6EE7B7' },
  bankNote: {
    borderRadius: 11,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  bankNoteText: { fontSize: 11, fontWeight: '600', color: '#FCD34D' },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.emerald,
  },
  saveText: { fontSize: 13, fontWeight: '700', color: '#020617' },
});
