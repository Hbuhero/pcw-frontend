import {Currency, Equipment, EquipmentAvailability, EquipmentFilterInput, EquipmentInput} from '../../../shared/domain/interfaces/registers.interfaces';
export type {Equipment, EquipmentAvailability, EquipmentFilterInput, EquipmentInput};

/** Editable equipment values retain the selected catalogue record until serialization. */
export interface EquipmentDraft {
  code: string;
  name: string;
  dailyRate: string;
  currency: Currency;
  description: string;
}
