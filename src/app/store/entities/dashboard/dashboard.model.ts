import {StoreItem} from '../store-item/store-item.model';

export interface DashboardRental extends StoreItem {
  uid: string;
  reference?:string; number: string;
  customerName: string | null;
  startDate: string;
  status: string | null;
  items: Array<{uid: string} | null> | null;
}

export interface DashboardAvailability extends StoreItem {
  equipmentUid: string | null;
  code: string | null;
  name: string | null;
  evaluatedAt: string | null;
  operationallyReady: boolean | null;
  physicallyHeld: boolean | null;
  availableForAssignment: boolean | null;
  currentUnavailabilityReason: string | null;
  currentRentalNumber: string | null;
}

export interface DashboardBreakdown extends StoreItem {
  uid: string;
  title?: string | null;
  equipmentCode: string | null;
  equipmentName: string | null;
  rentalUid: string | null;
  occurredAt: string;
  description: string;
  repairStatus: string | null;
  readyForWorkAt: string | null;
}

export interface DashboardActivity extends StoreItem {
  uid: string;
  actorName: string | null;
  actorEmail: string | null;
  action: string | null;
  objectRepr: string | null;
  objectUid: string | null;
  appLabel: string | null;
  modelName: string | null;
  createdAt: string;
}

export interface DashboardPanelState {
  loading: boolean;
  error: string | null;
  updatedAt: Date | null;
}
