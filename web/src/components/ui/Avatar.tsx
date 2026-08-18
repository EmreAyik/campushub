import { absUrl } from '../../lib/media';

type Props = {
  /** profilePhoto / logoUrl / coverImageUrl — relative ya da absolute path */
  src?: string | null;
  /** Foto yoksa initial üretmek için fullName / club.name */
  name?: string | null;
  /** Pixel boyutu */
  size?: number;
  /** Brand colors — default brand mavi + bg-50 */
  bg?: string;
  color?: string;
  /** circle (default) | rounded (12px) | square */
  shape?: 'circle' | 'rounded' | 'square';
  cornerRadius?: number;
  borderColor?: string;
  borderWidth?: number;
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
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

export function Avatar({
  src,
  name,
  size = 36,
  bg = 'var(--yeditepe-blue-50)',
  color = 'var(--yeditepe-blue)',
  shape = 'circle',
  cornerRadius,
  borderColor,
  borderWidth,
  className,
  style,
  alt,
}: Props) {
  const br = cornerRadius ?? (shape === 'circle' ? 999 : shape === 'rounded' ? 12 : 0);
  const url = src ? absUrl(src) : '';
  const fontSize = Math.max(10, Math.round(size * 0.4));

  const baseStyle: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: br,
    background: url ? 'transparent' : bg,
    color,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    fontWeight: 800,
    fontSize,
    letterSpacing: -0.2,
    flexShrink: 0,
    ...(borderWidth ? { border: `${borderWidth}px solid ${borderColor ?? 'transparent'}` } : {}),
    ...style,
  };

  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={url}
        alt={alt ?? name ?? ''}
        className={className}
        style={{ ...baseStyle, objectFit: 'cover' }}
      />
    );
  }
  return (
    <span className={className} style={baseStyle}>
      {initials(name)}
    </span>
  );
}
