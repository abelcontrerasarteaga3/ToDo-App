export interface Task {
  id?: number;
  user_id?: number;
  title: string;
  description: string;
  completed: boolean;
  created_at?: string;
  updated_at?: string;
  synced?: boolean;       // solo para uso local SQLite
  local_id?: number;      // id local SQLite cuando no hay conexión
}
