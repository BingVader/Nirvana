import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HobbyIconKey } from '../types';
import { COLORS, HOBBY_COLOR_OPTIONS } from '../theme';
import { HOBBY_ICON_OPTIONS, HobbyIcon } from './HobbyIcon';
import { RangeControl } from './RangeControl';

interface AddHobbyModalProps {
  isOpen: boolean;
  onAdd: (payload: {
    name: string;
    icon: HobbyIconKey;
    color: string;
    dailyGoalMins: number;
    weeklyGoalMins: number;
    tagline: string;
  }) => void;
  onClose: () => void;
}

export const AddHobbyModal: React.FC<AddHobbyModalProps> = ({ isOpen, onAdd, onClose }) => {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<HobbyIconKey>('palette');
  const [color, setColor] = useState<string>('rose');
  const [dailyGoalMins, setDailyGoalMins] = useState(25);
  const [tagline, setTagline] = useState('');

  if (!isOpen) return null;

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onAdd({
      name: trimmed,
      icon,
      color,
      dailyGoalMins,
      weeklyGoalMins: dailyGoalMins * 6,
      tagline: tagline.trim() || 'Intentional daily practice',
    });
    setName('');
    setTagline('');
    setDailyGoalMins(25);
    onClose();
  };

  return (
    <Modal visible={isOpen} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>Add New Hobby</Text>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Hobby Name</Text>
            <TextInput
              placeholder="e.g., Watercolor, Journaling, Chess"
              placeholderTextColor={COLORS.textDim}
              value={name}
              onChangeText={setName}
              style={styles.input}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Choose Color</Text>
            <View style={styles.colorRow}>
              {HOBBY_COLOR_OPTIONS.map((c) => {
                const active = color === c.key;
                return (
                  <Pressable
                    key={c.key}
                    onPress={() => setColor(c.key)}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c.base },
                      active && styles.colorDotActive,
                    ]}
                  />
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Choose Icon</Text>
            <View style={styles.iconGrid}>
              {HOBBY_ICON_OPTIONS.map((opt) => {
                const active = icon === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setIcon(opt.key)}
                    style={[styles.iconOpt, active && styles.iconOptActive]}
                  >
                    <HobbyIcon
                      icon={opt.key}
                      size={18}
                      color={active ? COLORS.emeraldLight : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.iconLabel,
                        active && { color: '#6EE7B7' },
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.label}>Daily Goal</Text>
              <Text style={styles.goalText}>
                {dailyGoalMins}m/day ({dailyGoalMins * 6}m/wk)
              </Text>
            </View>
            <RangeControl
              min={10}
              max={90}
              step={5}
              value={dailyGoalMins}
              onChange={setDailyGoalMins}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text style={styles.label}>Short Note (optional)</Text>
            <TextInput
              placeholder="e.g., 20 mins before bed"
              placeholderTextColor={COLORS.textDim}
              value={tagline}
              onChangeText={setTagline}
              style={styles.input}
            />
          </View>

          <Pressable
            onPress={handleSubmit}
            style={[styles.createBtn, !name.trim() && { opacity: 0.45 }]}
          >
            <Ionicons name="add" size={18} color="#020617" />
            <Text style={styles.createText}>Create Hobby Tracker</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
    padding: 12,
  },
  sheet: {
    borderRadius: 24,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 18,
    gap: 14,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  label: { fontSize: 12, fontWeight: '600', color: '#CBD5E1' },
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
  colorRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  colorDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorDotActive: {
    borderColor: '#F8FAFC',
    transform: [{ scale: 1.12 }],
  },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconOpt: {
    width: '23%',
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    gap: 4,
  },
  iconOptActive: { backgroundColor: COLORS.emeraldBg, borderColor: COLORS.emeraldLight },
  iconLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  goalText: { fontSize: 12, fontWeight: '700', color: '#6EE7B7' },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.emerald,
  },
  createText: { fontSize: 13, fontWeight: '700', color: '#020617' },
});
