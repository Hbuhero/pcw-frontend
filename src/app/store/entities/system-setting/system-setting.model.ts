export type SettingType = 'BOOLEAN' | 'INTEGER' | 'STRING' | 'TEXT' | 'CHOICE' | 'LIST' | 'EMAIL' | 'URL';
export interface SystemSetting {
  key: string; group: string; name: string; description: string; type: SettingType; value: unknown; defaultValue: unknown;
  isChanged: boolean; choices: string[] | null; minimum: number | null; maximum: number | null; public: boolean;
}
export type Draft = string | boolean;

/** What the editor holds for a value: text for everything but yes/no; a list is one item per line. */
export function toDraft(setting: SystemSetting, value: unknown = setting.value): Draft {
  if (setting.type === 'BOOLEAN') return !!value;
  if (setting.type === 'LIST') return Array.isArray(value) ? value.join('\n') : String(value ?? '');
  return value === null || value === undefined ? '' : String(value);
}

/** The value to send, or an error to show. The backend validates again; this only saves a round trip. */
export function fromDraft(setting: SystemSetting, draft: Draft): {value?: unknown; error?: string} {
  switch (setting.type) {
    case 'BOOLEAN': return {value: !!draft};
    case 'LIST': return {value: String(draft).split(/[\n,]/).map(item => item.trim()).filter(Boolean)};
    case 'INTEGER': {
      const text = String(draft).trim();
      if (!/^-?\d+$/.test(text)) return {error: 'Enter a whole number.'};
      const value = Number(text);
      if (setting.minimum !== null && value < setting.minimum) return {error: `Use ${setting.minimum} or more.`};
      if (setting.maximum !== null && value > setting.maximum) return {error: `Use ${setting.maximum} or less.`};
      return {value};
    }
    default: return {value: String(draft).trim()};
  }
}

