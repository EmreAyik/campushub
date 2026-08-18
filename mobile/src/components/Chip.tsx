import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { colors, radius } from '../lib/tokens';

type Props = {
  label: string;
  active?: boolean;
  onPress?: () => void;
  color?: string;
  bg?: string;
};

export default function Chip({ label, active, onPress, color, bg }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        active && { backgroundColor: colors.yeditepeBlue },
        !active && bg && { backgroundColor: bg },
      ]}
    >
      <Text style={[styles.text, { color: active ? 'white' : color ?? colors.textSecondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: colors.bgMuted,
  },
  text: {
    fontSize: 11,
    fontWeight: '600',
  },
});
