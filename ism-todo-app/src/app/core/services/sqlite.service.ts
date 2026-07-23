import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

const LS_KEY = 'ism_tasks';

@Injectable({ providedIn: 'root' })
export class SqliteService {
  private isWeb = Capacitor.getPlatform() === 'web';
  private sqlite = new SQLiteConnection(CapacitorSQLite);
  private db!: SQLiteDBConnection;
  private ready = false;

  // ── Init ───────────────────────────────────────────────────────────────────

  async init(): Promise<void> {
    if (this.ready) return;
    if (this.isWeb) {
      if (!localStorage.getItem(LS_KEY)) localStorage.setItem(LS_KEY, JSON.stringify([]));
    } else {
      this.db = await this.sqlite.createConnection('ism_todo', false, 'no-encryption', 1, false);
      await this.db.open();
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS tasks (
          local_id    INTEGER PRIMARY KEY AUTOINCREMENT,
          id          INTEGER UNIQUE,
          title       TEXT NOT NULL,
          description TEXT DEFAULT '',
          completed   INTEGER DEFAULT 0,
          synced      INTEGER DEFAULT 0,
          deleted     INTEGER DEFAULT 0,
          created_at  TEXT,
          updated_at  TEXT
        );
      `);
    }
    this.ready = true;
  }

  // ── localStorage helpers ───────────────────────────────────────────────────

  private lsRead(): any[] {
    return JSON.parse(localStorage.getItem(LS_KEY) ?? '[]');
  }

  private lsWrite(rows: any[]): void {
    localStorage.setItem(LS_KEY, JSON.stringify(rows));
  }

  private lsNextId(): number {
    const rows = this.lsRead();
    return rows.length ? Math.max(...rows.map((r: any) => r.local_id)) + 1 : 1;
  }

  // ── Tasks ──────────────────────────────────────────────────────────────────

  async getAllTasks(): Promise<any[]> {
    if (this.isWeb) {
      return this.lsRead().filter((r: any) => !r.deleted).reverse();
    }
    const res = await this.db.query('SELECT * FROM tasks WHERE deleted=0 ORDER BY local_id DESC');
    return res.values ?? [];
  }

  async insertTask(task: { id?: number; title: string; description: string; completed: boolean; synced: boolean }): Promise<number> {
    if (this.isWeb) {
      const rows = this.lsRead();
      const local_id = this.lsNextId();
      rows.push({ local_id, id: task.id ?? null, title: task.title, description: task.description,
        completed: task.completed ? 1 : 0, synced: task.synced ? 1 : 0, deleted: 0,
        created_at: new Date().toISOString(), updated_at: null });
      this.lsWrite(rows);
      return local_id;
    }
    const res = await this.db.run(
      'INSERT INTO tasks (id, title, description, completed, synced, created_at) VALUES (?,?,?,?,?,?)',
      [task.id ?? null, task.title, task.description, task.completed ? 1 : 0, task.synced ? 1 : 0, new Date().toISOString()]
    );
    return res.changes?.lastId ?? 0;
  }

  async updateTask(localId: number, task: { title: string; description: string; completed: boolean; synced: boolean; id?: number }): Promise<void> {
    if (this.isWeb) {
      const rows = this.lsRead().map((r: any) => r.local_id === localId
        ? { ...r, title: task.title, description: task.description, completed: task.completed ? 1 : 0,
            synced: task.synced ? 1 : 0, id: task.id ?? r.id, updated_at: new Date().toISOString() }
        : r);
      this.lsWrite(rows);
      return;
    }
    await this.db.run(
      'UPDATE tasks SET title=?, description=?, completed=?, synced=?, id=?, updated_at=? WHERE local_id=?',
      [task.title, task.description, task.completed ? 1 : 0, task.synced ? 1 : 0, task.id ?? null, new Date().toISOString(), localId]
    );
  }

  async softDeleteTask(localId: number): Promise<void> {
    if (this.isWeb) {
      const rows = this.lsRead().map((r: any) => r.local_id === localId
        ? { ...r, deleted: 1, synced: 0, updated_at: new Date().toISOString() } : r);
      this.lsWrite(rows);
      return;
    }
    await this.db.run('UPDATE tasks SET deleted=1, synced=0, updated_at=? WHERE local_id=?', [new Date().toISOString(), localId]);
  }

  async hardDeleteTask(localId: number): Promise<void> {
    if (this.isWeb) {
      this.lsWrite(this.lsRead().filter((r: any) => r.local_id !== localId));
      return;
    }
    await this.db.run('DELETE FROM tasks WHERE local_id=?', [localId]);
  }

  async getUnsyncedTasks(): Promise<any[]> {
    if (this.isWeb) {
      return this.lsRead().filter((r: any) => !r.synced);
    }
    const res = await this.db.query('SELECT * FROM tasks WHERE synced=0');
    return res.values ?? [];
  }

  async markSynced(localId: number, serverId: number): Promise<void> {
    if (this.isWeb) {
      const rows = this.lsRead().map((r: any) => r.local_id === localId
        ? { ...r, synced: 1, id: serverId } : r);
      this.lsWrite(rows);
      return;
    }
    await this.db.run('UPDATE tasks SET synced=1, id=? WHERE local_id=?', [serverId, localId]);
  }

  async upsertFromServer(task: any): Promise<void> {
    if (this.isWeb) {
      const rows = this.lsRead();
      const idx = rows.findIndex((r: any) => r.id === task.id);
      if (idx >= 0) {
        if (rows[idx].synced === 1) {
          rows[idx] = { ...rows[idx], title: task.title, description: task.description,
            completed: task.completed ? 1 : 0, deleted: 0, updated_at: task.updated_at };
        }
      } else {
        rows.push({ local_id: this.lsNextId(), id: task.id, title: task.title,
          description: task.description, completed: task.completed ? 1 : 0,
          synced: 1, deleted: 0, created_at: task.created_at, updated_at: task.updated_at });
      }
      this.lsWrite(rows);
      return;
    }
    const existing = await this.db.query('SELECT local_id, synced FROM tasks WHERE id=?', [task.id]);
    if (existing.values && existing.values.length > 0) {
      if (existing.values[0].synced === 1) {
        await this.db.run(
          'UPDATE tasks SET title=?, description=?, completed=?, synced=1, deleted=0, updated_at=? WHERE id=?',
          [task.title, task.description, task.completed ? 1 : 0, task.updated_at, task.id]
        );
      }
    } else {
      await this.db.run(
        'INSERT INTO tasks (id, title, description, completed, synced, created_at, updated_at) VALUES (?,?,?,?,1,?,?)',
        [task.id, task.title, task.description, task.completed ? 1 : 0, task.created_at, task.updated_at]
      );
    }
  }

  async getTaskByLocalId(localId: number): Promise<any | null> {
    if (this.isWeb) {
      return this.lsRead().find((r: any) => r.local_id === localId) ?? null;
    }
    const res = await this.db.query('SELECT * FROM tasks WHERE local_id=?', [localId]);
    return res.values?.[0] ?? null;
  }
}
