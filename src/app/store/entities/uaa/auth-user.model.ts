import { BaseModel } from "../../../common/interfaces/data.interfaces";
import {AccountTypeEnum, ResponseObject} from "../../../common/interfaces/global-interfaces"
import {UserRole} from "../system-configurations/user-role/user-role.model";


export interface AuthUserProfile {
  uuid?:string;
  id?:string;
  isActive?:string;
  createdAt?:string;
  username?:string;
  email?:string;
  firstName?:string;
  lastName?:string;
  emailVerified?:boolean;
  profilePhoto?:string
  phone?:string;
  dateOfBirth?:string;
  nationality?:string;
  nidaNumber?:string;
  passportNumber?:string;
  residencyType?:ResidencyTypeEnum;
  ageGroup?:AgeGroupEnum;
  countyOfResidency?:string;
  isLocked?:boolean;
  userType?:AccountTypeEnum;
  nidaAttachment?:any;
  isStaff?:boolean;
  role?:UserRole[];

  // Additional
  fullName?:string;
}
export interface UpdateProfileInput {
  username?: string;
  profilePhoto?: string;
  phone?: string ;
  passportNumber?: string ;
  nidaNumber?: string ;
  lastName?: string ;
  firstName?: string ;
  email?: string ;
  dateOfBirth?: string;
  countyOfResidency?: string;
}


export enum ResidencyTypeEnum {
  RESIDENT='RESIDENT',
NON_RESIDENT='NON_RESIDENT',
}

export enum AgeGroupEnum {
  CHILD='CHILD',
  TEENAGER='TEENAGER',
  ADULT='ADULT',
}

export interface MinimumUserModel extends BaseModel {
  email?: string;
  firstName?: string;
  lastName?: string;
  profilePhoto?: string;
}
