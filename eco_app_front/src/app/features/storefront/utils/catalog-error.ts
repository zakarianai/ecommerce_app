import { HttpErrorResponse } from '@angular/common/http';

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function catalogErrorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Le service de la boutique est momentanément indisponible. Vérifiez la connexion puis réessayez.';
    }
    if (hasApiMessage(error.error)) {
      return error.error.message;
    }
  }

  return 'Une erreur empêche le chargement des données. Réessayez dans quelques instants.';
}
