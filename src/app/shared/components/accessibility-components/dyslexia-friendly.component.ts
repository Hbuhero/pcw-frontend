// dyslexia-friendly.component.ts

import {DOCUMENT, NgClass, NgIf} from "@angular/common";
import {Component, inject, OnDestroy, OnInit, Renderer2} from "@angular/core";
import {Subject} from "rxjs";
import {takeUntil} from "rxjs/operators";
import {AccessibilityService} from "./services/accessibility.service";

@Component({
  selector: "conf-dyslexia-friendly",
  standalone: true,
  template: `
    <button
      (click)="nextState()"
      [ngClass]="{ 'in-use': currentState !== 0 }"
      [attr.aria-label]="getAriaLabel()"
      [attr.aria-pressed]="currentState !== 0"
      aria-live="polite"
      class="feature-item-button"
    >

      <div class="icon active active-check" *ngIf="currentState !== 0">
        <svg
          width="17px"
          height="13px"
          viewBox="0 0 17 13"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          xmlns:xlink="http://www.w3.org/1999/xlink"
        >
          <g
            id="Page-1"
            stroke="none"
            stroke-width="1"
            fill="none"
            fill-rule="evenodd"
          >
            <g
              id="Different-States"
              transform="translate(-1004.000000, -279.000000)"
              fill="var(--accent-on)"
            >
              <g
                id="Group-28-Copy-12"
                transform="translate(592.000000, 224.000000)"
              >
                <g id="Group-56" transform="translate(98.000000, 20.000000)">
                  <g
                    id="Group-3-Copy-7"
                    transform="translate(296.000000, 16.000000)"
                  >
                    <path
                      d="M34.5748969,22.1199038 L25.4067007,31.2161926 C24.8673951,31.7554982 24.004506,31.7914519 23.4292466,31.2521463 L18.5754957,26.8298399 C18.0002363,26.2905342 17.9642826,25.3916914 18.4676346,24.8164321 C19.0069402,24.2411727 19.905783,24.205219 20.4810424,24.7445246 L24.3280894,28.2679883 L32.5255354,20.0705423 C33.1007948,19.4952829 33.9996376,19.4952829 34.5748969,20.0705423 C35.1501563,20.6458016 35.1501563,21.5446444 34.5748969,22.1199038 Z"
                      id="Path"
                    ></path>
                  </g>
                </g>
              </g>
            </g>
          </g>
        </svg>
      </div>

      <span class="feature-icon">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2L3 22h2.5L7 17h10l1.5 5h2.5L12 2zm-2.5 13L12 7l2.5 8h-5z"/>
        </svg>
      </span>

      <span class="feature-label">{{ getDisplayLabel() }}</span>

    </button>
  `,
  imports: [NgIf, NgClass],
  styles: [`
    :host {
        display: contents;
    }
    .feature-item-button {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        height: 100%;
        padding: 12px 8px;
        text-align: center;
        /* Default background and border for single-state components */
        background-color: var(--glass-2);
        border: 1px solid var(--glass-border);
        border-radius: var(--r-nav);
        color: var(--text-1);
        cursor: pointer;
        transition: all 0.2s ease-in-out;
        font-family: inherit;
    }
    .feature-item-button:hover {
        transform: translateY(-2px);
        box-shadow: none;
        border-color: var(--accent);
    }
    .feature-item-button.active {
        color: var(--accent);
        border-color: var(--accent);
    }
    .active-tick {
        position: absolute; top: 5px; right: 5px; color: var(--green);
    }
    .active-tick svg {
        width: 20px; height: 20px;
    }
    .feature-icon {
        margin-bottom: 8px;
        color: var(--text-3);
    }
    .feature-item-button.active .feature-icon {
        color: var(--accent);
    }
    .feature-icon svg {
        width: 28px; height: 28px;
    }
    .feature-label {
        font-size: 13px; font-weight: 600; line-height: 1.3;
    }
    .state-indicators {
        position: absolute; bottom: 8px; display: flex; gap: 5px; justify-content: center;
    }
    .state-dot {
        width: 7px; height: 7px; border-radius: var(--r-pill); background-color: rgba(0, 0, 0, 0.2);
        transition: all 0.2s ease;
    }
    .state-dot.is-active {
        background-color: var(--accent); transform: scale(1.1);
    }
  `]
})
export class DyslexiaFriendlyComponent implements OnInit, OnDestroy {
  private document = inject(DOCUMENT);
  private renderer = inject(Renderer2);
  private accessibilityService = inject(AccessibilityService);
  private destroy$ = new Subject<void>();

  public currentState = 0;
  public readonly states = ["Dyslexia Friendly", "Font Applied"];
  private _styleElement: HTMLStyleElement | null = null;

  ngOnInit(): void {
    this.accessibilityService.reset$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.resetToDefault());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this._cleanupFeature();
  }

  public nextState(): void {
    this.currentState = (this.currentState + 1) % this.states.length;
    this._runStateLogic();
  }

  private resetToDefault(): void {
    if (this.currentState !== 0) {
      this.currentState = 0;
      this._runStateLogic();
    }
  }

  public getDisplayLabel(): string {
    return this.states[this.currentState];
  }

  public getAriaLabel(): string {
    const nextStateName = this.states[(this.currentState + 1) % this.states.length];
    return `Dyslexia Friendly feature. Current state: ${this.states[this.currentState]}. Click to change to ${nextStateName}.`;
  }

  private _cleanupFeature(): void {
    this._styleElement?.remove();
    this._styleElement = null;
  }

  private _runStateLogic(): void {
    this._cleanupFeature();

    if (this.currentState === 0) {
      return;
    }

    const css = `
      @font-face {
        font-family: 'OpenDyslexic';
        src: url('https://cdn.jsdelivr.net/npm/opendyslexic@2.0.7/build/fonts/OpenDyslexic-Regular.otf') format('opentype');
        font-weight: normal;
        font-style: normal;
      }
      body *:not(#ega-accessibility-widget):not(#ega-accessibility-widget *) {
        font-family: 'OpenDyslexic', sans-serif !important;
      }
    `;

    this._styleElement = this.renderer.createElement('style');

    if (this._styleElement) {
      this._styleElement.textContent = css;
      this.renderer.appendChild(this.document.head, this._styleElement);
    }
  }
}
