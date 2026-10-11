import {ProcessTypeEnum} from "../../../../common/interfaces/global-interfaces";
import {designationFields, roleFields} from "./system-user.graphql";

export interface SystemUser {
  id?: string
  uuid?: string
  firstName?: string
  middleName?: string
  lastName?: string
  email?: string
  phoneNumber?: string
  profileType?: string
  profileDesignation?: any;
  profileRole?: any;
  profileIsActive?: boolean;
  profileIsHandover?: boolean;
  profileCreatedDate?: string
}
