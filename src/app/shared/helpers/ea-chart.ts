/**
 * ApexCharts styling from the Portico Construction Works tokens (README › Charts, REDESIGN_PLAN.md §5):
 * font var(--font), grid --rule, axis labels --text-4 10px 700, series accent + status colours,
 * legends below the plot, tooltips on the current theme. Apex needs resolved colours, so tokens
 * are read from <html> at call time; call again after a theme switch.
 */

function css(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function eaSeriesColors(): string[] {
  return [css('--accent'), css('--green'), css('--amber'), css('--rose'), css('--violet')];
}

export function eaIsLightTheme(): boolean {
  return document.documentElement.getAttribute('data-theme') === 'light';
}

type AnyObj = Record<string, any>;

function merge(base: AnyObj, extra: AnyObj): AnyObj {
  const out: AnyObj = {...base};
  for (const [k, v] of Object.entries(extra || {})) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && base?.[k] && typeof base[k] === 'object' && !Array.isArray(base[k])
      ? merge(base[k], v)
      : v;
  }
  return out;
}

/** Returns `options` with the kit chart styling applied underneath; explicit options still win. */
export function eaApex<T extends AnyObj>(options: T, opts: {keepColors?: boolean} = {}): T {
  const font = css('--font') || 'Manrope, system-ui, sans-serif';
  const label = {colors: css('--text-4'), fontSize: '10px', fontWeight: 700, fontFamily: font};
  const base: AnyObj = {
    chart: {
      fontFamily: font,
      foreColor: css('--text-3'),
      background: 'transparent',
      toolbar: {show: false},
      zoom: {enabled: false},
    },
    grid: {borderColor: css('--rule'), strokeDashArray: 0, xaxis: {lines: {show: false}}},
    xaxis: {labels: {style: label}, axisBorder: {color: css('--rule')}, axisTicks: {color: css('--rule')}},
    yaxis: {labels: {style: label}},
    legend: {position: 'bottom', fontFamily: font, fontSize: '11px', fontWeight: 600, labels: {colors: css('--text-2')}, markers: {radius: 3}},
    dataLabels: {style: {fontFamily: font, fontWeight: 800}},
    tooltip: {theme: eaIsLightTheme() ? 'light' : 'dark', style: {fontFamily: font}},
    stroke: {lineCap: 'round'},
    theme: {mode: eaIsLightTheme() ? 'light' : 'dark'},
    states: {hover: {filter: {type: 'lighten', value: 0.04}}},
  };
  const merged = merge(base, options) as T;
  const colors = (options as AnyObj)['colors'];
  if (!opts.keepColors || !colors?.length) (merged as AnyObj)['colors'] = colors?.length && opts.keepColors ? colors : eaSeriesColors();
  return merged;
}
