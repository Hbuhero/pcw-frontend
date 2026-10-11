export interface SystemUserRole {
  id?: string;
    uuid?: string;
  uniqueId?: string;
  name?: string;
  code?: string;
  description?: string;
  createdAt?: string;
  isSystem?:Boolean;
  permissions?: Permission[];
}

export interface Permission {
  id?: string;
  uuid?:string;
  uniqueId?: string;
  permissionName?: string;
  permissionCode?: string;
  permissionCreateddate?: string;
}


export interface SystemUserRoleFiltering {
  id: string;
  uuid: string;
  name: string;
  description: string;
  permissions: Permission[];
  isSuperAdmin: boolean;
}


