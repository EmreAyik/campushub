import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;
const MONTH = 30 * DAY;
const YEAR = 365 * DAY;

export function formatRelative(iso: string | Date): string {
  try {
    const d = iso instanceof Date ? iso : new Date(iso);
    const diffMs = d.getTime() - Date.now();
    const future = diffMs > 0;
    const abs = Math.abs(diffMs);
    const suffix = future ? 'sonra' : 'önce';

    if (abs < MIN) return future ? 'birazdan' : 'az önce';
    if (abs < HOUR) return `${Math.floor(abs / MIN)} dakika ${suffix}`;
    if (abs < DAY) return `${Math.floor(abs / HOUR)} saat ${suffix}`;
    if (abs < WEEK) return `${Math.floor(abs / DAY)} gün ${suffix}`;
    if (abs < MONTH) return `${Math.floor(abs / WEEK)} hafta ${suffix}`;
    if (abs < YEAR) return `${Math.floor(abs / MONTH)} ay ${suffix}`;
    return `${Math.floor(abs / YEAR)} yıl ${suffix}`;
  } catch {
    return '';
  }
}

export function toDateTimeLocal(iso: string | Date): string {
  const d = iso instanceof Date ? iso : new Date(iso);
  return format(d, "yyyy-MM-dd'T'HH:mm", { locale: tr });
}
