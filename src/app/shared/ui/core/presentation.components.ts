import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';

/** Decimal presentation never converts a monetary scalar to a floating-point number. No billing calculations. */
export function formatDecimal(value: string | null | undefined, precision: number | null = null): string {
  if (value == null || !/^-?\d+(\.\d+)?$/.test(value)) return '—';
  if (precision !== null && (!Number.isInteger(precision) || precision < 0 || precision > 20)) return '—';
  const negative = value.startsWith('-'), [integer, fraction = ''] = value.replace(/^-/, '').split('.');
  if (precision !== null && /[1-9]/.test(fraction.slice(precision))) return '—'; // Never silently round server values.
  const decimals = precision === null ? fraction : fraction.slice(0, precision).padEnd(precision, '0');
  const whole = integer.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (negative ? '−' : '') + whole + (decimals ? '.' + decimals : '');
}
export function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isSafeInteger(minutes) || minutes < 0) return '—';
  return Math.floor(minutes / 60) + 'h ' + (minutes % 60).toString().padStart(2, '0') + 'm';
}
@Component({
  selector:'pcw-money', standalone:true, changeDetection:ChangeDetectionStrategy.OnPush,
  template:`{{ display() }}`, styles:[`:host { font-variant-numeric:tabular-nums; white-space:nowrap; }`],
})
export class MoneyComponent {
  readonly value = input<string | null>(null); readonly currency = input('TZS'); readonly precision = input<number | null>(null);
  protected readonly display = computed(() => { const amount = formatDecimal(this.value(), this.precision()); return amount === '—' ? amount : this.currency() + ' ' + amount; });
}
@Component({
  selector:'pcw-duration', standalone:true, changeDetection:ChangeDetectionStrategy.OnPush,
  template:`{{ display() }}`, styles:[`:host { font-variant-numeric:tabular-nums; white-space:nowrap; }`],
})
export class DurationComponent {
  readonly minutes = input<number | null>(null); protected readonly display = computed(() => formatDuration(this.minutes()));
}
