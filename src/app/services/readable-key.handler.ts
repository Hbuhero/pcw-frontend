import {MissingTranslationHandler, MissingTranslationHandlerParams} from '@ngx-translate/core';

/**
 * NCC's templates translate labels as `text | concat | translate`: `concat` turns the text into a key
 * ("Add customer" -> "add-customer") and the key is looked up in assets/i18n/<lang>.json. A key with no
 * entry reads back as text here, so a label needs a translation file entry only to say something other
 * than its own words. `concat` lowercases, so this can only restore sentence case: give a label with a
 * proper noun or an acronym mid-sentence an entry in en.json.
 */
export class ReadableKeyHandler implements MissingTranslationHandler {
  handle({key}: MissingTranslationHandlerParams): string {
    const text = String(key ?? '').replace(/-/g, ' ').trim();
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
}
