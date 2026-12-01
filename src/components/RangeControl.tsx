import React, { useRef } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme';

interface RangeControlProps {
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  accentColor?: string;
}

export const RangeControl: React.FC<RangeControlProps> = ({
  min,
  max,
  step,
  value,
  onChange,
  accentColor = COLORS.emeraldLight,
}) => {
  const trackWidth = useRef(1);

  const clampAndSnap = (raw: number) => {
    const clamped = Math.max(min, Math.min(max, raw));
    const snapped = Math.round((clamped - min) / step) * step + min;
    return Math.max(min, Math.min(max, snapped));
  };

  const handleTouch = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX;
    const ratio = Math.max(0, Math.min(1, x / Math.max(1, trackWidth.current)));
    const next = clampAndSnap(min + ratio * (max - min));
    onChange(next);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    trackWidth.current = e.nativeEvent.layout.width;
  };

  const pct = ((value - min) / Math.max(1, max - min)) * 100;

  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => onChange(Math.max(min, value - step))}
        style={styles.stepBtn}
        hitSlop={6}
      >
        <Text style={styles.stepText}>−</Text>
      </Pressable>

      <View
        onLayout={onLayout}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouch}
        onResponderMove={handleTouch}
        style={styles.trackWrap}
      >
        <View style={styles.trackBg}>
          <View style={[styles.trackFill, { width: `${pct}%`, backgroundColor: accentColor }]} />
        </View>
        <View style={[styles.thumb, { left: `${pct}%`, backgroundColor: accentColor }]} />
      </View>

      <Pressable
        onPress={() => onChange(Math.min(max, value + step))}
        style={styles.stepBtn}
        hitSlop={6}
      >
        <Text style={styles.stepText}>+</Text>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 18,
  },
  trackWrap: {
    flex: 1,
    height: 28,
    justifyContent: 'center',
    position: 'relative',
  },
  trackBg: {
    height: 6,
    borderRadius: 999,
    backgroundColor: '#0F172A',
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 999,
  },
  thumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    borderWidth: 2,
    borderColor: '#0F172A',
  },
});
