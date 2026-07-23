import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Network } from '@capacitor/network';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { Task } from '../models/task.model';
import { SqliteService } from './sqlite.service';
import { environment } from '../../../environments/environment';

export interface SyncResult {
  synced: number;
  failed: number;
  backendDown: boolean;
}

@Injectable({ providedIn: 'root' })
export class TaskService {
  private tasks$ = new BehaviorSubject<Task[]>([]);
  tasks = this.tasks$.asObservable();

  private syncing = false;

  constructor(private http: HttpClient, private sqlite: SqliteService) {
    Network.addListener('networkStatusChange', async s => {
      if (s.connected) await this.syncPendingTasks();
    });
  }

  // ── Carga inicial ──────────────────────────────────────────────────────────

  async loadTasks(): Promise<void> {
    // Siempre mostrar local primero (UX inmediata)
    await this.pushFromLocal();

    const { connected } = await Network.getStatus();
    if (connected) {
      try {
        const serverTasks = await firstValueFrom(
          this.http.get<Task[]>(`${environment.apiUrl}/tasks`)
        );
        // Merge: actualizar local con datos del servidor sin pisar cambios pendientes
        for (const t of serverTasks) {
          await this.sqlite.upsertFromServer(t);
        }
        await this.pushFromLocal();
      } catch {
        // Sin red o error: ya mostramos local
      }
    }
  }

  // ── CRUD ───────────────────────────────────────────────────────────────────

  async createTask(title: string, description: string): Promise<void> {
    const { connected } = await Network.getStatus();

    if (connected) {
      try {
        const saved = await firstValueFrom(
          this.http.post<Task>(`${environment.apiUrl}/tasks`, { title, description })
        );
        await this.sqlite.insertTask({ ...saved, synced: true });
      } catch {
        await this.sqlite.insertTask({ title, description, completed: false, synced: false });
      }
    } else {
      await this.sqlite.insertTask({ title, description, completed: false, synced: false });
    }
    await this.pushFromLocal();
  }

  async updateTask(task: Task): Promise<void> {
    const { connected } = await Network.getStatus();

    if (connected && task.id) {
      try {
        await firstValueFrom(
          this.http.put<Task>(`${environment.apiUrl}/tasks/${task.id}`, task)
        );
        await this.sqlite.updateTask(task.local_id!, { ...task, synced: true });
      } catch {
        await this.sqlite.updateTask(task.local_id!, { ...task, synced: false });
      }
    } else {
      await this.sqlite.updateTask(task.local_id!, { ...task, synced: false });
    }
    await this.pushFromLocal();
  }

  async deleteTask(task: Task): Promise<void> {
    const { connected } = await Network.getStatus();

    if (connected && task.id) {
      try {
        await firstValueFrom(
          this.http.delete(`${environment.apiUrl}/tasks/${task.id}`)
        );
        await this.sqlite.hardDeleteTask(task.local_id!);
      } catch {
        // Sin conexión al eliminar: marcar como eliminado localmente
        await this.sqlite.softDeleteTask(task.local_id!);
      }
    } else {
      // Sin id de servidor: eliminar directo (nunca se sincronizó)
      if (task.id) {
        await this.sqlite.softDeleteTask(task.local_id!);
      } else {
        await this.sqlite.hardDeleteTask(task.local_id!);
      }
    }
    await this.pushFromLocal();
  }

  // ── Sincronización ─────────────────────────────────────────────────────────

  async syncPendingTasks(): Promise<SyncResult> {
    if (this.syncing) return { synced: 0, failed: 0, backendDown: false };
    this.syncing = true;
    const result: SyncResult = { synced: 0, failed: 0, backendDown: false };

    try {
      const unsynced = await this.sqlite.getUnsyncedTasks();
      if (!unsynced.length) return result;

      // Verificar si el backend responde antes de intentar sync
      try {
        await firstValueFrom(this.http.get(`${environment.apiUrl}/tasks`, { observe: 'response' }));
      } catch (e: any) {
        if ((e?.status ?? 0) === 0 || (e?.status ?? 0) >= 500) {
          result.backendDown = true;
          result.failed = unsynced.length;
          return result;
        }
      }

      for (const row of unsynced) {
        try {
          if (row.deleted === 1 && row.id) {
            await firstValueFrom(this.http.delete(`${environment.apiUrl}/tasks/${row.id}`));
            await this.sqlite.hardDeleteTask(row.local_id);
          } else if (!row.id) {
            const saved = await firstValueFrom(
              this.http.post<Task>(`${environment.apiUrl}/tasks`, { title: row.title, description: row.description })
            );
            await this.sqlite.markSynced(row.local_id, saved.id!);
          } else {
            await firstValueFrom(
              this.http.put<Task>(`${environment.apiUrl}/tasks/${row.id}`, {
                title: row.title, description: row.description, completed: !!row.completed
              })
            );
            await this.sqlite.markSynced(row.local_id, row.id);
          }
          result.synced++;
        } catch {
          result.failed++;
        }
      }
    } finally {
      this.syncing = false;
    }

    await this.loadTasks();
    return result;
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private async pushFromLocal(): Promise<void> {
    const rows = await this.sqlite.getAllTasks();
    this.tasks$.next(rows.map(r => ({
      local_id:    r.local_id,
      id:          r.id,
      title:       r.title,
      description: r.description,
      completed:   !!r.completed,
      synced:      !!r.synced,
      created_at:  r.created_at,
      updated_at:  r.updated_at
    })));
  }
}
