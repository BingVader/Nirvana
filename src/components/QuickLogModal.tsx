import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessMode, Hobby } from '../types';
import { COLORS, getHobbyTheme } from '../theme';
import { addDays, formatDateKey, formatReadableDate, getTodayKey } from '../utils/dateUtils';
import { HobbyIcon } from './HobbyIcon';
import { RangeControl } from './RangeControl';

interface QuickLogModalProps {
  hobby: Hobby | undefined;
  initialDateKey?: string;
  accessMode: AccessMode;
  conversionRatio: number;
  onLog: (hobbyId: string, minutes: number, mode: 'add' | 'set', dateKey: string) => void;
  onClose: () => void;
}

const ADD_PRESETS = [10, 15, 30, 45, 60];
const EDIT_PRESETS = [0, 15, 30, 45, 60];

function shiftDateKey(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return formatDateKey(addDays(dt, delta));
}

export const QuickLogModal: React.FC<QuickLogModalProps> = ({
  hobby,
  initialDateKey,
  accessMode,
  conversionRatio,
  onLog,
  onClose,
}) => {
  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialDateKey || todayKey);
  const [mode, setMode] = useState<'add' | 'set'>('add');
  const [minutes, setMinutes] = useState<number>(20);
  const [customText, setCustomText] = useState<string>('');

  const currentDayMins = hobby ? hobby.activity[selectedDateKey] ?? 0 : 0;

  useEffect(() => {
    if (!hobby) return;
    const startKey = initialDateKey || todayKey;
    setSelectedDateKey(startKey);
    const existing = hobby.activity[startKey] ?? 0;
    const defaultMode = initialDateKey && initialDateKey !== todayKey ? 'set' : 'add';
    setMode(defaultMode);
    setMinutes(defaultMode === 'set' ? existing : 20);
    setCustomText('');
  }, [hobby?.id, initialDateKey]);

  if (!hobby) return null;

  const hTheme = getHobbyTheme(hobby.color);
  const parsedCustom = customText.trim() !== '' ? Number(customText) : NaN;
  const effectiveMinutes =
    !Number.isNaN(parsedCustom) && parsedCustom >= 0
      ? Math.min(240, Math.floor(parsedCustom))
      : minutes;

  const deltaMins = mode === 'set' ? effectiveMinutes - currentDayMins : effectiveMinutes;
  const bankDelta =
    deltaMins >= 0
      ? Math.floor(deltaMins / conversionRatio)
      : -Math.ceil(Math.abs(deltaMins) / conversionRatio);

  const presets = mode === 'add' ? ADD_PRESETS : EDIT_PRESETS;
  const isToday = selectedDateKey === todayKey;
  const dateLabel = isToday ? 'Today' : formatReadableDate(selectedDateKey);

  const handleShiftDate = (delta: number) => {
    const next = shiftDateKey(selectedDateKey, delta);
    if (next > todayKey) return;
    setSelectedDateKey(next);
    setCustomText('');
    if (mode === 'set') {
      setMinutes(hobby.activity[next] ?? 0);
    }
  };

  const switchMode = (nextMode: 'add' | 'set') => {
    setMode(nextMode);
    setCustomText('');
    setMinutes(nextMode === 'set' ? currentDayMins : 20);
  };

  return (
    <Modal visible={Boolean(hobby)} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: hTheme.bg, borderColor: hTheme.border },
                ]}
              >
                <HobbyIcon icon={hobby.icon} size={18} color={hTheme.light} />
              </View>
              <View>
                <Text style={styles.title}>
                  {hobby.name} • {dateLabel}: {currentDayMins}m
                </Text>
                <Text style={styles.sub}>
                  {mode === 'add'
                    ? `Add time to ${dateLabel}`
                    : `Set or clear ${dateLabel}’s total`}
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>

          {/* Date Selector Bar */}
          <View style={styles.dateBar}>
            <Pressable onPress={() => handleShiftDate(-1)} style={styles.dateArrowBtn}>
              <Ionicons name="chevron-back" size={16} color={COLORS.text} />
              <Text style={styles.dateArrowText}>Prev</Text>
            </Pressable>

            <View style={styles.dateCenter}>
              <Ionicons name="calendar-outline" size={14} color={hTheme.light} />
              <Text style={styles.dateText}>
                {isToday ? `Today (${formatReadableDate(selectedDateKey)})` : formatReadableDate(selectedDateKey)}
              </Text>
            </View>

            <Pressable
              disabled={isToday}
              onPress={() => handleShiftDate(1)}
              style={[styles.dateArrowBtn, isToday && { opacity: 0.35 }]}
            >
              <Text style={styles.dateArrowText}>Next</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.text} />
            </Pressable>
          </View>

          {/* Add vs Edit Mode Toggle */}
          <View style={styles.segmentWrap}>
            <Pressable
              onPress={() => switchMode('add')}
              style={[styles.segmentBtn, mode === 'add' && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, mode === 'add' && { color: '#020617' }]}>
                Add Session
              </Text>
            </Pressable>
            <Pressable
              onPress={() => switchMode('set')}
              style={[styles.segmentBtn, mode === 'set' && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, mode === 'set' && { color: '#020617' }]}>
                Edit Total
              </Text>
            </Pressable>
          </View>

          <View style={styles.presetsRow}>
            {presets.map((p) => {
              const active = customText === '' && effectiveMinutes === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => {
                    setCustomText('');
                    setMinutes(p);
                  }}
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
              <Text style={styles.sub}>
                {mode === 'add' ? 'Session duration' : `${dateLabel}’s total`}
              </Text>
              <Text style={styles.minsValue}>{effectiveMinutes} mins</Text>
            </View>
            <RangeControl
              min={mode === 'set' ? 0 : 5}
              max={120}
              step={5}
              value={Math.min(120, effectiveMinutes)}
              onChange={(val) => {
                setCustomText('');
                setMinutes(val);
              }}
            />
          </View>

          <TextInput
            keyboardType="numeric"
            placeholder={
              mode === 'add' ? 'Or enter exact minutes (e.g. 22)' : 'Or enter exact total (0–240)'
            }
            placeholderTextColor={COLORS.textDim}
            value={customText}
            onChangeText={setCustomText}
            style={styles.input}
          />

          {accessMode === 'earned_access' && (
            <View style={styles.bankNote}>
              <Text style={styles.bankNoteText}>
                {bankDelta >= 0 ? `+${bankDelta}m` : `${bankDelta}m`} to Acquired Time Bank ({conversionRatio}:1)
              </Text>
            </View>
          )}

          <Pressable
            disabled={mode === 'add' && effectiveMinutes <= 0}
            onPress={() => onLog(hobby.id, effectiveMinutes, mode, selectedDateKey)}
            style={[
              styles.saveBtn,
              mode === 'add' && effectiveMinutes <= 0 && { opacity: 0.45 },
            ]}
          >
            <Ionicons name="checkmark" size={18} color="#020617" />
            <Text style={styles.saveText}>
              {mode === 'add'
                ? `Add ${effectiveMinutes}m (${dateLabel})`
                : effectiveMinutes === 0
                  ? `Clear ${dateLabel} Log (0m)`
                  : `Set ${dateLabel} to ${effectiveMinutes}m`}
            </Text>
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
    gap: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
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
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  dateArrowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.card,
  },
  dateArrowText: { fontSize: 11, fontWeight: '600', color: COLORS.text },
  dateCenter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dateText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segmentActive: { backgroundColor: COLORS.emerald },
  segmentText: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted },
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
  input: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    color: COLORS.text,
    fontSize: 12,
  },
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
