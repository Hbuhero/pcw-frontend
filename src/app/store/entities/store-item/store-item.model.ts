import {DocumentNode} from 'graphql';

export interface StoreItem {
  id: string;
  name?: string;
}

/** Which kind of request failed. */
export type StoreItemOperation = 'load' | 'save' | 'remove';

/** A fresh request ref. */
export const newRequestRef = (): string => crypto.randomUUID();

/**
 * Every request may carry a `ref`: its outcome (`storeItemSaved` / `storeItemRemoved` /
 * `storeItemsLoaded` / `storeItemRequestFailed`) echoes it, so the screen that asked can react to
 * its own answer and nobody else's.
 */
export interface StoreItemRequest {
  ref?: string;
}

export interface StoreItemInput extends StoreItemRequest {
  entity: StoreItemEntity;
  input?: object;
  mutation: DocumentNode;
  /** Send the input as `{input}` (most mutations) rather than spreading it as top-level variables. */
  isInput: boolean;
}

export interface StoreItemDeleteInput extends StoreItemRequest {
  entity: StoreItemEntity;
  id: string;
  input: object;
  isInput?: boolean;
  mutation: DocumentNode;
}

export enum SortOrderEnum {
  ASC = "ASC",
  DESC = "DESC",
}

export interface StoreItemFiltering extends StoreItemRequest {
  filtering?: object;
  /** SearchDataDto for a page query (see `searchDto()` in api.service). */
  searchDto?: object;
  /** Spread `filtering` as top-level variables (e.g. `{uid}` for a detail query) instead of `{filtering}`. */
  isNotFiltering?: boolean;
  /** Merge the rows into what the store holds instead of replacing it (detail reads, load-more). */
  useUpsert?: boolean;
  query: DocumentNode;
  entity: StoreItemEntity;
}


/** Keys of the generic paginated cache. One per Portico Construction Works record type. */
export enum StoreItemEntity {
  pagination = 'pagination',
  language = 'language',
  translation = 'translation',
  location = 'location',
  notifications = 'notifications',
  profilePhoto = 'profilePhoto',
  userProfile = 'userProfile',
  userManagementDashboard = 'userManagementDashboard',
  userManagementReport = 'userManagementReport',
  userAccessReviewReport = 'userAccessReviewReport',

  attendanceRecord = 'attendanceRecord',
  attendanceException = 'attendanceException',
  staff = 'staff',
  enrollment = 'enrollment',
  transfer = 'transfer',
  leaveRequest = 'leaveRequest',
  leaveType = 'leaveType',
  attendanceWindow = 'attendanceWindow',
  shift = 'shift',
  publicHoliday = 'publicHoliday',
  exemption = 'exemption',
  kiosk = 'kiosk',
  wifiNetwork = 'wifiNetwork',
  geofence = 'geofence',
  deviceHealth = 'deviceHealth',
  userAccount = 'userAccount',
  roleTemplate = 'roleTemplate',
  auditLog = 'auditLog',
  report = 'report',
  customer = 'customer',
  currency = 'currency',
  equipment = 'equipment',
  operator = 'operator',
  dashboardRental = 'dashboardRental',
  dashboardAvailability = 'dashboardAvailability',
  dashboardBreakdown = 'dashboardBreakdown',
  dashboardActivity = 'dashboardActivity',
  rental = 'rental',
  workLog = 'workLog',
  workLogMissing = 'workLogMissing',
  equipmentAssignment = 'equipmentAssignment',
  dashboardWorkLog = 'dashboardWorkLog',
  dashboardMissing = 'dashboardMissing',
  workLogIncident = 'workLogIncident',
  maintenance = 'maintenance',
}
