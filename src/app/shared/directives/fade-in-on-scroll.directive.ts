import { Directive, ElementRef, HostBinding, Input, OnInit } from '@angular/core';

@Directive({
  selector: '[fadeInOnScroll]',
  standalone:false,
})
export class FadeInOnScrollDirective implements OnInit {
  @HostBinding('class.opacity-0 translate-y-6 scale-95') hidden = true;

  constructor(private el: ElementRef) {}

  ngOnInit() {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            this.el.nativeElement.classList.add('opacity-100', 'translate-y-0', 'scale-100');
            this.el.nativeElement.classList.remove('opacity-0', 'translate-y-6', 'scale-95');
            observer.unobserve(this.el.nativeElement);
          }
        });
      },
      { threshold: 0.2 }
    );
    observer.observe(this.el.nativeElement);
  }
}
