import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize, map, Observable, of, shareReplay, tap, throwError, catchError } from 'rxjs';
import { ApiService } from '../api/api.service';
import { DEMO_MODE_ENABLED } from '../demo/demo-mode.token';
import { DemoDataService } from '../../demo-data/demo-data.service';
import {
  AuthCredentials,
  AuthResponse,
  AuthSession,
  AuthUser,
  RefreshTokenRequest,
} from './auth.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly demoMode = inject(DEMO_MODE_ENABLED);
  private readonly demoData = inject(DemoDataService);
  private readonly sessionState = signal<AuthSession | null>(null);
  private readonly demoUserState = signal<AuthUser | null>(null);
  private refreshRequest: Observable<AuthUser> | null = null;

  readonly currentUser = computed(() => this.sessionState()?.user ?? this.demoUserState());
  readonly isAuthenticated = computed(
    () => this.sessionState() !== null || this.demoUserState() !== null,
  );

  login(credentials: AuthCredentials): Observable<AuthUser> {
    this.clearSession();
    if (this.demoMode) {
      return this.demoData.login(credentials).pipe(tap((user) => this.demoUserState.set(user)));
    }
    return this.authenticate('auth/login', credentials);
  }

  register(credentials: AuthCredentials): Observable<AuthUser> {
    this.clearSession();
    if (this.demoMode) {
      return this.demoData
        .register(credentials.email)
        .pipe(tap((user) => this.demoUserState.set(user)));
    }
    return this.authenticate('auth/register', credentials);
  }

  refreshTokens(): Observable<AuthUser> {
    const activeRefresh = this.refreshRequest;
    if (activeRefresh) {
      return activeRefresh;
    }

    const refreshToken = this.sessionState()?.refreshToken;
    if (!refreshToken) {
      return throwError(() => new Error('No refresh token is available.'));
    }

    const request = this.api
      .post<AuthResponse, RefreshTokenRequest>('auth/refresh', { refreshToken })
      .pipe(
        tap((response) => this.setSession(response)),
        map((response) => response.user),
        catchError((error: unknown) => {
          this.clearSession();
          return throwError(() => error);
        }),
        finalize(() => {
          this.refreshRequest = null;
        }),
        shareReplay({ bufferSize: 1, refCount: false }),
      );

    this.refreshRequest = request;
    return request;
  }

  logout(): Observable<void> {
    if (this.demoUserState()) {
      this.clearSession();
      return of(undefined);
    }
    if (!this.sessionState()) {
      this.clearSession();
      return of(undefined);
    }

    return this.api.post<void, null>('auth/logout', null).pipe(finalize(() => this.clearSession()));
  }

  ensureAuthenticated(): Observable<boolean> {
    if (this.demoMode && this.demoUserState()) {
      return of(true);
    }
    const session = this.sessionState();
    if (!session) {
      return of(false);
    }
    if (session.accessTokenExpiresAt > Date.now() + 30_000) {
      return of(true);
    }
    return this.refreshTokens().pipe(
      map(() => true),
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) && !(error instanceof Error)) {
          return throwError(() => error);
        }
        return of(false);
      }),
    );
  }

  getAccessToken(): string | null {
    return this.sessionState()?.accessToken ?? null;
  }

  hasSession(): boolean {
    return this.sessionState() !== null || this.demoUserState() !== null;
  }

  clearSession(): void {
    this.sessionState.set(null);
    this.demoUserState.set(null);
  }

  updateCurrentUser(user: AuthUser): void {
    if (this.demoUserState()) {
      this.demoUserState.set(user);
      return;
    }
    this.sessionState.update((session) => (session ? { ...session, user } : null));
  }

  private authenticate(endpoint: string, credentials: AuthCredentials): Observable<AuthUser> {
    return this.api.post<AuthResponse, AuthCredentials>(endpoint, credentials).pipe(
      tap((response) => this.setSession(response)),
      map((response) => response.user),
    );
  }

  private setSession(response: AuthResponse): void {
    this.sessionState.set({
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
      accessTokenExpiresAt: Date.now() + response.expiresIn * 1000,
      user: response.user,
    });
  }
}
