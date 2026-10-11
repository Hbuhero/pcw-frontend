import {InternalUserTypeEnum} from '../../../../common/interfaces/global-interfaces';
import {UserRole} from '../../system-configurations/user-role/user-role.model';

export interface InternalUser {
  id?: string;
  uuid?: string;
  isActive?: boolean;
  createdAt?: Date;
  type?: InternalUserTypeEnum
}

export interface SystemUser {
  uuid?: string
  id?: string
  isActive?: boolean
  createdAt?: Date
  username?: string
  email?: string
  firstName?: string
  lastName?: string
  emailVerified?: boolean
  profilePhoto?: string
  phone?: string
  dateOfBirth?: string
  nationality?: string
  nidaNumber?: string
  passportNumber?: string
  residencyType?: string
  ageGroup?: string
  countyOfResidency?: string
  isLocked?: boolean
  userType?: InternalUserTypeEnum
  nidaAttachment?: string
  isStaff?: boolean
  role?: UserRole[]
  internalUser?: InternalUser
}

export enum GenderChoicesEnum {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
}

export function systemUserMapFunction(systemUser: SystemUser) {
  const fullName = [
    systemUser?.firstName,
    systemUser?.lastName,
  ]
    .filter(Boolean)
    .join(' ');


  return {
    ...systemUser,
    fullName,
    type: systemUser?.internalUser?.type?.replace(/_/g, ' '),
    modIsActive: systemUser?.isActive ? 'Active' : 'Inactive',
    actionButtons: {
      activate: !systemUser?.isActive,
      deactivate: systemUser?.isActive,
    },
  };
}
