import { Component, input } from '@angular/core';
import { Product } from '../../models/catalog.models';
import { ProductCardComponent } from '../product-card/product-card.component';

@Component({
  imports: [ProductCardComponent],
  selector: 'app-product-grid',
  standalone: true,
  templateUrl: './product-grid.component.html',
  styleUrl: './product-grid.component.css',
})
export class ProductGridComponent {
  readonly products = input.required<readonly Product[]>();
}
