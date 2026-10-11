import {gql} from "graphql-tag";
import {basePageableGraphqlField, responseField} from "../../../base.graphql";

export const languageFields = `
      id
      uuid
      langCode
      langName
      `

export const CREATE_LANGUAGE = gql`
  mutation CreateLanguage($input: LanguageInputObject!) {
    createLanguage(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${languageFields}
      }
    }
  }`

export  const UPDATE_LANGUAGE = gql`
  mutation UpdateLanguage($input: LanguageInputObject!) {
    updateLanguage(input: $input) {
      response {
        ${responseField}
      }
      data {
        ${languageFields}
      }
    }
  }`

export const GET_ALL_LANGUAGE = gql`
  query GetAllLanguages($filtering: LanguagesFilteringInputObject!){
    getAllLanguages(filtering: $filtering) {
      response {
        ${responseField}
      }
      data {
        ${languageFields}
      }
    }
  }`

export const DELETE_LANGUAGE_MUTATION = gql`
  mutation DeleteLanguageMutation($uniqueId: String!) {
    deleteLanguageMutation(uniqueId: $uniqueId) {
      response {
        ${responseField}
      }
    }
  }`


const translationKeywordFields = `
id
uniqueId
keyword
translationText
`


export const GET_ALL_TRANSLATIONS_KEYWORDS = gql`
query GetAllTranslationKeywords($filtering: LanguageTranslationsFilteringInputObject!) {
  getAllTranslationKeywords(filtering: $filtering) {
    response {
      ${responseField}
    }
    data {
      ${translationKeywordFields}
    }
  }
}
`
