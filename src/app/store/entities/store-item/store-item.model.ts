import {DocumentNode} from 'graphql';

export interface StoreItem {
  id: string;
  name?: string;
}

export interface StoreItemInput {
  entity: StoreItemEntity;
  input?: object;
  mutation: DocumentNode;
  isInput: boolean;
  closeAllModal?: boolean;
  removeObject?: {
    ids: string[];
    entity: StoreItemEntity;
  };
  follower?:Function;
}

export interface StoreItemDeleteInput {
  entity: StoreItemEntity;
  id: string;
  input: object;
  mutation: DocumentNode;
  closeAllModal?: boolean;
}

export enum SortOrderEnum {
  ASC = "ASC",
  DESC = "DESC",
}

export interface StoreItemFiltering {
  filtering: object;
  isNotFiltering?: boolean;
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
