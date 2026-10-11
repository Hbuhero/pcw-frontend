import { Directive, ElementRef, Input, OnInit, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';

@Directive({
  selector: '[appTypingAnimation]',
  standalone: false
})
export class TypingAnimationDirective implements OnInit, OnDestroy, OnChanges {
  @Input() typingSpeed: number = 50;
  @Input() eraseDelay: number = 2000;
  @Input() loop: boolean = true;
  @Input() text: string = '';
  @Input() preserveHtml: boolean = false;

  private intervalId: any;
  private eraseIntervalId: any;
  private currentIndex = 0;
  private isErasing = false;
  private plainText: string = '';

  constructor(private el: ElementRef) {}

  ngOnInit(): void {
    if (this.text) {
      this.startAnimation();
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['text'] && changes['text'].currentValue) {
      this.stopAnimation();
      this.text = changes['text'].currentValue;
      this.startAnimation();
    }
  }

  ngOnDestroy(): void {
    this.stopAnimation();
  }

  private startAnimation(): void {
    // Strip HTML to plain text for typing (e.g., remove <pre> tags)
    this.plainText = this.stripHtml(this.text);
    this.el.nativeElement.textContent = '';
    this.currentIndex = 0;
    this.isErasing = false;
    this.type();
  }

  private type(): void {
    this.intervalId = setInterval(() => {
      if (!this.isErasing) {
        if (this.currentIndex < this.plainText.length) {
          // CRITICAL FIX: Remove cursor first to avoid bleed
          this.removeCursor();
          // Append char to plain text
          this.el.nativeElement.textContent += this.plainText.charAt(this.currentIndex++);
          this.addCursor();
        } else {
          clearInterval(this.intervalId);
          // Optional: Restore full HTML at end
          if (this.preserveHtml) {
            this.el.nativeElement.innerHTML = this.text;
            this.removeCursor(); // Clean up
          }
          if (this.loop) {
            setTimeout(() => this.erase(), this.eraseDelay);
          }
        }
      }
    }, this.typingSpeed);
  }

  private erase(): void {
    this.isErasing = true;
    this.eraseIntervalId = setInterval(() => {
      if (this.currentIndex > 0) {
        this.removeCursor();
        this.el.nativeElement.textContent = this.plainText.substring(0, --this.currentIndex);
        this.addCursor();
      } else {
        clearInterval(this.eraseIntervalId);
        this.isErasing = false;
        if (this.preserveHtml) {
          this.el.nativeElement.innerHTML = ''; // Reset for re-type
        }
        this.type();
      }
    }, this.typingSpeed / 2);
  }

  private addCursor(): void {
    const cursor = document.createElement('span');
    cursor.textContent = '|';
    cursor.classList.add('cursor');
    this.el.nativeElement.appendChild(cursor);
  }

  private removeCursor(): void {
    const existingCursor = this.el.nativeElement.querySelector('.cursor');
    if (existingCursor) {
      existingCursor.remove();
    }
  }

  // Simple HTML stripper (for basic tags; use DOMParser for complex)
  private stripHtml(html: string): string {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  private stopAnimation(): void {
    if (this.intervalId) clearInterval(this.intervalId);
    if (this.eraseIntervalId) clearInterval(this.eraseIntervalId);
    this.removeCursor();
  }
}
