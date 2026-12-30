import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

export interface ApiRequestOptions {
  headers?: HttpHeaders | Record<string, string | string[]>;
  params?: HttpParams | Record<string, string | number | boolean | readonly (string | number | boolean)[]>;
  withCredentials?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private readonly apiBaseUrl = 'http://localhost:1019';

  constructor(private http: HttpClient) {}

  get<T>(path: string, options?: ApiRequestOptions): Observable<T> {
    return this.http.get<T>(this.resolveUrl(path), this.getOptions(options));
  }

  getBlob(path: string): Observable<Blob> {
    const headers = this.buildHeaders(
      new HttpHeaders({ Accept: 'application/octet-stream' })
    );
    return this.http.get(this.resolveUrl(path), {
      headers,
      responseType: 'blob',
      withCredentials: false
    });
  }

  post<T>(path: string, body: unknown = null, options?: ApiRequestOptions): Observable<T> {
    return this.http.post<T>(this.resolveUrl(path), body, this.getOptions(options));
  }

  put<T>(path: string, body: unknown = null, options?: ApiRequestOptions): Observable<T> {
    return this.http.put<T>(this.resolveUrl(path), body, this.getOptions(options));
  }

  patch<T>(path: string, body: unknown = null, options?: ApiRequestOptions): Observable<T> {
    return this.http.patch<T>(this.resolveUrl(path), body, this.getOptions(options));
  }

  delete<T>(path: string, options?: ApiRequestOptions): Observable<T> {
    return this.http.delete<T>(this.resolveUrl(path), this.getOptions(options));
  }

  private resolveUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) {
      return path;
    }

    const normalizedPath = path.replace(/^\/+/, '');
    return `${this.apiBaseUrl}/${normalizedPath}`;
  }

  private getOptions(options?: ApiRequestOptions) {
    const headers = this.buildHeaders(options?.headers);

    return {
      headers,
      params: options?.params,
      withCredentials: options?.withCredentials
    };
  }

  private buildHeaders(headers?: HttpHeaders | Record<string, string | string[]>): HttpHeaders {
    let requestHeaders = headers instanceof HttpHeaders
      ? headers
      : new HttpHeaders(headers);

    if (!requestHeaders.has('Accept')) {
      requestHeaders = requestHeaders.set('Accept', 'application/json');
    }

    if (typeof sessionStorage !== 'undefined') {
      const token = sessionStorage.getItem('authToken');
      if (token && !requestHeaders.has('Authorization')) {
        requestHeaders = requestHeaders.set('Authorization', `Bearer ${token}`);
      }
    }

    return requestHeaders;
  }
}
