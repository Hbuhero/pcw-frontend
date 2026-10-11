export interface UserManagementDashboard{
  userManagement?: {
    totalUsers?: number
    totalManufacturers?: number
    totalMemberstateUsers?: number
    totalActiveUsers?: number
    totalInactiveUsers?: number
  }
  userTypeRegistrationPerYearDistribution?: {
    year?: number
    userTypeDistribution?: {
      userType?: string
      count?: number
    }[]
  }[]
  loginFrequency?: {
    year?: number
    count?: number
  }
}
