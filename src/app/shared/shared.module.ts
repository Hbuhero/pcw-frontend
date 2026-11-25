import {NgModule} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule, ReactiveFormsModule} from '@angular/forms';
import {RouterLink, RouterLinkActive, RouterOutlet} from '@angular/router';
import {CdkCell, CdkHeaderCell, CdkHeaderRow, CdkRow, CdkTable} from '@angular/cdk/table';
import {DragDropModule} from '@angular/cdk/drag-drop';
import {TranslateModule} from '@ngx-translate/core';
import {NgxPermissionsAllowStubModule, NgxPermissionsModule, NgxPermissionsRestrictStubModule} from 'ngx-permissions';
import {NgApexchartsModule} from 'ng-apexcharts';
import {NgxMaskDirective, NgxMaskPipe} from 'ngx-mask';
import {QuillEditorComponent} from 'ngx-quill';
import {ImageCropperComponent} from 'ngx-image-cropper';

import {MaterialModule} from './material-module/material.module';
import {EA_UI} from './ui';
import {ImportExportPipes} from './pipes/import-export.pipe';
import {ImportExportDirectives} from './directives/import-export.directives';
import {ClickOutsideDirective} from './directives/click_outside.directive';
import {DynamicFormsImportExport} from './components/dynamic-forms-components/dynamic-forms-import-export';
import {FieldErrorPipe, FieldRequiredPipe} from './components/dynamic-forms-components/pipes/field-error.pipe';
import {RowActionsComponent} from './components/paginated-table/row-actions/row-actions.component';
import {TableToolbarComponent} from './components/paginated-table/table-toolbar/table-toolbar.component';

import {PaginatedDataTableComponent} from './components/paginated-table/paginated-data-table/paginated-data-table.component';
import {PaginatedDataTableConfigsComponent} from './components/paginated-table/paginated-data-table-configs/paginated-data-table-configs.component';
import {WithReusableTableComponent} from './with-reusable-table/with-reusable-table.component';
import {PdfViewerComponent} from './components/pdf-viewer/pdf-viewer.component';
import {ViewPdfInPopupComponent} from './components/view-pdf-in-popup/view-pdf-in-popup.component';
import {ExelViewerComponent} from './components/exel-viewer/exel-viewer.component';
import {ImageCropperModalComponent} from './components/image-cropper-modal/image-cropper-modal.component';
import {DragDropAttachmentComponent} from './components/drag-drop-attachment/drag-drop-attachment.component';
import {HorizontalVerticalStepperComponent} from './components/horizontal-vertical-stepper/horizontal-vertical-stepper.component';
import {ViewMapComponent} from './components/view-map/view-map.component';
import {RecoverPasswordComponent} from './components/uaa/recover-password/recover-password.component';
import {SessionTimeoutWarnDialogComponent} from './components/session-timeout-warn-dialog/session-timeout-warn-dialog.component';
import {PasswordStrengthBarComponent} from './components/password-strength-bar/password-strength-bar.component';
import {ReportsFilterComponent} from './components/reports-analytics/reports-filter/reports-filter.component';
import {ReusableAreaChartComponent} from './components/dashboards/reusable-area-chart/reusable-area-chart.component';
import {ReusableBarChartComponent} from './components/dashboards/reusable-bar-chart/reusable-bar-chart.component';
import {ReusableDonutChartComponent} from './components/dashboards/reusable-donut-chart/reusable-donut-chart.component';
import {ReusablePieChartComponent} from './components/dashboards/reusable-pie-chart/reusable-pie-chart.component';
import {HorizontalBarChartComponent} from './components/dashboards/horizontal-bar-chart/horizontal-bar-chart.component';
import {AccessibilityComponent} from './components/accessibility-components/accessibility/accessibility.component';
import {AccesibilityWidgetComponent} from './components/accesibility-widget/accesibility-widget.component';
import {HideImagesComponent} from './components/accessibility-components/hide-images.component';
import {DyslexiaFriendlyComponent} from './components/accessibility-components/dyslexia-friendly.component';
import {HighlightLinksComponent} from './components/accessibility-components/highlight.component';
import {PauseAnimationsComponent} from './components/accessibility-components/pause-animations.component';
import {TextAlignComponent} from './components/accessibility-components/text-align.component';
import {LineHeightComponent} from './components/accessibility-components/line-height.component';
import {ScreenMaskComponent} from './components/accessibility-components/screen-mask.component';
import {TextSpacingComponent} from './components/accessibility-components/text-spacing.component';
import {TextSizeComponent} from './components/accessibility-components/text-size.component';
import {SaturateComponent} from './components/accessibility-components/saturate.component';
import {ContrastComponent} from './components/accessibility-components/contrast.component';
import {ScreenReaderComponent} from './components/accessibility-components/screen-reader.component';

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

const PIPES = [
  SplitPipe, ValueIncludesPipe, ToFixedPipe, RoundPipe, ArrayToStringPipe, StrLimitPipe, StringWrappedInPipe,
  ReadDotPropertyPipe, ReplacePipe, CountPipe, LengthPipe, ObservablePipe, CamelToTitleCasePipe, StringBetweenPipe,
  TruncatePipe, SafeHtmlPipe, FormatNumberPipe, SearchPipe, DynamicPipe, SafeResourcePipe, IconTypePipe, PushPipe,
  ShortNumberPipe, CountingPipe, RemoveUnderScorePipe, RelativeTimePipe, StripHtmlPipe, SanitizePipe,
  FindFirstDefaultPipe, ExcludeFirstDefaultOrFirstPipe,
];

/** Kept infrastructure, re-skinned to the Portico Construction Works kit. Screens use shared/ui (EA_UI) directly. */
const declarations = [
  PaginatedDataTableComponent,
  RowActionsComponent,
  TableToolbarComponent,
  PaginatedDataTableConfigsComponent,
  WithReusableTableComponent,
  ViewPdfInPopupComponent,
  ExelViewerComponent,
  ImageCropperModalComponent,
  DragDropAttachmentComponent,
  HorizontalVerticalStepperComponent,
  ViewMapComponent,
  RecoverPasswordComponent,
  SessionTimeoutWarnDialogComponent,
  ReportsFilterComponent,
  ReusableAreaChartComponent,
  ReusableBarChartComponent,
  ReusableDonutChartComponent,
  ReusablePieChartComponent,
  HorizontalBarChartComponent,
  AccessibilityComponent,
  AccesibilityWidgetComponent,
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
    NgApexchartsModule,
    NgxPermissionsModule.forChild(),
    NgxPermissionsRestrictStubModule,
    PdfViewerComponent,
    TranslateModule,
    CdkTable,
    CdkHeaderCell,
    CdkCell,
    CdkHeaderRow,
    CdkRow,
    QuillEditorComponent,
    NgxMaskDirective,
    NgxMaskPipe,
    ImageCropperComponent,
    DragDropModule,
    ClickOutsideDirective,
    HideImagesComponent,
    DyslexiaFriendlyComponent,
    HighlightLinksComponent,
    PauseAnimationsComponent,
    TextAlignComponent,
    LineHeightComponent,
    ScreenMaskComponent,
    TextSpacingComponent,
    TextSizeComponent,
    SaturateComponent,
    ContrastComponent,
    ScreenReaderComponent,
    ...EA_UI,
    FieldErrorPipe,
    FieldRequiredPipe,
    PasswordStrengthBarComponent,
  ],
  exports: [
    ...declarations,
    ...EA_UI,
    FieldErrorPipe,
    FieldRequiredPipe,
    PasswordStrengthBarComponent,
    MaterialModule,
    NgxPermissionsModule,
    NgxPermissionsAllowStubModule,
    NgxPermissionsRestrictStubModule,
    FormsModule,
    ReactiveFormsModule,
    NgApexchartsModule,
    NgxMaskDirective,
    NgxMaskPipe,
    PdfViewerComponent,
  ],
})
export class SharedModule {}
