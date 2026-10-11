import { UserProfileModel, UserRole } from "../../store/entities/system-configurations/user-role/user-role.model";

export const ADMIN_ROLE_KEYWORDS = ['ADMIN', 'ADMINISTRATOR'];

export function getPrimaryRole(user: UserProfileModel): UserRole | null {
    return user?.role?.[0] ?? null;
}

export function isAdminRole(user: UserProfileModel): boolean {
    const role = getPrimaryRole(user);
    return [role?.code, role?.name]
        .filter((identifier) => !!identifier)
        .flatMap((identifier) => identifier.toUpperCase().split(/[^A-Z]+/))
        .some((word) => ADMIN_ROLE_KEYWORDS.includes(word));
}

export function getAllPermissionCodes(user: UserProfileModel): string[] {
    const codes = (user?.role ?? [])
        .flatMap((role) => role?.permissions ?? [])
        .map((perm) => perm?.code)
        .filter((code): code is string => !!code);

    return Array.from(new Set(codes));
}

export function hasStaffRole(user: UserProfileModel): boolean {
    return (user?.role ?? []).some((role) => {
        const code = role?.code?.trim().toUpperCase() ?? '';
        return code.startsWith('TTB_');
    });
}

export function hasPermissions(user: UserProfileModel, codes: string[], requireAll = true): boolean {
    const permissionCodes = getAllPermissionCodes(user);
    if (!permissionCodes.length) return false;

    if (requireAll) {
        return codes.every((code) => permissionCodes.includes(code));
    } else {
        return codes.some((code) => permissionCodes.includes(code));
    }
}