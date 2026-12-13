import {Directive, Input, OnDestroy, OnInit, TemplateRef, ViewContainerRef, inject} from '@angular/core';
import {NgxPermissionsObject, NgxPermissionsService} from 'ngx-permissions';
import {Subscription} from 'rxjs';
import {environment} from '../../../environments/environment';

/** NCC's `*appHasPermission`: renders when any of the codes is granted; passes when the flag is off or no code is given. */
@Directive({selector: '[appHasPermission]', standalone: true})
export class HasPermissionDirective implements OnInit, OnDestroy {
  private readonly templateRef = inject(TemplateRef<unknown>);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly permissionsService = inject(NgxPermissionsService);

  private permissions: string | string[] | undefined = '';
  private rendered = false;
  private subscription?: Subscription;

  @Input() set appHasPermission(value: string | string[] | undefined) {
    this.permissions = value;
    this.updateView();
  }

  ngOnInit(): void {
    this.subscription = this.permissionsService.permissions$.subscribe(() => this.updateView());
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  private updateView(): void {
    const allowed = this.checkPermission();
    if (allowed && !this.rendered) {
      this.viewContainer.createEmbeddedView(this.templateRef);
      this.rendered = true;
    } else if (!allowed && this.rendered) {
      this.viewContainer.clear();
      this.rendered = false;
    }
  }

  private checkPermission(): boolean {
    if (!environment.ALLOW_PERMISSIONS || !this.permissions || this.permissions.length === 0) return true;
    const required = Array.isArray(this.permissions) ? this.permissions : [this.permissions];
    const granted: NgxPermissionsObject = this.permissionsService.getPermissions();
    return required.some(role => !!granted[role]);
  }
}
