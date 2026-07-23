export interface User {
  id: number;
  name: string;
  last_name: string;
  email: string;
  phone?: string;
  department?: string;
  position?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}
