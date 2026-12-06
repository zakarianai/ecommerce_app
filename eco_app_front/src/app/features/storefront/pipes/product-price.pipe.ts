import { Pipe, PipeTransform } from '@angular/core';

const productPriceFormatter = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
});

@Pipe({
  name: 'productPrice',
  standalone: true,
})
export class ProductPricePipe implements PipeTransform {
  transform(value: number): string {
    return productPriceFormatter.format(value);
  }
}
