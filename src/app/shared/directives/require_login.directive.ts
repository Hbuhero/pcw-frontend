import { Directive, HostListener, Input, inject } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { NotificationService } from '../../services/notification.service';

@Directive({
  selector: '[appRequireLogin]',
  standalone: false,
})
export class RequireLoginDirective {
  private authService = inject(AuthService);
  private notificationService = inject(NotificationService);

  @Input() loginMessage = 'Please login to continue';
  @Input() pendingFormData: any;

  @HostListener('click', ['$event'])
  onClick(event: Event) {
    if (!this.authService.alreadyLoggedIn()) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      this.notificationService.warning(this.loginMessage);
    }
  }
}
