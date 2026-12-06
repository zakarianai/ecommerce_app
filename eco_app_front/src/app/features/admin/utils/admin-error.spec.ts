import { HttpErrorResponse } from '@angular/common/http';
import { adminApiErrorMessage } from './admin-error';

describe('adminApiErrorMessage', () => {
  it('explains forbidden admin operations without claiming they succeeded', () => {
    const error = new HttpErrorResponse({ status: 403, statusText: 'Forbidden' });

    expect(adminApiErrorMessage(error, 'Fallback')).toContain('rôle ADMIN');
  });

  it('explains conflicts when a resource cannot be deleted', () => {
    const error = new HttpErrorResponse({ status: 409, statusText: 'Conflict' });

    expect(adminApiErrorMessage(error, 'Fallback')).toContain('encore référencée');
  });
});
