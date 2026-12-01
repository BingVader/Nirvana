import React from 'react';
import { Modal, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AccessMode, FocusTimerState, Hobby } from '../types';
import { COLORS } from '../theme';
import { HobbyIcon } from './HobbyIcon';

interface FocusTimerModalProps {
  timer: FocusTimerState | null;
  hobby: Hobby | undefined;
  accessMode: AccessMode;
  conversionRatio: number;
  onToggleRun: () => void;
  onSwitchMode: (mode: 'stopwatch' | 'pomodoro') => void;
  onFastForward5m: () => void;
  onCompleteSession: () => void;
  onClose: () => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const FocusTimerModal: React.FC<FocusTimerModalProps> = ({
  timer,
  hobby,
  accessMode,
  conversionRatio,
  onToggleRun,
  onSwitchMode,
  onFastForward5m,
  onCompleteSession,
  onClose,
}) => {
  if (!timer || !hobby) return null;

  const displaySeconds =
    timer.mode === 'pomodoro'
      ? Math.max(0, timer.targetMins * 60 - timer.elapsedSeconds)
      : timer.elapsedSeconds;

  const loggedMinsPreview = Math.max(1, Math.round(timer.elapsedSeconds / 60));
  const earnedBankPreview = Math.floor(loggedMinsPreview / conversionRatio);

  return (
    <Modal visible={Boolean(timer)} animationType="slide" transparent={false}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.iconBox}>
              <HobbyIcon icon={hobby.icon} size={18} color={COLORS.emeraldLight} />
            </View>
            <View>
              <Text style={styles.hobbyName}>{hobby.name}</Text>
              <Text style={styles.subLabel}>Deep Creation Session</Text>
            </View>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color={COLORS.textMuted} />
          </Pressable>
        </View>

        <View style={styles.segmentWrap}>
          <Pressable
            onPress={() => onSwitchMode('stopwatch')}
            style={[styles.segBtn, timer.mode === 'stopwatch' && styles.segActive]}
          >
            <Text style={[styles.segText, timer.mode === 'stopwatch' && { color: '#020617' }]}>
              Stopwatch
            </Text>
          </Pressable>
          <Pressable
            onPress={() => onSwitchMode('pomodoro')}
            style={[styles.segBtn, timer.mode === 'pomodoro' && styles.segActive]}
          >
            <Text style={[styles.segText, timer.mode === 'pomodoro' && { color: '#020617' }]}>
              Pomodoro 25m
            </Text>
          </Pressable>
        </View>

        <View style={styles.center}>
          <View style={styles.clockCircle}>
            <Text style={styles.flowLabel}>{timer.isRunning ? 'IN FLOW' : 'PAUSED'}</Text>
            <Text style={styles.clockText}>{formatTimer(displaySeconds)}</Text>
            <Text style={styles.elapsedText}>
              Elapsed: {Math.floor(timer.elapsedSeconds / 60)}m {timer.elapsedSeconds % 60}s
            </Text>
          </View>

          <View style={styles.controlsRow}>
            <Pressable onPress={onToggleRun} style={styles.controlBtn}>
              <Ionicons
                name={timer.isRunning ? 'pause' : 'play'}
                size={16}
                color={timer.isRunning ? COLORS.amberLight : COLORS.emeraldLight}
              />
              <Text style={styles.controlText}>
                {timer.isRunning ? 'Pause' : 'Resume'}
              </Text>
            </Pressable>

            <Pressable onPress={onFastForward5m} style={styles.ffBtn}>
              <Ionicons name="play-forward" size={15} color={COLORS.amberLight} />
              <Text style={styles.ffText}>+10m (Test)</Text>
            </Pressable>
          </View>
        </View>

        <View style={{ gap: 8 }}>
          {accessMode === 'earned_access' && (
            <Text style={styles.bankNote}>
              Completing now logs ~{loggedMinsPreview}m (+{earnedBankPreview}m to Time Bank)
            </Text>
          )}
          <Pressable onPress={onCompleteSession} style={styles.completeBtn}>
            <Ionicons name="checkmark" size={18} color="#020617" />
            <Text style={styles.completeText}>
              Complete &amp; Log Session ({loggedMinsPreview}m)
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.bgDeep, padding: 22, justifyContent: 'space-between' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.emeraldBg,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hobbyName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  subLabel: { fontSize: 11, color: '#6EE7B7' },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 12,
    padding: 4,
    alignSelf: 'center',
    width: 240,
  },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  segActive: { backgroundColor: COLORS.emerald },
  segText: { fontSize: 12, fontWeight: '700', color: '#CBD5E1' },
  center: { alignItems: 'center', gap: 22 },
  clockCircle: {
    width: 204,
    height: 204,
    borderRadius: 102,
    borderWidth: 4,
    borderColor: COLORS.emeraldBorder,
    backgroundColor: 'rgba(30, 41, 59, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  flowLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: COLORS.emeraldLight },
  clockText: { fontSize: 40, fontWeight: '700', color: COLORS.text },
  elapsedText: { fontSize: 11, color: COLORS.textMuted },
  controlsRow: { flexDirection: 'row', gap: 12 },
  controlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: '#334155',
  },
  controlText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  ffBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: COLORS.amberBg,
    borderWidth: 1,
    borderColor: COLORS.amberBorder,
  },
  ffText: { fontSize: 13, fontWeight: '700', color: '#FCD34D' },
  bankNote: { fontSize: 12, color: '#FCD34D', textAlign: 'center' },
  completeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 15,
    borderRadius: 16,
    backgroundColor: COLORS.emerald,
  },
  completeText: { fontSize: 13, fontWeight: '700', color: '#020617' },
});
