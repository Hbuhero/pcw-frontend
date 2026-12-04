import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { FieldConfig } from '../field.interface';

@Component({
  selector: 'app-star-rating',
  templateUrl: './star-rating.component.html',
  styleUrl: './star-rating.component.scss',
  standalone: false,
})
export class StarRatingComponent implements OnInit {
  @Input() field?: FieldConfig;
  @Input() group?: UntypedFormGroup;
  @Input() rating?: number | string;
  @Input() readonly = false;
  @Input() maxStars = 5;

  stars: number[] = [];

  ngOnInit(): void {
    this.maxStars = this.field?.maxInput ? Number(this.field.maxInput) : this.maxStars;
    this.stars = Array.from({ length: this.maxStars }, (_, index) => index + 1);
  }

  get currentRating(): number {
    if (this.readonly) {
      return Number(this.rating) || 0;
    }

    const value = this.group?.get(this.field?.key ?? '')?.value;
    return Number(value) || 0;
  }

  isFilled(star: number): boolean {
    return star <= this.currentRating;
  }

  setRating(star: number): void {
    if (this.readonly || !this.group || !this.field?.key) {
      return;
    }

    this.group.get(this.field.key)?.setValue(star);
    this.group.get(this.field.key)?.markAsTouched();
  }
}
