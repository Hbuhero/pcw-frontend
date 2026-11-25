/**
 * Reusable Angular starter components. Adapt component styles and behavior to the Portico contract.
 * Import EA_UI into a standalone component, or individual components as needed.
 */
import {IconComponent} from './core/icon.component';
import {DecimalHoursFieldComponent, EntityPickerComponent} from './forms/phase-fields.components';
import {
  AvatarComponent, GlassCardComponent, KickerComponent, ProgressBarComponent, SparklineComponent, StatusChipComponent,
} from './core/core.components';
import {
  BackButtonComponent, ButtonComponent, IconButtonComponent, SaveAreaComponent, SegmentedComponent, SystemButtonComponent,
} from './actions/actions.components';
import {
  CheckboxComponent, ChipGroupComponent, InputComponent, RadioGroupComponent, SearchFieldComponent, SelectComponent,
  TextareaComponent,
} from './forms/forms.components';
import {LoaderComponent, SpinnerComponent} from './feedback/loader.component';
import {AttentionBannerComponent, EmptyDataComponent, NoDataComponent} from './feedback/feedback.components';
import {
  ArrivalCurveComponent, CounterCardComponent, GaugeComponent, KpiTileComponent, SplitDonutComponent,
} from './data/charts.components';
import {
  ConfigListComponent, DataTableComponent, FeedListComponent, LeagueTableComponent, PermissionMatrixComponent,
} from './data/lists.components';
import {
  ConfirmationDialogComponent, ConfirmHostComponent, DialogComponent, DrawerComponent, DrawerRowComponent,
  ModalHeaderComponent,
} from './overlays/overlays.components';
import {
  PageHeaderComponent, RoleSwitcherComponent, ScopeCrumbsComponent, SidebarComponent, ThemeToggleComponent,
  TopBarComponent,
} from './navigation/navigation.components';

export * from './tone';
export * from './core/icon.component';
export * from './core/core.components';
export * from './actions/actions.components';
export * from './forms/field';
export * from './forms/forms.components';
export * from './forms/phase-fields.components';
export * from './feedback/loader.component';
export * from './feedback/feedback.components';
export * from './data/charts.components';
export * from './data/lists.components';
export * from './overlays/overlays.components';
export * from './navigation/navigation.components';

export const EA_UI = [
  IconComponent, KickerComponent, GlassCardComponent, AvatarComponent, StatusChipComponent, ProgressBarComponent,
  SparklineComponent,
  ButtonComponent, IconButtonComponent, BackButtonComponent, SaveAreaComponent, SystemButtonComponent, SegmentedComponent,
  InputComponent, SelectComponent, TextareaComponent, CheckboxComponent, RadioGroupComponent, ChipGroupComponent,
  SearchFieldComponent, DecimalHoursFieldComponent, EntityPickerComponent,
  AttentionBannerComponent, EmptyDataComponent, NoDataComponent, LoaderComponent, SpinnerComponent,
  KpiTileComponent, CounterCardComponent, GaugeComponent, SplitDonutComponent, ArrivalCurveComponent,
  DataTableComponent, LeagueTableComponent, ConfigListComponent, PermissionMatrixComponent, FeedListComponent,
  ModalHeaderComponent, DrawerComponent, DrawerRowComponent, DialogComponent, ConfirmationDialogComponent,
  ConfirmHostComponent,
  SidebarComponent, TopBarComponent, ScopeCrumbsComponent, RoleSwitcherComponent, ThemeToggleComponent,
  PageHeaderComponent,
] as const;

export * from './core/presentation.components';
export * from './core/workspace-layout.component';
export * from './forms/validation-summary.component';
export * from './navigation/tabs.component';
export * from './data/work-item-accordion.component';
