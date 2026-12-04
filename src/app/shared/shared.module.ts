import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {CdkCell, CdkHeaderCell, CdkHeaderRow, CdkRow, CdkTable} from '@angular/cdk/table';
import {DragDropModule} from '@angular/cdk/drag-drop';
import {TranslateModule} from '@ngx-translate/core';
import {NgxPermissionsAllowStubModule, NgxPermissionsModule, NgxPermissionsRestrictStubModule} from 'ngx-permissions';
import {NgxMaskDirective, NgxMaskPipe} from 'ngx-mask';
import {QuillEditorComponent} from 'ngx-quill';

import {MaterialModule} from './material-module/material.module';
import {LoaderComponent} from './components/loader/loader.component';
import {NoDataComponent} from './components/no-data/no-data.component';
import {StatusChipComponent} from './components/status-chip/status-chip.component';
import {ProgressBarComponent} from './components/progress-bar/progress-bar.component';
import {EmptyDataComponent} from './components/empty-data/empty-data.component';
import {SaveAreaComponent} from './components/save-area/save-area.component';
import {ModalHeaderComponent} from './components/modal-header/modal-header.component';
import {SearchFieldComponent} from './components/search-field/search-field.component';
import {DataTableComponent} from './components/data-table/data-table.component';
import {ImportExportPipes} from './pipes/import-export.pipe';
import {ImportExportDirectives} from './directives/import-export.directives';
import {ClickOutsideDirective} from './directives/click_outside.directive';
import {DynamicFormsImportExport} from './components/dynamic-forms-components/dynamic-forms-import-export';
import {FieldErrorPipe, FieldRequiredPipe} from './components/dynamic-forms-components/pipes/field-error.pipe';
import {RowActionsComponent} from './components/paginated-table/row-actions/row-actions.component';
import {TableToolbarComponent} from './components/paginated-table/table-toolbar/table-toolbar.component';

import {PaginatedDataTableComponent} from './components/paginated-table/paginated-data-table/paginated-data-table.component';
import {PaginatedDataTableConfigsComponent} from './components/paginated-table/paginated-data-table-configs/paginated-data-table-configs.component';
import {SelectSearchComponent} from './components/select-search/select-search.component';
import {SelectSearchClearDirective} from './components/select-search/select-search-clear.directive';
import {SessionTimeoutWarnDialogComponent} from './components/session-timeout-warn-dialog/session-timeout-warn-dialog.component';

import {SplitPipe} from './pipes/split.pipe';
import {ValueIncludesPipe} from './pipes/value-includes.pipe';
import {ToFixedPipe} from './pipes/to-fixed.pipe';
import {RoundPipe} from './pipes/round.pipe';
import {ArrayToStringPipe} from './pipes/array-to-string.pipe';
import {StrLimitPipe} from './pipes/str-limit.pipe';
import {StringWrappedInPipe} from './pipes/string-wrapped-in.pipe';
import {ReadDotPropertyPipe} from './pipes/read-dot-property.pipe';
import {StringBetweenPipe} from './pipes/string-between.pipe';
import {SearchPipe} from './pipes/search.pipe';
import {DynamicPipe} from './pipes/dynamic.pipe';
import {FormatNumberPipe} from './pipes/format-number.pipe';
import {SafeResourcePipe} from './pipes/safe-resource.pipe';
import {IconTypePipe} from './pipes/icon-type.pipe';
import {TruncatePipe} from './pipes/truncate.pipe';
import {PushPipe} from './pipes/push.pipe';
import {ShortNumberPipe} from './pipes/short-number.pipe';
import {CamelToTitleCasePipe} from './pipes/camel-to-title-case.pipe';
import {CountingPipe} from './pipes/counting.pipe';
import {ObservablePipe} from './pipes/observable.pipe';
import {LengthPipe} from './pipes/length.pipe';
import {CountPipe} from './pipes/count.pipe';
import {ReplacePipe} from './pipes/replace.pipe';
import {RemoveUnderScorePipe} from './pipes/remove-underscore.pipe';
import {StripHtmlPipe} from './pipes/strip-html.pipe';
import {SafeHtmlPipe} from './pipes/safe-html.pipe';
import {RelativeTimePipe} from './pipes/relative-time.pipe';
import {SanitizePipe} from './pipes/sanitize.pipe';
import {FindFirstDefaultPipe} from './pipes/find-first-default.pipe';
import {ExcludeFirstDefaultOrFirstPipe} from './pipes/exclude-first-default-or-first.pipe';
import {CamelCaseSpacePipe} from './pipes/camel-case-space.pipe';
import {DataTablePageableComponent} from './components/tables/data-table-pageable/data-table-pageable.component';
import {TableRowDetailsDialogComponent} from './components/tables/table-row-details-dialog/table-row-details-dialog.component';
import {MainLayoutComponent} from './components/app-layout/main-layout/main-layout.component';
import {SideBarComponent} from './components/app-layout/side-bar/side-bar.component';
import {SharedLayoutComponent} from './components/app-layout/shared-layout/shared-layout.component';
import {TopBannerComponent} from './components/app-layout/shared-layout/topbanner/top-banner.component';
import {NotificationListComponent} from './components/app-layout/main-layout/notification-list/notification-list.component';
import {UserAvatarComponent} from './components/user-avatar/user-avatar.component';
import {StarRatingComponent} from './components/dynamic-forms-components/star-rating/star-rating.component';

const PIPES = [
  SplitPipe, ValueIncludesPipe, ToFixedPipe, RoundPipe, ArrayToStringPipe, StrLimitPipe, StringWrappedInPipe,
  ReadDotPropertyPipe, ReplacePipe, CountPipe, LengthPipe, ObservablePipe, CamelToTitleCasePipe, StringBetweenPipe,
  TruncatePipe, SafeHtmlPipe, FormatNumberPipe, SearchPipe, DynamicPipe, SafeResourcePipe, IconTypePipe, PushPipe,
  ShortNumberPipe, CountingPipe, RemoveUnderScorePipe, RelativeTimePipe, StripHtmlPipe, SanitizePipe,
  FindFirstDefaultPipe, ExcludeFirstDefaultOrFirstPipe, CamelCaseSpacePipe,
];

/** NCC's standalone building blocks, available to every component that imports SharedModule. */
const COMPONENTS = [
  LoaderComponent, NoDataComponent, StatusChipComponent, ProgressBarComponent, EmptyDataComponent, SaveAreaComponent, ModalHeaderComponent,
  SearchFieldComponent, DataTableComponent, UserAvatarComponent,
];

/** Kept infrastructure (NCC's dynamic forms and paginated table), declared here and shared with the app. */
const declarations = [
  MainLayoutComponent,
  SideBarComponent,
  SharedLayoutComponent,
  TopBannerComponent,
  NotificationListComponent,
  DataTablePageableComponent,
  TableRowDetailsDialogComponent,
  StarRatingComponent,
  PaginatedDataTableComponent,
  RowActionsComponent,
  TableToolbarComponent,
  PaginatedDataTableConfigsComponent,
  SessionTimeoutWarnDialogComponent,
  ...DynamicFormsImportExport,
  ...ImportExportPipes,
  ...ImportExportDirectives,
  ...PIPES,
];

@NgModule({
  declarations: [...declarations],
  imports: [
    CommonModule,
    MaterialModule,
    RouterOutlet,
    RouterLinkActive,
    RouterLink,
    FormsModule,
    ReactiveFormsModule,
    NgxPermissionsModule.forChild(),
    NgxPermissionsRestrictStubModule,
    TranslateModule,
    CdkTable,
    CdkHeaderCell,
    CdkCell,
    CdkHeaderRow,
    CdkRow,
    QuillEditorComponent,
    NgxMaskDirective,
    NgxMaskPipe,
    DragDropModule,
    ClickOutsideDirective,
    ...COMPONENTS,
    FieldErrorPipe,
    FieldRequiredPipe,
    SelectSearchComponent,
    SelectSearchClearDirective,
  ],
  exports: [
    SelectSearchComponent,
    SelectSearchClearDirective,
    ...declarations,
    ...COMPONENTS,
    FieldErrorPipe,
    FieldRequiredPipe,
    MaterialModule,
    TranslateModule,
    NgxPermissionsModule,
    NgxPermissionsAllowStubModule,
    NgxPermissionsRestrictStubModule,
    FormsModule,
    ReactiveFormsModule,
    NgxMaskDirective,
    NgxMaskPipe,
  ],
})
export class SharedModule {}
