
import {gql} from "graphql-tag";
import {responseField} from "../../../base.graphql";

export const languageTranslationFields = `
      id
      uuid
      keyword
      translationText
      `;

export const CREATE_LANGUAGE_TRANSLATION = gql`
mutation CreateLanguageTranslationsMutation($input: LanguageTranslationsInputObject!) {
  createLanguageTranslationsMutation(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${languageTranslationFields}
      }
    }
}`

export const UPDATE_LANGUAGE_TRANSLATION = gql`
mutation UpdateLanguageTranslation($input: LanguageTranslationsInputObject!) {
  updateLanguageTranslation(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${languageTranslationFields}
      }
    }
  }`

export const GET_ALL_LANGUAGE_TRANSLATION = gql`
query GetAllLanguageTranslations($filtering: LanguageTranslationsFilteringInputObject!) {
  getAllLanguageTranslations(filtering: $filtering) {
      response {
        ${responseField}
      }
      data {
        ${languageTranslationFields}
      }
    }
  }`

export const DELETE_LANGUAGE_TRANSLATION_MUTATION = gql`
mutation DeleteLanguageTranslationsMutation($uniqueId: String!) {
  deleteLanguageTranslationsMutation(uniqueId: $uniqueId) {
      response {
        ${responseField}
      }
    }
  }`
