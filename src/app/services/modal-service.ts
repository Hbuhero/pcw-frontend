import {inject, Injectable} from '@angular/core';
import {ConfirmService} from '../shared/ui/overlays/overlays.components';
import {Tone} from '../shared/ui/tone';

export interface ModalOptions {
  /** Kit icon name (components/core/Icon) or a Lucide name registered in ea-icon. */
  icon?: string;
  title?: string;
  description?: string;
  acceptLabel?: string;
  declineLabel?: string;
  theme?: 'confirmation' | 'delete' | 'verify';
}

const THEME_TONE: Record<NonNullable<ModalOptions['theme']>, Tone> = {
  confirmation: 'accent',
  verify: 'green',
  delete: 'rose',
};

/** Promise-based confirmation, rendered with the kit ConfirmationDialog. */
@Injectable({providedIn: 'root'})
export class DynamicModalServiceService {
  private readonly confirm = inject(ConfirmService);

  open(options: ModalOptions): Promise<boolean> {
    return this.confirm.ask({
      title: options.title || 'Are you sure?',
      message: options.description,
      icon: options.icon,
      tone: THEME_TONE[options.theme || 'confirmation'],
      confirmLabel: options.acceptLabel || 'Confirm',
      cancelLabel: options.declineLabel || 'Cancel',
    });
  }

  close(): void {
    this.confirm.settle(false);
  }
}
