import React from 'react';
import { View, Text, Image, StyleProp, ViewStyle } from 'react-native';
import { colors, radius } from '../lib/tokens';
import { absUrl } from '../lib/media';

type Props = {
  /** profilePhoto / logoUrl / coverImageUrl — relative ya da absolute */
  uri?: string | null;
  /** Resim yoksa baş harfler için kaynak — fullName ya da club.name */
  name?: string | null;
  size?: number;
  /** Initials text rengi */
  color?: string;
  /** Background (image yoksa) */
  bg?: string;
  /** Köşe yarıçapı — default tam yuvarlak */
  shape?: 'circle' | 'rounded' | 'square';
  cornerRadius?: number;
  style?: StyleProp<ViewStyle>;
  borderColor?: string;
  borderWidth?: number;
};

function initials(name?: string | null, fallback = 'CH') {
  const src = (name ?? fallback).trim();
  if (!src) return fallback;
  return src
    .split(/\s+/)
    .map((w) => w[0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export default function Avatar({
  uri,
  name,
  size = 36,
  color = colors.yeditepeBlue,
  bg = colors.yeditepeBlue50,
  shape = 'circle',
  cornerRadius,
  style,
  borderColor,
  borderWidth,
}: Props) {
  const br =
    cornerRadius ?? (shape === 'circle' ? radius.full : shape === 'rounded' ? 12 : 0);
  const url = uri ? absUrl(uri) : '';
  const fontSize = Math.max(10, Math.round(size * 0.4));

  return (
    <View
      style={[
        {
          width: size,
          height: size,
          borderRadius: br,
          backgroundColor: bg,
          justifyContent: 'center',
          alignItems: 'center',
          overflow: 'hidden',
          ...(borderWidth ? { borderWidth, borderColor } : {}),
        },
        style,
      ]}
    >
      {url ? (
        <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      ) : (
        <Text style={{ color, fontWeight: '800', fontSize, letterSpacing: -0.2 }}>
          {initials(name)}
        </Text>
      )}
    </View>
  );
}
