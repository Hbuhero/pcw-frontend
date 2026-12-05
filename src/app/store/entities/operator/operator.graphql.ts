import gql from 'graphql-tag';
import {basePageableGraphqlField, responseField} from '../../base.graphql';

export const OPERATOR_FIELDS = `uid name phone dateOfBirth licenceNumber nextOfKinName nextOfKinPhone
  equipments { uid code name active } active deactivatedAt createdAt updatedAt createdByName updatedByName`;

export const OPERATOR_PAGE = gql`query OperatorPage($searchDto:SearchDataDto!,$filtering:OperatorFilterInput) {
  getOperatorPageable(searchDto:$searchDto,filters:$filtering) { ${responseField} content { ${OPERATOR_FIELDS} } page { ${basePageableGraphqlField} } }
}`;

export const OPERATOR_DETAIL = gql`query OperatorDetail($uid:UUID!) {
  getOperator(uid:$uid) { ${responseField} data { ${OPERATOR_FIELDS} } }
}`;

export const SAVE_OPERATOR = gql`mutation SaveOperator($input:OperatorInput!) {
  createUpdateOperator(input:$input) { ${responseField} data { ${OPERATOR_FIELDS} } }
}`;

/** Picker for equipment assignments. */
export const OPERATOR_CHOICES = gql`query OperatorChoices($searchDto:SearchDataDto!,$filtering:OperatorFilterInput) {
  getOperatorPageable(searchDto:$searchDto,filters:$filtering) { status code message content { uid name } page { number totalElements } }
}`;
