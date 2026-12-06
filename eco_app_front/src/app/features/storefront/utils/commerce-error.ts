import { HttpErrorResponse } from '@angular/common/http';

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function commerceErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Le serveur n’a pas pu être contacté. Vérifiez votre connexion puis réessayez.';
    }
    if (hasApiMessage(error.error)) {
      return error.error.message;
    }
  }

  return fallback;
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}
