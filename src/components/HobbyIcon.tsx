import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { HobbyIconKey } from '../types';

interface HobbyIconProps {
  icon: HobbyIconKey;
  size?: number;
  color?: string;
}

export const HOBBY_ICON_OPTIONS: { key: HobbyIconKey; label: string }[] = [
  { key: 'book', label: 'Reading' },
  { key: 'guitar', label: 'Music' },
  { key: 'dumbbell', label: 'Movement' },
  { key: 'code', label: 'Coding' },
  { key: 'palette', label: 'Art' },
  { key: 'pen', label: 'Writing' },
  { key: 'camera', label: 'Photo' },
  { key: 'compass', label: 'Explore' },
];

export const HobbyIcon: React.FC<HobbyIconProps> = ({
  icon,
  size = 18,
  color = '#34D399',
}) => {
  const iconNameMap: Record<HobbyIconKey, keyof typeof Ionicons.glyphMap> = {
    book: 'book-outline',
    guitar: 'musical-notes-outline',
    dumbbell: 'barbell-outline',
    code: 'code-slash-outline',
    palette: 'color-palette-outline',
    pen: 'create-outline',
    camera: 'camera-outline',
    compass: 'compass-outline',
  };

  return <Ionicons name={iconNameMap[icon]} size={size} color={color} />;
};
