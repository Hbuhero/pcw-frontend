import { DialogPosition } from '@angular/material/dialog';

export interface SearchFieldsDtoInput {
  fieldName?: string;
  fieldValue?: string;
  fieldValues?: string[];
  searchType?: SearchOperationType;
}

export enum SearchOperationType {
  Equals = 'Equals',
  GreaterThan = 'GreaterThan',
  In = 'In',
  LessThan = 'LessThan',
  Like = 'Like',
  NotEquals = 'NotEquals',
  like = 'like',
}

export enum ProcessTypeEnum {
  NewDeterminationLetter = 'NewDeterminationLetter',
  ReviewDeterminationLetter = 'ReviewDeterminationLetter',
  RevisionDeterminationLetter = 'RevisionDeterminationLetter',
}

export enum SubscriptionStatus {
  APPROVED = 'approved',
  WAIT_APPROVAL = 'WAIT_APPROVAL',
  UNSUBSCRIBED = 'unsubscribed',
}

export enum ReviewStatus {
  DRAFT = 'DRAFT',
  ON_REVIEW = 'ON_REVIEW',
  APPROVED = 'APPROVED',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING',
}

export const REVIEW_STATUS_LABELS: Record<string, string> = {
  [ReviewStatus.DRAFT]: 'Draft',
  [ReviewStatus.ON_REVIEW]: 'On Review',
  [ReviewStatus.APPROVED]: 'Approved',
  [ReviewStatus.CANCELLED]: 'Cancelled',
  [ReviewStatus.PENDING]: 'Pending',
};

export interface OpenDialog {
  data?: any;
  component: any;
  width?: string;
  panelClass?: string[];
  position?: DialogPosition;
  height?: string;
}

export interface AuthTokenModel {
  success?: boolean;
  code?: number;
  message?: string;
  access_token: string;
  access_expires_at?: number;
  refresh_token?: string;
  refresh_expires_at?: number;
  expires_in?: number;
  user?: any;
  requirements?: {
    mfa_enrolment_required: boolean;
    password_change_required: boolean;
    password_expires_at: string | null;
  };
}

export interface ActionButton {
  id: string;
  label: string;
  icon?: string;
  image?: string;
  title: string;
  textColor?: string;
  class?: string;
  loading_message?: string;
  confirm_message?: string;
  confirm_first?: boolean;
  action: string; // unique action that will be emitted to you
}

export enum IconTypeEnum {
  SVG = 'SVG',
  MATERIAL = 'MATERIAL',
}

export enum FormValueTypeEnum {
  TEXT = 'TEXT',
  AMOUNT = 'AMOUNT',
  NUMBER = 'NUMBER',
  SELECTOR = 'SELECTOR',
  DATE = 'DATE',
  EMAIL = 'EMAIL',
  URL = 'URL',
  TEL = 'TEL',
}

export interface DialogButtons {
  title?: string;
  value?: any;
}

export interface DialogData {
  icon?: string;
  iconType?: IconTypeEnum;
  title?: string;
  message?: string;
  placeholder?: string;
  isForm?: boolean;
  formFieldType?: FormValueTypeEnum;
  dialogValue?: any;
  buttons?: DialogButtons[];
}

export interface ResponseObject {
  id: any;
  status: boolean;
  code: any;
  message: string;
}

export interface BaseResponse<T> {
  response?: ResponseObject;
  data?: T;
  page?: PageMetadataObject;
}

export interface PageMetadataObject {
  number?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  nextPageNumber?: number;
  previousPageNumber?: number;
  numberOfPages?: number;
  //totalItems?: number;
  totalElements?: number;
}


export interface EnvInterface {
  production: boolean;
  enableLogs: boolean;
  INDEXED_DB_VERSION: number;
  AUTH_SERVER_URL: string;
  OAUTH_CLIENT_ID: string;
  SERVER_URL: string;
  SERVER_WS_URL: string;
  ALLOW_PERMISSIONS: boolean;
  MEDIA_URL: string;
  CLOUDFLARE_R2_URL: string;
  SESSION_TIMEOUT: number;

  MAPBOX_ACCESS_TOKEN: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  GOOGLE_CALLBACK_URL: string;
  OPEN_WEATHER_API?: string;
}

export enum ComplaintApplicationTypeChoiceEnum {
  NewComplaint = 'NewComplaint',
  ReviewComplaint = 'ReviewComplaint',
  RevisionComplaint = 'RevisionComplaint',
}

export enum AccountTypeEnum {
  TOURIST = 'TOURIST',
  OPERATOR = 'OPERATOR',
  GOV = 'GOV',
  SYSTEM = 'SYSTEM',
  BUYER = 'BUYER',
}

export enum SubscriptionStatus {
  STATE_SUBSCRIBER = 'STATE_SUBSCRIBER',
  STATE_AUTHORIZER = 'STATE_AUTHORIZER',
  SPPS_REVIEWER = 'SPPS_REVIEWER',
  SPPS_APPROVER = 'SPPS_APPROVER',
}

export enum StockApprovalStatus {
  STATE_INITIALIZER = 'STATE_INITIALIZER',
  STATE_AUTHORIZER = 'STATE_AUTHORIZER',
  SPPS_REVIEWER = 'SPPS_REVIEWER',
  SPPS_APPROVER = 'SPPS_APPROVER',
  ALL = 'ALL',
}

export enum MemberStateUserEnum {
  APPROVER = 'APPROVER',
  REVIEWER = 'REVIEWER',
}

export enum RoleTypeEnum {
  MANUFACTURE = 'MANUFACTURE',
  MEMBER_STATE = 'MEMBER_STATE',
  SPPS = 'SPPS',
  SYSTEM_ADMIN = 'SYSTEM_ADMIN',
}

export enum InternalUserTypeEnum {
  DG = 'DG',
  FINANCE = 'FINANCE',
  STAFF = 'STAFF',
  MARKETING = 'MARKETING',
  ADMIN = 'ADMIN',
  MINISTRY = 'MINISTRY',
}
export enum ClimaticSeasonsEnum {
  SPRING = 'SPRING',
  SUMMER = 'SUMMER',
  AUTUMN = 'AUTUMN',
  WINTER = 'WINTER',
}
export enum ClimaticStatusEnum {
  BEST = 'BEST',
  MODERATE = 'MODERATE',
  WORSE = 'WORSE',
}
export enum yearMonthEnum {
  JANUARY = 'JANUARY',
  FEBRUARY = 'FEBRUARY',
  MARCH = 'MARCH',
  APRIL = 'APRIL',
  MAY = 'MAY',
  JUNE = 'JUNE',
  JULY = 'JULY',
  AUGUST = 'AUGUST',
  SEPTEMBER = 'SEPTEMBER',
  OCTOBER = 'OCTOBER',
  NOVEMBER = 'NOVEMBER',
  DECEMBER = 'DECEMBER',
}

export enum dayOfWeekEnum {
  MONDAY = 'MONDAY',
  TUESDAY = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY = 'THURSDAY',
  FRIDAY = 'FRIDAY',
  SATURDAY = 'SATURDAY',
  SUNDAY = 'SUNDAY',
}
export enum AssetKey {
  MOBILE_HERO_VIDEO = 'MOBILE_HERO_VIDEO',
  HERO_VIDEO = 'HERO_VIDEO',
  DISCOVER_TANZANIA_WONDERS = 'DISCOVER_TANZANIA_WONDERS',
  INVESTMENT_MEDIAS = 'INVESTMENT_MEDIAS',
  THINGS_TO_DO = 'THINGS_TO_DO',
  BOOKING_LANDING = 'BOOKING_LANDING',
  BECOME_A_PARTNER = 'BECOME_A_PARTNER',
  BUSINESS_LONGUE = 'BUSINESS_LONGUE',
  PARTNERS_FQA = 'PARTNERS_FQA',
  GENERAL_FACTS = 'GENERAL_FACTS',
  TRAVELER_LANDING = 'TRAVELER_LANDING',
  VISA_LANDING = 'VISA_LANDING',
  GETTING_HERE = 'GETTING_HERE',
  TRAVEL_INSURANCE = 'TRAVEL_INSURANCE',
  VISA_REQUIREMENTS = 'VISA_REQUIREMENTS',
  TOWN_AND_CITIES = 'TOWN_AND_CITIES',
}
export enum MenuCategory {
  PDF_MENU = 'PDF_MENU',
  IMAGE_MENU = 'IMAGE_MENU',
  FILL_IN_MENU = 'FILL_IN_MENU',
}
export enum WishlistType {
  ACTIVITY = 'ACTIVITY',
  ATTRACTION = 'ATTRACTION',
  EVENT = 'EVENT',
  TOUR_COMPANY = 'TOUR_COMPANY',
  SERVICE_PROVIDERS = 'SERVICE_PROVIDERS',
  TRANSPORT = 'TRANSPORT',
  CITIES = 'CITIES',
  ACCOMODATION = 'ACCOMODATION',
  FOOD_ESTABLISHMENT = 'FOOD_ESTABLISHMENT',
  TOUR_PACKAGE = 'TOUR_PACKAGE',
  TOUR_GUIDE = 'TOUR_GUIDE',
}
export enum ReviewCategory {
  ACTIVITY = 'ACTIVITY',
  ATTRACTION = 'ATTRACTION',
  TOUR_COMPANY = 'TOUR_COMPANY',
  TOUR_GUIDE = 'TOUR_GUIDE',
  ACCOMMODATION = 'ACCOMMODATION',
  SERVICE_PROVIDER = 'SERVICE_PROVIDER',
  TRANSPORT = 'TRANSPORT',
  FOOD = 'FOOD',
}
export enum InquiryCategory {
  TOUR_COMPANY = 'TOUR_COMPANY',
  TOUR_GUIDE = 'TOUR_GUIDE',
  SERVICE_PROVIDER = 'SERVICE_PROVIDER',
  // TRANSPORT = 'TRANSPORT',
}
export enum FoodCategory {
  RESTAURANT = 'RESTAURANT',
  CAFE = 'CAFE',
  FAST_FOOD = 'FAST_FOOD',
  BAR = 'BAR',
  CATERING = 'CATERING',
}
export enum InvestmentType {
  Franchise = 'FRANCHISE',
  Partnership = 'PARTNERSHIP',
  DirectOwnership = 'DIRECT_OWNERSHIP',
  PublicPrivatePartnership = 'PUBLIC_PRIVATE_PARTNERSHIP',
  JointVenture = 'JOINT_VENTURE',
  EcoConservation = 'ECO_CONSERVATION',
}

export enum RatingEnum {
  EXCELLENT = 'EXCELLENT',
  GOOD = 'GOOD',
  AVERAGE = 'AVERAGE',
  POOR = 'POOR',
  TERRIBLE = 'TERRIBLE',
}

export enum ComfortLevel {
  BUDGET = 'BUDGET',
  MID_RAGE = 'MID_RANGE',
  LUXURY = 'LUXURY',
  ULTRA_LUXURY = 'ULTRA_LUXURY',
}

export enum ProfessionalServices {
  CHEF = 'CHEF',
  PHOTOGRAPHER = 'PHOTOGRAPHER',
  CONSULTANT = 'CONSULTANT',
}

export enum Currency {
  TZS = 'TZS',
  USD = 'USD',
  EUR = 'EUR',
}

export enum ServiceType {
  DESTINATION_PORTAL = 'DESTINATION_PORTAL',
  BOOKING_ENGINE = 'BOOKING_ENGINE',
  PARTNER_PORTAL = 'PARTNER_PORTAL',
  MOBILE_APP = "MOBILE_APP"

}
export const yesNoOptions = [
  { name: 'YES', value: true },
  { name: 'NO', value: false },
];

// ---- NCC table and search types (shared/components/tables/data-table-pageable) ----

export interface PageableParam {
  itemsPerPage?: number;
  pageNumber?: number;
  sortBy?: string;
  sortDirection?: string;
  searchFields?: SearchFieldsDtoInput[];
}

export enum SearchCombinationType {
  AND = 'AND',
  OR = 'OR',
}

export interface SearchDataDtoInput {
  pageableParam: PageableParam;
  searchCombinationType?: SearchCombinationType;
  searchFields?: SearchFieldsDtoInput[];
}

export const initializedPageableParameter = {
  pageNumber: 1,
  itemsPerPage: 10,
  sortBy: 'id',
  sortDirection: 'DESC',
};

export interface Sort {
  orders: Order[];
}

export interface Pagination {
  pageNumber: number;
  pageSize: number;
  sort?: Sort;
}

export interface Order {
  direction?: string;
  property?: string;
}

export interface PageResult<T> {
  page: PageData;
  content?: T[];
  data?: T[];
  first?: boolean;
  hasContent?: boolean;
  hasNext?: boolean;
  hasPrevious?: boolean;
  last?: boolean;
  nextOrLastPageable?: Pagination;
  nextPageable?: Pagination;
  numberOfElements?: number;
  pageable?: Pagination;
  previousOrFirstPageable?: Pagination;
  previousPageable?: Pagination;
  size?: number;
  sort?: Sort;
  totalPages?: number;
}

export interface PageData {
  currentPageNumber?: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
  nextPageNumber?: number;
  numberOfPages?: number;
  number?: number;
  itemsPerPage?: number;
  pagesNumberArray?: number[];
  previousPageNumber?: number;
  totalElements?: number;
}

export interface BtnActions {
  id: string;
  title: string;
  permissions: string[];
  description?: string;
  icon?: string;
  iconType?: IconTypeEnum;
  customClass?: string;
  success?: boolean;
  loading?: boolean;
  danger?: boolean;
  showFunction?: (item: any) => boolean;
  children?: BtnActions[];
}
