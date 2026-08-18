import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, StyleProp } from 'react-native';
import { colors, radius, shadow } from '../lib/tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'coral' | 'danger';
type Size = 'sm' | 'md' | 'lg';

type Props = {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  block?: boolean;
  style?: StyleProp<ViewStyle>;
};

export default function Btn({ children, variant = 'primary', size = 'md', onPress, loading, disabled, block, style }: Props) {
  const bg =
    variant === 'primary' ? colors.yeditepeBlue
    : variant === 'coral' ? colors.coral
    : variant === 'danger' ? colors.danger
    : variant === 'secondary' ? colors.surface
    : 'transparent';
  const borderColor = variant === 'secondary' ? colors.border : 'transparent';
  const color =
    variant === 'secondary' ? colors.text
    : variant === 'ghost' ? colors.yeditepeBlue
    : 'white';
  const pad =
    size === 'lg' ? { paddingVertical: 14, paddingHorizontal: 22 }
    : size === 'sm' ? { paddingVertical: 7, paddingHorizontal: 12 }
    : { paddingVertical: 11, paddingHorizontal: 18 };
  const fontSize = size === 'lg' ? 15 : size === 'sm' ? 12 : 13;
  const shadowStyle =
    variant === 'primary' ? shadow.sm
    : variant === 'coral' ? shadow.sm
    : variant === 'danger' ? shadow.sm
    : undefined;

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      style={({ pressed }) => [
        styles.base,
        pad,
        {
          backgroundColor: bg,
          borderColor,
          transform: [{ scale: pressed ? 0.97 : 1 }],
          opacity: disabled ? 0.55 : 1,
          alignSelf: block ? 'stretch' : 'flex-start',
        },
        shadowStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        <Text style={{ color, fontSize, fontWeight: '700', letterSpacing: -0.1 }}>{children as string}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
});
