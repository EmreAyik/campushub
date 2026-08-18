/**
 * Minimal SVG icon set — lightweight alternative to importing all of lucide.
 * Add more as needed.
 */
import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { colors } from '../lib/tokens';

type IconProps = { size?: number; color?: string };

const W = ({ size = 22, color = colors.text, children }: IconProps & { children: React.ReactNode }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </Svg>
);

export const Home = (p: IconProps) => (
  <W {...p}>
    <Path d="M3 10.5L12 3l9 7.5" />
    <Path d="M5 9.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V9.5" />
  </W>
);
export const Compass = (p: IconProps) => (
  <W {...p}>
    <Circle cx="12" cy="12" r="10" />
    <Path d="M16.24 7.76l-2.12 6.36-6.36 2.12 2.12-6.36 6.36-2.12z" />
  </W>
);
export const Calendar = (p: IconProps) => (
  <W {...p}>
    <Rect x="3" y="5" width="18" height="16" rx="2" />
    <Path d="M3 9h18M8 3v4M16 3v4" />
  </W>
);
export const Bell = (p: IconProps) => (
  <W {...p}>
    <Path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
    <Path d="M13.7 21a2 2 0 01-3.4 0" />
  </W>
);
export const User = (p: IconProps) => (
  <W {...p}>
    <Path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
    <Circle cx="12" cy="7" r="4" />
  </W>
);
export const Search = (p: IconProps) => (
  <W {...p}>
    <Circle cx="11" cy="11" r="7" />
    <Path d="M21 21l-4.3-4.3" />
  </W>
);
export const Heart = (p: IconProps) => (
  <W {...p}>
    <Path d="M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 10-7.8 7.8l1 1L12 21l7.8-7.8 1-1a5.5 5.5 0 000-7.6z" />
  </W>
);
export const MapPin = (p: IconProps) => (
  <W {...p}>
    <Path d="M20 10c0 7-8 13-8 13s-8-6-8-13a8 8 0 1116 0z" />
    <Circle cx="12" cy="10" r="3" />
  </W>
);
export const Clock = (p: IconProps) => (
  <W {...p}>
    <Circle cx="12" cy="12" r="10" />
    <Path d="M12 6v6l4 2" />
  </W>
);
export const ArrowLeft = (p: IconProps) => (
  <W {...p}>
    <Path d="M19 12H5M12 19l-7-7 7-7" />
  </W>
);
export const ArrowRight = (p: IconProps) => (
  <W {...p}>
    <Path d="M5 12h14M12 5l7 7-7 7" />
  </W>
);
export const Mail = (p: IconProps) => (
  <W {...p}>
    <Rect x="2" y="4" width="20" height="16" rx="2" />
    <Path d="M22 6l-10 7L2 6" />
  </W>
);
export const Lock = (p: IconProps) => (
  <W {...p}>
    <Rect x="3" y="11" width="18" height="11" rx="2" />
    <Path d="M7 11V7a5 5 0 0110 0v4" />
  </W>
);
export const Eye = (p: IconProps) => (
  <W {...p}>
    <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <Circle cx="12" cy="12" r="3" />
  </W>
);
export const Sparkles = (p: IconProps) => (
  <W {...p}>
    <Path d="M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
  </W>
);
export const Trophy = (p: IconProps) => (
  <W {...p}>
    <Path d="M6 9a6 6 0 0012 0V4H6z" />
    <Path d="M18 5h2a2 2 0 010 4h-2M6 5H4a2 2 0 000 4h2M12 15v4M8 22h8" />
  </W>
);
export const Settings = (p: IconProps) => (
  <W {...p}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 01-4 0v-.1A1.7 1.7 0 008 19.4a1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H2a2 2 0 010-4h.1A1.7 1.7 0 003.6 8a1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 008 3.6 1.7 1.7 0 009 2.1V2a2 2 0 014 0v.1A1.7 1.7 0 0015 3.6a1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V8c0 .8.5 1.5 1.5 1.5H22a2 2 0 010 4h-.1a1.7 1.7 0 00-1.5 1z" />
  </W>
);
export const Image = (p: IconProps) => (
  <W {...p}>
    <Rect x="3" y="3" width="18" height="18" rx="2" />
    <Circle cx="9" cy="9" r="2" />
    <Path d="M21 15l-5-5L5 21" />
  </W>
);
export const LogOut = (p: IconProps) => (
  <W {...p}>
    <Path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
    <Path d="M16 17l5-5-5-5M21 12H9" />
  </W>
);
export const Users = (p: IconProps) => (
  <W {...p}>
    <Path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
    <Circle cx="9" cy="7" r="4" />
    <Path d="M22 21v-2a4 4 0 00-3-3.87" />
    <Path d="M16 3.13a4 4 0 010 7.75" />
  </W>
);
export const Check = (p: IconProps) => (
  <W {...p}>
    <Path d="M5 13l4 4L19 7" />
  </W>
);
export const ChevronRight = (p: IconProps) => (
  <W {...p}>
    <Path d="M9 18l6-6-6-6" />
  </W>
);
