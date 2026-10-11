import {Injectable, signal} from '@angular/core';
import {NavModule} from '../../shared/ui';

/**
 * Sidebar navigation for the eAttendance shell. Empty until a module registers itself, so
 * module teams own their own nav: register a module (plus routes under /) and the shell shows
 * it. Nothing is hardcoded here — no demo entries.
 */
@Injectable({providedIn: 'root'})
export class EaNavigationService {
  readonly modules = signal<NavModule[]>([]);

  /** Replace the whole sidebar with these modules. */
  setModules(modules: NavModule[]): void {
    this.modules.set(modules);
  }

  /** Add or update one module keyed on its `key` (e.g. from a routed feature module). */
  registerModule(module: NavModule): void {
    this.modules.update(current => {
      const index = current.findIndex(m => m.key === module.key);
      if (index === -1) return [...current, module];
      const next = current.slice();
      next[index] = module;
      return next;
    });
  }
}