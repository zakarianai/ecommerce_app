import { Component, input, OnChanges, signal } from '@angular/core';

@Component({
  selector: 'app-product-gallery',
  standalone: true,
  templateUrl: './product-gallery.component.html',
  styleUrl: './product-gallery.component.css',
})
export class ProductGalleryComponent implements OnChanges {
  readonly productName = input.required<string>();
  readonly images = input<readonly string[]>([]);
  protected readonly activeImageIndex = signal(0);

  ngOnChanges(): void {
    this.activeImageIndex.set(0);
  }

  protected selectImage(index: number): void {
    this.activeImageIndex.set(index);
  }
}
