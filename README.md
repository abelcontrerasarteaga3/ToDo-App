# ISM ToDo App — Evaluación FullStack

Aplicación de gestión de tareas con API REST en PHP 8+, frontend/móvil en Angular 16 + Ionic + Capacitor, y soporte offline con SQLite.

---

## Estado de Cumplimiento de Requisitos

### ✅ API REST en PHP 8+
Implementada en `backend/` sin frameworks, usando solo `vlucas/phpdotenv`. Router manual en `public/index.php`.

### ✅ Frontend en Angular 16+
App en `ism-todo-app/` con `@angular/core ^16.0.0` e `@ionic/angular ^7.0.0`.

### ✅ App Móvil con Ionic y Capacitor
Configurado con `@capacitor/core ^5.0.0`, `@capacitor/android`, `@capacitor/ios` y `capacitor.config.json` con `appId: com.industriassanmiguel.todo`.

### ✅ Autenticación con JWT
- JWT implementado de forma nativa (HS256 / HMAC-SHA256) en `JwtService.php`
- Expiración configurable vía `JWT_EXPIRATION` en `.env`
- Claims: `sub`, `iat`, `exp`
- Interceptor Angular en `jwt.interceptor.ts` inyecta `Authorization: Bearer <token>` automáticamente
- Guard `auth.guard.ts` protege rutas privadas

### ✅ CRUD de Tareas
Crear, listar, editar, eliminar y marcar como completada — implementado en backend y frontend.

### ✅ MySQL / SQLite
- Backend usa MySQL (`MySQLTaskRepository.php`, `database.sql`)
- App móvil usa SQLite (`@capacitor-community/sqlite`) con fallback a `localStorage` en web

---

## Arquitectura

### ✅ Arquitectura Hexagonal (Ports & Adapters)

```
backend/src/
├── Domain/          ← Núcleo: entidades + interfaces (sin dependencias externas)
├── Application/     ← Casos de uso: Handlers de Commands y Queries
└── Infrastructure/  ← Adaptadores: MySQL, JWT, HTTP
```

- **Domain** define `TaskRepositoryInterface` y `UserRepositoryInterface` (puertos)
- **Infrastructure** implementa esos puertos con `MySQLTaskRepository` y `MySQLUserRepository` (adaptadores)
- Los Handlers de Application solo conocen las interfaces, nunca las implementaciones concretas

### ✅ CQRS (Command Query Responsibility Segregation)

| Tipo | Clase |
|------|-------|
| Command | `RegisterUserCommand` / `RegisterUserHandler` |
| Command | `CreateTaskCommand` / `CreateTaskHandler` |
| Command | `UpdateTaskCommand` / `UpdateTaskHandler` |
| Command | `DeleteTaskCommand` / `DeleteTaskHandler` |
| Query | `LoginQuery` / `LoginHandler` |
| Query | `GetUserTasksQuery` / `GetUserTasksHandler` |

### ✅ SOLID

| Principio | Aplicación |
|-----------|-----------|
| **S** — Single Responsibility | Cada Handler, Repository y Service tiene una única responsabilidad |
| **O** — Open/Closed | Nuevos repositorios se agregan implementando la interfaz sin modificar código existente |
| **L** — Liskov Substitution | `MySQLTaskRepository` sustituye a `TaskRepositoryInterface` sin romper contratos |
| **I** — Interface Segregation | Interfaces específicas por agregado (`TaskRepositoryInterface`, `UserRepositoryInterface`) |
| **D** — Dependency Inversion | Los Handlers reciben interfaces por constructor, no implementaciones concretas |

---

## Funcionalidades

### Autenticación
- ✅ Registro de usuario (`POST /api/register`)
- ✅ Login con JWT (`POST /api/login`)
- ✅ JWT con expiración configurable
- ✅ Endpoints protegidos con `AuthMiddleware`

### Gestión de Tareas
- ✅ Crear tarea
- ✅ Listar tareas del usuario autenticado
- ✅ Editar tarea (título, descripción)
- ✅ Eliminar tarea
- ✅ Marcar como completada

### Offline / Sincronización
- ✅ La app funciona sin conexión: las tareas se guardan en SQLite local
- ✅ Sincronización automática al recuperar conexión (`Network.addListener`)
- ✅ Sincronización manual con botón "Sync"
- ✅ Soft-delete para tareas eliminadas offline (se propagan al reconectar)
- ✅ Merge inteligente: no sobreescribe cambios locales pendientes con datos del servidor

---

## Endpoints

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | `/api/register` | Registrar usuario | No |
| POST | `/api/login` | Login y generar JWT | No |
| GET | `/api/tasks` | Listar tareas del usuario | JWT |
| POST | `/api/tasks` | Crear tarea | JWT |
| PUT | `/api/tasks/{id}` | Actualizar tarea | JWT |
| DELETE | `/api/tasks/{id}` | Eliminar tarea | JWT |

---

## Base de Datos

### Tabla `users`
| Campo | Tipo |
|-------|------|
| id | INT PK AUTO_INCREMENT |
| name | VARCHAR(100) |
| last_name | VARCHAR(100) |
| email | VARCHAR(150) UNIQUE |
| phone | VARCHAR(20) |
| department | VARCHAR(100) |
| position | VARCHAR(100) |
| password_hash | VARCHAR(255) bcrypt |
| created_at | TIMESTAMP |

### Tabla `tasks`
| Campo | Tipo |
|-------|------|
| id | INT PK AUTO_INCREMENT |
| user_id | INT FK → users(id) |
| title | VARCHAR(255) |
| description | TEXT |
| completed | TINYINT(1) |
| created_at | TIMESTAMP |
| updated_at | TIMESTAMP |

---

## Estructura del Proyecto

```
ToDo-App/
├── backend/                        # API REST PHP 8+
│   ├── public/
│   │   ├── index.php               # Entry point / Router
│   │   └── .htaccess
│   ├── src/
│   │   ├── Domain/
│   │   │   ├── Task/               # Task.php, TaskRepositoryInterface.php
│   │   │   └── User/               # User.php, UserRepositoryInterface.php
│   │   ├── Application/
│   │   │   ├── Task/
│   │   │   │   ├── Commands/       # Create, Update, Delete + Handlers
│   │   │   │   └── Queries/        # GetUserTasks + Handler
│   │   │   └── User/
│   │   │       ├── Commands/       # RegisterUser + Handler
│   │   │       └── Queries/        # Login + Handler
│   │   └── Infrastructure/
│   │       ├── Http/               # AuthMiddleware, JwtService, Response
│   │       └── Persistence/        # Database, MySQLTaskRepository, MySQLUserRepository
│   ├── database.sql
│   ├── composer.json
│   └── .env
│
└── ism-todo-app/                   # Angular 16 + Ionic + Capacitor
    └── src/app/
        ├── core/
        │   ├── guards/             # auth.guard.ts
        │   ├── interceptors/       # jwt.interceptor.ts
        │   ├── models/             # task.model.ts, user.model.ts
        │   └── services/
        │       ├── auth.service.ts
        │       ├── task.service.ts  # CRUD + sync logic
        │       └── sqlite.service.ts # SQLite / localStorage abstraction
        └── pages/
            ├── login/
            ├── register/
            └── tasks/              # tasks.page.ts, task-modal.component.ts
```

---

## Instalación y Ejecución

### Backend

**Requisitos:** PHP 8.0+, Composer, MySQL

```bash
cd backend
composer install
```

Configurar `.env`:
```env
DB_HOST=localhost
DB_NAME=todo_app
DB_USER=root
DB_PASS=your_password
JWT_SECRET=change-this-secret-in-production
JWT_EXPIRATION=3600
```

Crear base de datos:
```bash
mysql -u root -p < database.sql
```

Levantar servidor:
```bash
php -S localhost:8000 -t public
```

---

### Frontend / App Móvil

**Requisitos:** Node.js 18+, Angular CLI 16+, Ionic CLI

```bash
cd ism-todo-app
npm install
```

Ejecutar en web:
```bash
npm start
# http://localhost:4200
```

Compilar para Android/iOS:
```bash
npm run build
npx cap sync
npx cap open android   # o ios
```

> En web se usa `localStorage` como fallback de SQLite y un usuario demo para autenticación.

---

## Tecnologías

| Capa | Tecnología |
|------|-----------|
| Backend | PHP 8+, PDO, JWT nativo, phpdotenv |
| Base de datos | MySQL 5.7+ |
| Frontend | Angular 16, Ionic 7 |
| Móvil | Capacitor 5, @capacitor-community/sqlite |
| Offline storage | SQLite (nativo) / localStorage (web) |
| Red | @capacitor/network |
