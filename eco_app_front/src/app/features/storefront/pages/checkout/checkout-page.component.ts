import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, finalize, forkJoin, map, of } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { AddressService } from '../../data-access/address.service';
import { CartService } from '../../data-access/cart.service';
import { ProductService } from '../../data-access/product.service';
import { Address, AddressRequest, Cart, CartItem } from '../../models/checkout.models';
import { Product } from '../../models/catalog.models';
import { ProductPricePipe } from '../../pipes/product-price.pipe';
import { commerceErrorMessage, isNotFoundError } from '../../utils/commerce-error';
import { DEMO_MODE_ENABLED } from '../../../../core/demo/demo-mode.token';

type CheckoutStep = 1 | 2 | 3 | 4;
type AddressField =
  | 'label'
  | 'recipientName'
  | 'phoneNumber'
  | 'addressLine1'
  | 'addressLine2'
  | 'city'
  | 'region'
  | 'postalCode'
  | 'countryCode';

interface StockCheck {
  itemId: string;
  message: string | null;
}

@Component({
  imports: [
    ErrorStateComponent,
    LoadingComponent,
    ProductPricePipe,
    ReactiveFormsModule,
    RouterLink,
  ],
  selector: 'app-checkout-page',
  standalone: true,
  templateUrl: './checkout-page.component.html',
  styleUrl: './checkout-page.component.css',
})
export class CheckoutPageComponent implements OnInit {
  protected readonly demoMode = inject(DEMO_MODE_ENABLED);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly cart = signal<Cart | null>(null);
  protected readonly addresses = signal<Address[]>([]);
  protected readonly selectedAddressId = signal<string | null>(null);
  protected readonly creatingAddress = signal(false);
  protected readonly savingAddress = signal(false);
  protected readonly addressError = signal<string | null>(null);
  protected readonly addressSuccess = signal<string | null>(null);
  protected readonly step = signal<CheckoutStep>(1);
  protected readonly stockVerified = signal(false);
  protected readonly stockValid = signal(false);
  protected readonly stockChecks = signal<StockCheck[]>([]);
  protected readonly stockCheckError = signal<string | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Checkout indisponible',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  protected readonly selectedAddress = computed(
    () => this.addresses().find((address) => address.id === this.selectedAddressId()) ?? null,
  );
  protected readonly canContinueAddress = computed(
    () =>
      this.selectedAddressId() !== null &&
      this.stockVerified() &&
      this.stockValid() &&
      !this.savingAddress(),
  );
  protected readonly steps: readonly { id: CheckoutStep; label: string }[] = [
    { id: 1, label: 'Adresse' },
    { id: 2, label: 'Livraison' },
    { id: 3, label: 'Récapitulatif' },
    { id: 4, label: 'Paiement' },
  ];
  readonly addressForm = new FormGroup({
    label: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(80)],
    }),
    recipientName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),
    phoneNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(32)],
    }),
    addressLine1: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(255)],
    }),
    addressLine2: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(255)],
    }),
    city: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(120)],
    }),
    region: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(120)],
    }),
    postalCode: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(32)],
    }),
    countryCode: new FormControl('FR', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(2),
        Validators.pattern(/^[a-zA-Z]{2}$/),
      ],
    }),
    defaultAddress: new FormControl(false, { nonNullable: true }),
  });
  private readonly addressService = inject(AddressService);
  private readonly cartService = inject(CartService);
  private readonly productService = inject(ProductService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadCheckout();
  }

  protected loadCheckout(): void {
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      cart: this.cartService.getCart(),
      addresses: this.addressService.getAddresses(),
    })
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ cart, addresses }) => {
          this.cart.set(cart);
          this.addresses.set(addresses);
          const preferredAddress =
            addresses.find((address) => address.defaultAddress) ?? addresses[0];
          this.selectedAddressId.set(preferredAddress?.id ?? null);
          this.creatingAddress.set(addresses.length === 0);
          this.checkStock(cart.items);
        },
        error: (error: unknown) =>
          this.loadError.set(
            commerceErrorMessage(error, 'Impossible de préparer le checkout. Réessayez.'),
          ),
      });
  }

  protected selectAddress(event: Event): void {
    const addressId = (event.target as HTMLSelectElement).value;
    this.selectedAddressId.set(addressId || null);
    this.creatingAddress.set(false);
    this.addressError.set(null);
    this.addressSuccess.set(null);
  }

  protected startNewAddress(): void {
    this.selectedAddressId.set(null);
    this.creatingAddress.set(true);
    this.addressError.set(null);
    this.addressSuccess.set(null);
    this.addressForm.reset({
      label: '',
      recipientName: '',
      phoneNumber: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      region: '',
      postalCode: '',
      countryCode: 'FR',
      defaultAddress: false,
    });
  }

  protected useSavedAddress(): void {
    const preferredAddress =
      this.addresses().find((address) => address.defaultAddress) ?? this.addresses()[0];
    this.selectedAddressId.set(preferredAddress?.id ?? null);
    this.creatingAddress.set(false);
    this.addressError.set(null);
    this.addressSuccess.set(null);
  }

  protected saveAddress(): void {
    this.addressForm.markAllAsTouched();
    if (this.addressForm.invalid || this.savingAddress()) {
      return;
    }

    this.savingAddress.set(true);
    this.addressError.set(null);
    this.addressSuccess.set(null);
    const request: AddressRequest = {
      ...this.addressForm.getRawValue(),
      countryCode: this.addressForm.controls.countryCode.value.trim().toUpperCase(),
    };

    this.addressService
      .createAddress(request)
      .pipe(
        finalize(() => this.savingAddress.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (address) => {
          this.addresses.update((addresses) => [...addresses, address]);
          this.selectedAddressId.set(address.id);
          this.creatingAddress.set(false);
          this.addressSuccess.set('Adresse enregistrée et sélectionnée.');
        },
        error: (error: unknown) =>
          this.addressError.set(
            commerceErrorMessage(error, 'Impossible d’enregistrer cette adresse. Réessayez.'),
          ),
      });
  }

  protected continueFromAddress(): void {
    if (this.canContinueAddress()) {
      this.step.set(2);
    }
  }

  protected continueToSummary(): void {
    if (this.stockVerified() && this.stockValid()) {
      this.step.set(3);
    }
  }

  protected continueToPayment(): void {
    if (this.selectedAddress() && this.stockVerified() && this.stockValid()) {
      this.step.set(4);
    }
  }

  protected goBack(step: CheckoutStep): void {
    this.step.set(step);
  }

  protected retryStockCheck(): void {
    const items = this.cart()?.items ?? [];
    this.checkStock(items);
  }

  protected isFieldInvalid(field: AddressField): boolean {
    const control = this.addressForm.controls[field];
    return control.invalid && control.touched;
  }

  protected fieldError(field: AddressField): string {
    const control = this.addressForm.controls[field];
    if (control.hasError('required')) {
      return 'Ce champ est obligatoire.';
    }
    if (control.hasError('pattern')) {
      return 'Saisissez un code pays ISO composé de deux lettres.';
    }
    if (control.hasError('maxlength')) {
      return 'Le nombre maximal de caractères autorisé est dépassé.';
    }
    return '';
  }

  private checkStock(items: readonly CartItem[]): void {
    this.stockVerified.set(false);
    this.stockValid.set(false);
    this.stockChecks.set([]);
    this.stockCheckError.set(null);
    if (items.length === 0) {
      this.stockVerified.set(true);
      this.stockCheckError.set('Le panier est vide.');
      return;
    }

    const checks = items.map((item) =>
      this.productService.getById(item.productId).pipe(
        map((product: Product): StockCheck => ({
          itemId: item.id,
          message:
            product.stockQuantity >= item.quantity
              ? null
              : product.stockQuantity > 0
                ? `${item.productName} : seulement ${product.stockQuantity} unité(s) disponible(s).`
                : `${item.productName} est en rupture de stock.`,
        })),
        catchError((error: unknown) =>
          of<StockCheck>({
            itemId: item.id,
            message: isNotFoundError(error)
              ? `${item.productName} n’est plus disponible.`
              : commerceErrorMessage(
                  error,
                  `La disponibilité de ${item.productName} n’a pas pu être vérifiée.`,
                ),
          }),
        ),
      ),
    );

    forkJoin(checks)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (results) => {
          this.stockChecks.set(results);
          this.stockVerified.set(true);
          this.stockValid.set(results.every((result) => result.message === null));
          if (results.some((result) => result.message !== null)) {
            this.stockCheckError.set(
              this.demoMode
                ? 'Mettez à jour le panier avant de poursuivre. Le stock de démonstration sera vérifié à nouveau localement.'
                : 'Mettez à jour le panier avant de poursuivre. Le serveur vérifiera à nouveau le stock.',
            );
          }
        },
        error: () => {
          this.stockVerified.set(true);
          this.stockCheckError.set(
            'Le stock ne peut pas être vérifié pour le moment. Réessayez avant de poursuivre.',
          );
        },
      });
  }
}
