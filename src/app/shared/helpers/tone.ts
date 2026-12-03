/** Colour roles from the Portico Construction Works kit (components/core/tone.js). Every value is a CSS variable. */
export type Tone = 'green' | 'amber' | 'rose' | 'accent' | 'violet' | 'neutral' | 'muted';

export const TONES: Record<Tone, string> = {
  green: 'var(--green)',
  amber: 'var(--amber)',
  rose: 'var(--rose)',
  accent: 'var(--color-accent-ink)',
  violet: 'var(--violet)',
  neutral: 'var(--text-2)',
  muted: 'var(--text-3)',
};

/** Resolve a tone name (or any CSS colour expression) to a CSS colour. */
export function toneColor(t?: Tone | string | null): string {
  return (t && TONES[t as Tone]) || t || 'var(--accent)';
}

/** Ink colour that sits on a solid tone fill. */
export function onTone(t?: Tone | string | null): string {
  return t === 'amber' ? 'var(--on-amber)' : 'var(--on-tone)';
}

/** Approved soft surfaces, without inventing derived status colors. */
export function toneSurface(t?: Tone | string | null): string {
  return t === 'amber' ? 'var(--color-warning-soft)' : t === 'rose' ? 'var(--color-danger-soft)'
    : t === 'green' ? 'var(--color-success-soft)' : t === 'accent' ? 'var(--color-accent-soft)' : 'var(--color-surface-subtle)';
}

/** Translucent tint of a colour: color-mix(in oklab, c N%, transparent). */
export function tint(c: string, p: number): string {
  return `color-mix(in oklab, ${c} ${p}%, transparent)`;
}

/** Compliance band colour: >= 92 green, >= floor amber, below rose. */
export function band(p: number, floor = 85): string {
  return p >= 92 ? 'var(--green)' : p >= floor ? 'var(--amber)' : 'var(--rose)';
}

/** Thousands-separated number; strings pass through. */
export function nf(n: number | string | null | undefined): string {
  return typeof n === 'number' ? Math.round(n).toLocaleString('en-US') : (n ?? '');
}

/** Deterministic pseudo-random in [0,1), used for the kit's sparkline glyphs. */
export function rnd(s: number): number {
  const x = Math.sin(s * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}
