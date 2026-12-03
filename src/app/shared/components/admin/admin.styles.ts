/**
 * Layout shared by the administration screens (account, users, audit, configuration, workflows).
 * Add to a standalone component's `styles`. Colours come from the theme tokens, so light and dark
 * both work.
 */
export const ADMIN_STYLES = `
  :host { display:grid; gap:24px; min-width:0; }
  .intro { margin:-12px 0 0; color:var(--color-text-secondary); line-height:1.6; max-width:72ch; }
  .card { padding:24px; border:1px solid var(--color-border); border-radius:12px; background:var(--color-surface); min-width:0; }
  .card > h2, .card > header h2 { margin:0; font-size:18px; line-height:26px; font-weight:600; }
  .card > header { display:flex; align-items:flex-start; justify-content:space-between; gap:16px; margin-bottom:16px; flex-wrap:wrap; }
  .card > header p, .card > p.sub { margin:4px 0 0; color:var(--color-text-secondary); font-size:14px; line-height:20px; }
  .toolbar { display:flex; align-items:flex-end; gap:12px; flex-wrap:wrap; }
  .toolbar .grow { flex:1 1 240px; min-width:0; }
  .toolbar ea-select, .toolbar ea-input { min-width:180px; }
  .grid-2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:16px 20px; }
  .grid-3 { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:16px 20px; }
  .stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:16px; }
  .actions { display:flex; justify-content:flex-end; gap:12px; flex-wrap:wrap; }
  .stack { display:grid; gap:16px; }
  .muted { color:var(--color-text-secondary); }
  .small { font-size:12px; line-height:18px; }
  .mono { font-family:var(--font-mono, ui-monospace, monospace); font-size:13px; overflow-wrap:anywhere; }
  .server-error { margin:0; color:var(--color-danger); font-size:14px; }
  .section-nav { display:flex; gap:4px; flex-wrap:wrap; border-bottom:1px solid var(--color-border); }
  .section-nav a { padding:10px 14px; color:var(--color-text-secondary); text-decoration:none; font-weight:500; font-size:14px; border-bottom:2px solid transparent; margin-bottom:-1px; }
  .section-nav a:hover { color:var(--color-text); }
  .section-nav a.active { color:var(--color-accent-ink); border-bottom-color:var(--color-accent-ink); }
  .section-nav a:focus-visible { outline:none; box-shadow:var(--ring-focus); border-radius:6px; }
  dl.facts { display:grid; grid-template-columns:minmax(120px,max-content) minmax(0,1fr); gap:8px 16px; margin:0; font-size:14px; }
  dl.facts dt { color:var(--color-text-secondary); } dl.facts dd { margin:0; overflow-wrap:anywhere; }
  pre.code { margin:0; padding:12px; border-radius:8px; background:var(--color-surface-subtle); font-size:12px; line-height:18px; overflow:auto; max-height:360px; white-space:pre-wrap; overflow-wrap:anywhere; }
  .pill { display:inline-flex; align-items:center; gap:6px; padding:2px 10px; border-radius:999px; background:var(--color-surface-subtle); font-size:12px; }
  @media (max-width:767px) {
    .grid-2, .grid-3 { grid-template-columns:minmax(0,1fr); }
    .card { padding:16px; } .actions { flex-direction:column-reverse; } .actions ea-button { width:100%; }
  }
`;
