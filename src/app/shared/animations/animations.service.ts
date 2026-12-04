import {animate, style, transition, trigger} from '@angular/animations';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AnimationsService {
  constructor() {}

  private static routeAnimationType: RouteAnimationType = 'ALL';

  static isRouteAnimationsType(type: RouteAnimationType) {
    return AnimationsService.routeAnimationType === type;
  }

  updateRouteAnimationType(
      pageAnimations: boolean,
      elementsAnimations: boolean
  ) {
    AnimationsService.routeAnimationType =
        pageAnimations && elementsAnimations
            ? 'ALL'
            : pageAnimations
                ? 'PAGE'
                : elementsAnimations
                    ? 'ELEMENTS'
                    : 'NONE';
  }
}

export type RouteAnimationType = 'ALL' | 'PAGE' | 'ELEMENTS' | 'NONE';

export let fadeTable = trigger('fadeTable', [
  transition(':enter', [
    style({ opacity: 0.8, transform: 'translateX(10px)' }),
    animate('500ms', style({ opacity: 1, transform: 'translateX(0)' })),
  ]),
]);
