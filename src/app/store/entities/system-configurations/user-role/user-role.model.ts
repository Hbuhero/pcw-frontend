import {AuthUserProfile} from "../../uaa/auth-user.model";

export interface UserRole {
  id?: string;
  uuid?: string;
  code?: string;
  name?: string;
  description?: string;
  isSystem?: boolean;
  permissions?: Permission[]
}

export interface Permission {
  id?: string;
  uuid?: string;
  code?: string;
  service?: string;
  resource?: string;
  action?: string;
  description?: string;
}


export interface PrefLanguage {
  id?: string;
  uniqueId?: string;
  isActive?: boolean;
  createdAt?: string;
  langCode?: string;
  langName?: string;
}


export interface UserProfileModel extends AuthUserProfile {

}



