import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { ErrorStateComponent } from '../../../../shared/components/error-state/error-state.component';
import { LoadingComponent } from '../../../../shared/components/loading/loading.component';
import { ErrorStateConfig } from '../../../../shared/models/ui-state.model';
import { AddressService } from '../../../storefront/data-access/address.service';
import { Address, AddressRequest } from '../../../storefront/models/checkout.models';
import { commerceErrorMessage } from '../../../storefront/utils/commerce-error';

type AddressField = 'recipientName' | 'addressLine1' | 'city' | 'postalCode' | 'countryCode';

@Component({
  imports: [ErrorStateComponent, LoadingComponent, ReactiveFormsModule],
  selector: 'app-customer-addresses-page',
  standalone: true,
  templateUrl: './customer-addresses-page.component.html',
  styleUrl: './customer-addresses-page.component.css',
})
export class CustomerAddressesPageComponent implements OnInit {
  protected readonly addresses = signal<Address[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly formError = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);
  protected readonly errorConfig = computed<ErrorStateConfig>(() => ({
    title: 'Adresses indisponibles',
    message: this.loadError() ?? '',
    retryLabel: 'Réessayer',
  }));
  readonly form = new FormGroup({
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
      validators: [Validators.required, Validators.pattern(/^[a-zA-Z]{2}$/)],
    }),
    defaultAddress: new FormControl(false, { nonNullable: true }),
  });
  private readonly addressService = inject(AddressService);
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.loadAddresses();
  }

  protected loadAddresses(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.addressService
      .getAddresses()
      .pipe(
        finalize(() => this.loading.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (addresses) => this.addresses.set(addresses),
        error: (error: unknown) =>
          this.loadError.set(
            commerceErrorMessage(error, 'Impossible de charger vos adresses. Réessayez.'),
          ),
      });
  }

  protected saveAddress(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.formError.set(null);
    this.successMessage.set(null);
    const request: AddressRequest = {
      ...this.form.getRawValue(),
      countryCode: this.form.controls.countryCode.value.trim().toUpperCase(),
    };

    this.addressService
      .createAddress(request)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (address) => {
          this.addresses.update((addresses) => [...addresses, address]);
          this.form.reset({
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
          this.successMessage.set('Adresse ajoutée à votre compte.');
        },
        error: (error: unknown) =>
          this.formError.set(
            commerceErrorMessage(error, 'Impossible d’ajouter cette adresse. Réessayez.'),
          ),
      });
  }

  protected isFieldInvalid(field: AddressField): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected fieldError(field: AddressField): string {
    const control = this.form.controls[field];
    if (control.hasError('required')) {
      return 'Ce champ est obligatoire.';
    }
    if (control.hasError('pattern')) {
      return 'Saisissez un code pays ISO composé de deux lettres.';
    }
    if (control.hasError('maxlength')) {
      return 'La valeur saisie dépasse la longueur autorisée.';
    }
    return '';
  }
}
