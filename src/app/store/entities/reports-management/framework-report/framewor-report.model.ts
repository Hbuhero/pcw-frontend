export interface FrameworkReportModel{
  id?: string
  frameworkNumber?: string
  manufacturerWithFramework?: string
  itemName?: string
  itemBrand?: string
  frameworkIsActive?: boolean
}

export function FrameworkMapFunction(frameworkReportModel: FrameworkReportModel): any {
  return {
    ...frameworkReportModel,
    isActive: frameworkReportModel?.frameworkIsActive ? "Yes" : "No"
  }

}
