import {BaseModel} from "../../../../common/interfaces/data.interfaces";
import {Language} from "../languages/languages.model";

export interface Translation extends BaseModel {
  transLang?: Language;
  keyword?: string;
  translationText?: string;
}

export interface TranslationInput {
  transLang?: string;
  translations?: {
    translationText?: string;
    keyword?: string;
  }[]
}
