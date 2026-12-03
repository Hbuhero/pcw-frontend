import {formatDate} from '@angular/common';

const LOCALE = 'en-GB';

/** 3 Dec 2026, 14:05 — empty input gives an em dash. */
export function dateTime(value: string | Date | null | undefined): string {
  return value ? formatDate(value, 'd MMM y, HH:mm', LOCALE) : '—';
}

/** 3 Dec 2026 */
export function dateOnly(value: string | Date | null | undefined): string {
  return value ? formatDate(value, 'd MMM y', LOCALE) : '—';
}

/** "Five minutes ago" style, falling back to the date after a week. */
export function relativeTime(value: string | Date | null | undefined, now = Date.now()): string {
  if (!value) return '—';
  const seconds = Math.round((now - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days < 7 ? `${days} d ago` : dateOnly(value);
}

/** Backend enum to label: PASSWORD_RESET → "Password reset", LOGIN_FAILED → "Login failed". */
export function enumLabel(value: string | null | undefined): string {
  if (!value) return '—';
  const text = value.replace(/[_-]+/g, ' ').toLowerCase().trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** 1.2 MB */
export function fileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes, unit = 0;
  while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
  return `${value.toFixed(value < 10 && unit > 0 ? 1 : 0)} ${units[unit]}`;
}

/** Save a base64 payload (exports, downloads) as a file. */
export function saveBase64(base64: string, fileName: string, mime = 'application/octet-stream'): void {
  const bytes = Uint8Array.from(atob(base64), char => char.charCodeAt(0));
  saveBlob(new Blob([bytes], {type: mime}), fileName);
}

export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), {href: url, download: fileName});
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
