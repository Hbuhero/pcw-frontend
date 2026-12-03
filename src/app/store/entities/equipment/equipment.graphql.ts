import gql from 'graphql-tag';
import {REGISTER_DEFINITIONS} from '../../../shared/domain/registers';
import {ReferenceApi} from '../../../shared/components/reference/reference-api.model';
import {StoreItemEntity} from '../store-item/store-item.model';
import {EquipmentInput} from './equipment.model';
import {Currency} from '../../../shared/domain/interfaces';

/** Serialize the selected catalogue model for the backend's currency-code input. */
function currencyCode(value: Currency | string | null | undefined): string | null {
  return typeof value === 'string' ? value.trim() || null : value?.code || null;
}

/** How the register form serialises into the backend input. */
export const EQUIPMENT_API: ReferenceApi<EquipmentInput> = {
  entity: StoreItemEntity.equipment,
  definition: REGISTER_DEFINITIONS.equipment,
  toInput: value => ({
    code: String(value['code'] ?? '').trim(), name: String(value['name'] ?? '').trim(),
    dailyRate: value['dailyRate']===null || value['dailyRate']===''?null:String(value['dailyRate'] ?? '').trim(),
    currency: currencyCode(value['currency'] as Currency | string | null | undefined),
    description: String(value['description'] ?? '').trim(),
  }),
};

export const EQUIPMENT_AVAILABILITY_PAGE = gql`query EquipmentAvailabilityPage($from:DateTime!,$until:DateTime,$searchDto:SearchDataDto!,$filters:EquipmentFilterInput) {
  getEquipmentAvailabilityPageable(from:$from,until:$until,searchDto:$searchDto,filters:$filters) {
    status code message content {equipmentUid code name evaluatedAt availableForAssignment operationallyReady hired onHire hireRentalNumber currentRentalNumber currentUnavailabilityReason currentRentalItemUid currentHirePeriodUid}
    page {number totalElements}
  }
}`;

export const RECORD_EQUIPMENT_UNAVAILABILITY = gql`mutation RecordEquipmentUnavailability($input:EquipmentUnavailabilityInput!) {
  createUpdateEquipmentUnavailability(input:$input) { status code message data { uid equipmentUid startedAt endedAt reason notes } }
}`;
export const END_EQUIPMENT_UNAVAILABILITY = gql`mutation EndEquipmentUnavailability($uid:UUID!,$endedAt:DateTime!,$reason:String!) {
  endEquipmentUnavailability(uid:$uid,endedAt:$endedAt,reason:$reason) { status code message data { uid endedAt reason } }
}`;
