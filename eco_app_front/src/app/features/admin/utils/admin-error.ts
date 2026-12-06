import { HttpErrorResponse } from '@angular/common/http';

function hasApiMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof value.message === 'string'
  );
}

export function adminApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) {
      return 'Le serveur n’a pas pu être contacté. Vérifiez votre connexion puis réessayez.';
    }
    if (error.status === 403) {
      return 'Le backend a refusé cette action. Vérifiez que le compte dispose du rôle ADMIN.';
    }
    if (error.status === 409) {
      return 'Cette ressource est encore référencée et ne peut pas être supprimée.';
    }
    if (hasApiMessage(error.error)) {
      return error.error.message;
    }
  }

  return fallback;
}
