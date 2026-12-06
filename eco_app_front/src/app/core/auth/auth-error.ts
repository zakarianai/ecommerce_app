import { HttpErrorResponse } from '@angular/common/http';

export type AuthAction = 'login' | 'register';

export function getAuthErrorMessage(error: unknown, action: AuthAction): string {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  if (!(error instanceof HttpErrorResponse)) {
    return 'Une erreur inattendue est survenue. Veuillez réessayer.';
  }

  if (error.status === 0) {
    return 'Le service est momentanément inaccessible. Vérifiez votre connexion.';
  }
  if (error.status === 401) {
    return 'Adresse e-mail ou mot de passe invalide.';
  }
  if (error.status === 403) {
    return 'Votre compte ne dispose pas de l’autorisation requise.';
  }
  if (error.status === 409 && action === 'register') {
    return 'Cette adresse e-mail est déjà associée à un compte.';
  }

  const body: unknown = error.error;
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message;
  }

  return action === 'login'
    ? 'La connexion a échoué. Veuillez réessayer.'
    : 'La création du compte a échoué. Veuillez réessayer.';
}
