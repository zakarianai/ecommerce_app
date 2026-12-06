import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';
import { getDemoProductImages } from '../../../../demo-data/mock-product-media';
import { Product } from '../../models/catalog.models';
import { ProductPricePipe } from '../../pipes/product-price.pipe';

@Component({
  imports: [ProductPricePipe, RouterLink],
  selector: 'app-product-card',
  standalone: true,
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css',
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);

  protected imageFor(product: Product): string {
    return getDemoProductImages(product)[0] ?? '';
  }
}
