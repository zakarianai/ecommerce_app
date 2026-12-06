import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { defer, Observable, throwError } from 'rxjs';
import { API_BASE_URL } from './api.config';
import { DEMO_MODE_ENABLED } from '../demo/demo-mode.token';

export interface ApiRequestOptions {
  headers?: HttpHeaders;
  params?: HttpParams;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL).replace(/\/+$/, '');
  private readonly demoMode = inject(DEMO_MODE_ENABLED);

  get<TResponse>(resource: string, options: ApiRequestOptions = {}): Observable<TResponse> {
    return this.request(() => this.http.get<TResponse>(this.resolveUrl(resource), options));
  }

  post<TResponse, TBody = unknown>(
    resource: string,
    body: TBody,
    options: ApiRequestOptions = {},
  ): Observable<TResponse> {
    return this.request(() => this.http.post<TResponse>(this.resolveUrl(resource), body, options));
  }

  put<TResponse, TBody = unknown>(
    resource: string,
    body: TBody,
    options: ApiRequestOptions = {},
  ): Observable<TResponse> {
    return this.request(() => this.http.put<TResponse>(this.resolveUrl(resource), body, options));
  }

  patch<TResponse, TBody = unknown>(
    resource: string,
    body: TBody,
    options: ApiRequestOptions = {},
  ): Observable<TResponse> {
    return this.request(() => this.http.patch<TResponse>(this.resolveUrl(resource), body, options));
  }

  delete<TResponse>(resource: string, options: ApiRequestOptions = {}): Observable<TResponse> {
    return this.request(() => this.http.delete<TResponse>(this.resolveUrl(resource), options));
  }

  private request<TResponse>(factory: () => Observable<TResponse>): Observable<TResponse> {
    if (this.demoMode) {
      return throwError(
        () => new Error('Backend requests are disabled in demo mode. No request was sent.'),
      );
    }
    return defer(factory);
  }

  private resolveUrl(resource: string): string {
    const normalizedResource = resource.replace(/^\/+/, '');
    return normalizedResource ? `${this.baseUrl}/${normalizedResource}` : this.baseUrl;
  }
}
