import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

export const DEMO_MODE_ENABLED = new InjectionToken<boolean>('DEMO_MODE_ENABLED', {
  factory: () => environment.demoMode && !environment.production,
});
