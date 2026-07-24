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
  private readonly LS_USERS = 'ism_users';

  // ── Init ───────────────────────────────────────────────────────────────────

  async init(): Promise<void> {
    if (this.ready) return;
    if (this.isWeb) {
      if (!localStorage.getItem(LS_KEY)) localStorage.setItem(LS_KEY, JSON.stringify([]));
      if (!localStorage.getItem(this.LS_USERS)) localStorage.setItem(this.LS_USERS, JSON.stringify([]));
    } else {
      this.db = await this.sqlite.createConnection('ism_todo', false, 'no-encryption', 1, false);
      await this.db.open();
      await this.db.execute(`
        CREATE TABLE IF NOT EXISTS tasks (
          local_id    INTEGER PRIMARY KEY AUTOINCREMENT,
          id          INTEGER UNIQUE,
          user_email  TEXT NOT NULL DEFAULT '',
          title       TEXT NOT NULL,
          description TEXT DEFAULT '',
          completed   INTEGER DEFAULT 0,
          synced      INTEGER DEFAULT 0,
          deleted     INTEGER DEFAULT 0,
          created_at  TEXT,
          updated_at  TEXT
        );
        CREATE TABLE IF NOT EXISTS users (
          local_id    INTEGER PRIMARY KEY AUTOINCREMENT,
          id          INTEGER UNIQUE,
          name        TEXT NOT NULL,
          last_name   TEXT DEFAULT '',
          email       TEXT NOT NULL UNIQUE,
          phone       TEXT DEFAULT '',
          department  TEXT DEFAULT '',
          position    TEXT DEFAULT '',
          password    TEXT NOT NULL,
          token       TEXT DEFAULT '',
          synced      INTEGER DEFAULT 0,
          created_at  TEXT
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

  // ── Users localStorage helpers ─────────────────────────────────────────────

  private lsReadUsers(): any[] {
    return JSON.parse(localStorage.getItem(this.LS_USERS) ?? '[]');
  }

  private lsWriteUsers(rows: any[]): void {
    localStorage.setItem(this.LS_USERS, JSON.stringify(rows));
  }

  // ── Users ──────────────────────────────────────────────────────────────────

  async findUserByEmail(email: string): Promise<any | null> {
    if (this.isWeb) {
      return this.lsReadUsers().find((u: any) => u.email === email) ?? null;
    }
    const res = await this.db.query('SELECT * FROM users WHERE email=?', [email]);
    return res.values?.[0] ?? null;
  }

  // Upsert: inserta si no existe, actualiza si ya existe (por email)
  async upsertUser(user: { id?: number; name: string; last_name: string; email: string; phone: string; department: string; position: string; password: string; token: string; synced: boolean }): Promise<void> {
    if (this.isWeb) {
      const rows = this.lsReadUsers();
      const idx = rows.findIndex((u: any) => u.email === user.email);
      if (idx >= 0) {
        rows[idx] = { ...rows[idx], ...user, synced: user.synced ? 1 : 0 };
      } else {
        const local_id = rows.length ? Math.max(...rows.map((r: any) => r.local_id)) + 1 : 1;
        rows.push({ local_id, ...user, synced: user.synced ? 1 : 0, created_at: new Date().toISOString() });
      }
      this.lsWriteUsers(rows);
      return;
    }
    await this.db.run(
      `INSERT INTO users (id, name, last_name, email, phone, department, position, password, token, synced, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(email) DO UPDATE SET
         id=COALESCE(excluded.id, id), name=excluded.name, last_name=excluded.last_name,
         phone=excluded.phone, department=excluded.department, position=excluded.position,
         password=excluded.password, token=excluded.token, synced=excluded.synced`,
      [user.id ?? null, user.name, user.last_name, user.email, user.phone,
       user.department, user.position, user.password, user.token,
       user.synced ? 1 : 0, new Date().toISOString()]
    );
  }

  async getUnsyncedUsers(): Promise<any[]> {
    if (this.isWeb) {
      return this.lsReadUsers().filter((u: any) => !u.synced);
    }
    const res = await this.db.query('SELECT * FROM users WHERE synced=0');
    return res.values ?? [];
  }

  // ── Tasks ──────────────────────────────────────────────────────────────────

  async getAllTasks(userEmail: string): Promise<any[]> {
    if (this.isWeb) {
      return this.lsRead().filter((r: any) => !r.deleted && r.user_email === userEmail).reverse();
    }
    const res = await this.db.query('SELECT * FROM tasks WHERE deleted=0 AND user_email=? ORDER BY local_id DESC', [userEmail]);
    return res.values ?? [];
  }

  async insertTask(task: { id?: number; user_email: string; title: string; description: string; completed: boolean; synced: boolean }): Promise<number> {
    if (this.isWeb) {
      const rows = this.lsRead();
      const local_id = this.lsNextId();
      rows.push({ local_id, id: task.id ?? null, user_email: task.user_email, title: task.title,
        description: task.description, completed: task.completed ? 1 : 0,
        synced: task.synced ? 1 : 0, deleted: 0,
        created_at: new Date().toISOString(), updated_at: null });
      this.lsWrite(rows);
      return local_id;
    }
    const res = await this.db.run(
      'INSERT INTO tasks (id, user_email, title, description, completed, synced, created_at) VALUES (?,?,?,?,?,?,?)',
      [task.id ?? null, task.user_email, task.title, task.description, task.completed ? 1 : 0, task.synced ? 1 : 0, new Date().toISOString()]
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

  async getUnsyncedTasks(userEmail: string): Promise<any[]> {
    if (this.isWeb) {
      return this.lsRead().filter((r: any) => !r.synced && r.user_email === userEmail);
    }
    const res = await this.db.query('SELECT * FROM tasks WHERE synced=0 AND user_email=?', [userEmail]);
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

  async upsertFromServer(task: any, userEmail: string): Promise<void> {
    if (this.isWeb) {
      const rows = this.lsRead();
      const idx = rows.findIndex((r: any) => r.id === task.id && r.user_email === userEmail);
      if (idx >= 0) {
        if (rows[idx].synced === 1) {
          rows[idx] = { ...rows[idx], title: task.title, description: task.description,
            completed: task.completed ? 1 : 0, deleted: 0, updated_at: task.updated_at };
        }
      } else {
        rows.push({ local_id: this.lsNextId(), id: task.id, user_email: userEmail, title: task.title,
          description: task.description, completed: task.completed ? 1 : 0,
          synced: 1, deleted: 0, created_at: task.created_at, updated_at: task.updated_at });
      }
      this.lsWrite(rows);
      return;
    }
    const existing = await this.db.query('SELECT local_id, synced FROM tasks WHERE id=? AND user_email=?', [task.id, userEmail]);
    if (existing.values && existing.values.length > 0) {
      if (existing.values[0].synced === 1) {
        await this.db.run(
          'UPDATE tasks SET title=?, description=?, completed=?, synced=1, deleted=0, updated_at=? WHERE id=? AND user_email=?',
          [task.title, task.description, task.completed ? 1 : 0, task.updated_at, task.id, userEmail]
        );
      }
    } else {
      await this.db.run(
        'INSERT INTO tasks (id, user_email, title, description, completed, synced, created_at, updated_at) VALUES (?,?,?,?,?,1,?,?)',
        [task.id, userEmail, task.title, task.description, task.completed ? 1 : 0, task.created_at, task.updated_at]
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
