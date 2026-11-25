import { TypingAnimationDirective } from './typing-animation.directive';
import {ElementRef} from '@angular/core';

describe('TypingAnimationDirective', () => {
  it('should create an instance', () => {
    const directive = new TypingAnimationDirective(new ElementRef(document.createElement('span')));
    expect(directive).toBeTruthy();
  });
});
