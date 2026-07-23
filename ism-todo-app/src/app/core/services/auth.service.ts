import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, of, tap } from 'rxjs';
import { Capacitor } from '@capacitor/core';
import { AuthResponse, User } from '../models/user.model';
import { environment } from '../../../environments/environment';

const DEMO_USER: User = {
  id: 1,
  name: 'Demo',
  last_name: 'ISM',
  email: 'demo@ism.com',
  department: 'TI',
  position: 'Desarrollador'
};
const DEMO_TOKEN = 'web-demo-token';

export type LoginResult =
  | { success: true }
  | { success: false; offline: true }   // backend no disponible → usó demo
  | { success: false; offline: false };  // credenciales incorrectas

@Injectable({ providedIn: 'root' })
export class AuthService {
  private isWeb = Capacitor.getPlatform() === 'web';
  private currentUserSubject = new BehaviorSubject<User | null>(this.loadUser());
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  register(name: string, email: string, password: string, extra?: { last_name?: string; phone?: string; department?: string; position?: string }): Observable<any> {
    if (this.isWeb) return of({ message: 'Registro simulado en web' });
    return this.http.post(`${environment.apiUrl}/register`, { name, email, password, ...extra });
  }

  // Retorna Promise para poder manejar fallback sin Observable
  async loginWithFallback(email: string, password: string): Promise<LoginResult> {
    // Web siempre usa demo
    if (this.isWeb) {
      this.setSession(DEMO_TOKEN, DEMO_USER);
      return { success: true };
    }

    // Móvil: intentar backend
    try {
      const res = await this.http
        .post<AuthResponse>(`${environment.apiUrl}/login`, { email, password })
        .toPromise();
      if (!res) throw new Error();
      this.setSession(res.token, res.user);
      return { success: true };
    } catch (err: any) {
      // Error de red (0) o servidor caído (5xx) → fallback demo
      const status = err?.status ?? 0;
      if (status === 0 || status >= 500) {
        this.setSession(DEMO_TOKEN, DEMO_USER);
        return { success: false, offline: true };
      }
      // 401/400 → credenciales incorrectas
      return { success: false, offline: false };
    }
  }

  // Mantener Observable para compatibilidad con register page
  login(email: string, password: string): Observable<AuthResponse> {
    if (this.isWeb) {
      this.setSession(DEMO_TOKEN, DEMO_USER);
      return of({ token: DEMO_TOKEN, user: DEMO_USER });
    }
    return this.http.post<AuthResponse>(`${environment.apiUrl}/login`, { email, password }).pipe(
      tap(res => this.setSession(res.token, res.user))
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }

  getToken(): string | null { return localStorage.getItem('token'); }

  isAuthenticated(): boolean {
    if (this.isWeb) return !!localStorage.getItem('token');
    const token = this.getToken();
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp > Math.floor(Date.now() / 1000);
    } catch { return false; }
  }

  private setSession(token: string, user: User): void {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    this.currentUserSubject.next(user);
  }

  private loadUser(): User | null {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  }
}
