import * as fromTranslationTypeReducer from './translation.reducer';
import {createSelector} from '@ngrx/store';
import {AppState} from "../../../index";

export const currentState = (state: AppState) => (state[fromTranslationTypeReducer.translationsFeatureKey]);

export const selectAllTranslations = createSelector(currentState, fromTranslationTypeReducer.selectAll);

export const selectTranslationByLang = (lang) => createSelector(selectAllTranslations, (translations) => {
  const translationObj = {};
  translations.forEach(translation => {
    translationObj[translation.keyword] = translation[lang];
  });
  return translationObj;
})
