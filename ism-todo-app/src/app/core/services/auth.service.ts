import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { Network } from '@capacitor/network';
import { AuthResponse, User } from '../models/user.model';
import { SqliteService } from './sqlite.service';
import { environment } from '../../../environments/environment';

export type LoginResult =
  | { success: true }
  | { success: false; offline: true }
  | { success: false; offline: false };

@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(this.loadUser());
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(
    private http: HttpClient,
    private router: Router,
    private sqlite: SqliteService
  ) {
    Network.addListener('networkStatusChange', async s => {
      if (s.connected) await this.syncAll();
    });
  }

  // ── Escenario 1 & 2: Login ─────────────────────────────────────────────────
  // Con internet  → autentica en backend → guarda/actualiza usuario en SQLite → entra
  // Sin internet  → busca en SQLite por email+hash → si existe entra en modo offline

  async loginWithFallback(email: string, password: string): Promise<LoginResult> {
    const { connected } = await Network.getStatus();

    if (connected) {
      try {
        const res = await firstValueFrom(
          this.http.post<AuthResponse>(`${environment.apiUrl}/login`, { email, password })
        );
        // Guardar usuario completo en SQLite (upsert) con token y synced=1
        await this.sqlite.upsertUser({
          id: res.user.id,
          name: res.user.name,
          last_name: res.user.last_name ?? '',
          email: res.user.email,
          phone: (res.user as any).phone ?? '',
          department: res.user.department ?? '',
          position: res.user.position ?? '',
          password: this.hashPassword(password), // guardar hash para login offline futuro
          token: res.token,
          synced: true
        });
        this.setSession(res.token, res.user);
        return { success: true };
      } catch (err: any) {
        if ((err?.status ?? 0) === 0) return this.loginOffline(email, password);
        return { success: false, offline: false };
      }
    }

    return this.loginOffline(email, password);
  }

  private async loginOffline(email: string, password: string): Promise<LoginResult> {
    const local = await this.sqlite.findUserByEmail(email);
    if (local && local.password === this.hashPassword(password)) {
      const user: User = {
        id: local.id ?? 0,
        name: local.name,
        last_name: local.last_name,
        email: local.email,
        phone: local.phone,
        department: local.department,
        position: local.position
      };
      this.setSession(local.token || 'offline-token', user);
      return { success: false, offline: true };
    }
    return { success: false, offline: false };
  }

  // ── Escenario 3: Registro ──────────────────────────────────────────────────
  // Con internet  → crea en backend → guarda en SQLite synced=1
  // Sin internet  → guarda en SQLite synced=0 → al reconectar syncAll() lo sube

  async registerWithFallback(
    name: string, email: string, password: string,
    extra: { last_name: string; phone: string; department: string; position: string }
  ): Promise<{ success: true } | { success: false; offline: true } | { success: false; error: string }> {
    const { connected } = await Network.getStatus();
    const hashed = this.hashPassword(password);

    if (connected) {
      try {
        const res = await firstValueFrom(
          this.http.post<AuthResponse>(`${environment.apiUrl}/register`, { name, email, password, ...extra })
        );
        await this.sqlite.upsertUser({
          id: res?.user?.id,
          name, email, password: hashed,
          last_name: extra.last_name, phone: extra.phone,
          department: extra.department, position: extra.position,
          token: res?.token ?? '', synced: true
        });
        return { success: true };
      } catch (err: any) {
        if ((err?.status ?? 0) === 0) {
          await this.sqlite.upsertUser({
            name, email, password: hashed,
            last_name: extra.last_name, phone: extra.phone,
            department: extra.department, position: extra.position,
            token: '', synced: false
          });
          return { success: false, offline: true };
        }
        return { success: false, error: err.error?.message ?? err.error?.error ?? 'Error al registrar' };
      }
    }

    await this.sqlite.upsertUser({
      name, email, password: hashed,
      last_name: extra.last_name, phone: extra.phone,
      department: extra.department, position: extra.position,
      token: '', synced: false
    });
    return { success: false, offline: true };
  }

  // ── Sync completo al reconectar ────────────────────────────────────────────
  // Orden: 1) usuarios pendientes → 2) tareas pendientes (con token actualizado)

  async syncAll(): Promise<void> {
    await this.syncPendingUsers();
    // TaskService escucha el mismo evento networkStatusChange y sincroniza tareas
  }

  async syncPendingUsers(): Promise<void> {
    const unsynced = await this.sqlite.getUnsyncedUsers();
    for (const u of unsynced) {
      try {
        const res = await firstValueFrom(
          this.http.post<AuthResponse>(`${environment.apiUrl}/register`, {
            name: u.name, email: u.email, password: u.password,
            last_name: u.last_name, phone: u.phone,
            department: u.department, position: u.position
          })
        );
        // Actualizar con id real del servidor y token
        await this.sqlite.upsertUser({ ...u, id: res?.user?.id, token: res?.token ?? '', synced: true });

        // Si este usuario es el que está logueado actualmente, actualizar sesión
        const current = this.loadUser();
        if (current?.email === u.email && res?.token) {
          this.setSession(res.token, res.user);
        }
      } catch { /* ya existe en servidor o error de red → reintentar luego */ }
    }
  }

  // ── Session ────────────────────────────────────────────────────────────────

  logout(): void {
    this.clearSession();
    this.router.navigate(['/login']);
  }

  getToken(): string | null { return localStorage.getItem('token'); }

  getCurrentUserEmail(): string {
    return this.loadUser()?.email ?? '';
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    if (token === 'offline-token') return !!localStorage.getItem('user');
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

  private clearSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.currentUserSubject.next(null);
  }

  private loadUser(): User | null {
    const u = localStorage.getItem('user');
    return u ? JSON.parse(u) : null;
  }

  private hashPassword(password: string): string {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      hash = ((hash << 5) - hash) + password.charCodeAt(i);
      hash |= 0;
    }
    return hash.toString(16);
  }
}
