/** Shared by the configuration pages: record rows, dialog body, radio groups. */
export const CONFIG_STYLES = `
    .toolbar .intro { margin:0; }
    .record { display:flex; justify-content:space-between; align-items:center; gap:16px; flex-wrap:wrap; padding:16px 20px; }
    .stack-sm { display:grid; gap:4px; min-width:0; }
    .title { display:flex; align-items:center; gap:8px; flex-wrap:wrap; } .title strong { font-weight:600; }
    .dialog-body { display:grid; gap:16px; padding:0 24px 24px; }
    .span-2 { grid-column:span 2; }
    fieldset.choice { display:flex; gap:20px; flex-wrap:wrap; margin:0; padding:0; border:0; font-size:14px; }
    fieldset.choice legend { padding:0; margin-bottom:8px; font-weight:500; font-size:14px; }
    fieldset.choice label { display:flex; align-items:center; gap:6px; cursor:pointer; }
    fieldset.choice input { accent-color:var(--color-accent-ink); }
    @media (max-width:767px) { .span-2 { grid-column:auto; } }
`;
