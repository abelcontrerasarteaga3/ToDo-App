# ToDo App — Backend API

REST API en PHP 8+ para gestión de tareas con autenticación JWT, arquitectura hexagonal y CQRS.

---

## Arquitectura

El proyecto implementa **Arquitectura Hexagonal (Ports & Adapters)** con **CQRS** y principios **SOLID**.

```
src/
├── Domain/                  # Núcleo del negocio (sin dependencias externas)
│   ├── Task/
│   │   ├── Task.php                    # Entidad de dominio
│   │   └── TaskRepositoryInterface.php # Puerto (interfaz)
│   └── User/
│       ├── User.php
│       └── UserRepositoryInterface.php
│
├── Application/             # Casos de uso — CQRS
│   ├── Task/
│   │   ├── Commands/        # Escritura: Create, Update, Delete
│   │   └── Queries/         # Lectura: GetUserTasks
│   └── User/
│       ├── Commands/        # RegisterUser
│       └── Queries/         # Login
│
└── Infrastructure/          # Adaptadores externos
    ├── Http/
    │   ├── AuthMiddleware.php
    │   ├── JwtService.php
    │   └── Response.php
    └── Persistence/
        ├── Database.php
        ├── MySQLTaskRepository.php  # Implementa TaskRepositoryInterface
        └── MySQLUserRepository.php  # Implementa UserRepositoryInterface

public/
└── index.php                # Entry point — Router
```

### Capas

| Capa | Responsabilidad |
|------|----------------|
| **Domain** | Entidades, reglas de negocio, interfaces de repositorio |
| **Application** | Handlers de Commands y Queries (casos de uso) |
| **Infrastructure** | MySQL, JWT, HTTP responses |

### CQRS

- **Commands** (escritura): `RegisterUserCommand`, `CreateTaskCommand`, `UpdateTaskCommand`, `DeleteTaskCommand`
- **Queries** (lectura): `LoginQuery`, `GetUserTasksQuery`
- Cada Command/Query tiene su propio Handler desacoplado

### SOLID aplicado

- **S** — Cada clase tiene una única responsabilidad (Handler, Repository, JwtService)
- **O** — Nuevos repositorios se agregan implementando la interfaz, sin modificar código existente
- **L** — `MySQLTaskRepository` sustituye a `TaskRepositoryInterface` sin romper contratos
- **I** — Interfaces específicas por agregado (`TaskRepositoryInterface`, `UserRepositoryInterface`)
- **D** — Los Handlers dependen de interfaces, no de implementaciones concretas

---

## Requisitos

- PHP 8.0+
- Composer
- MySQL 5.7+ / MariaDB 10+

---

## Instalación de PHP en Windows

1. Descarga PHP desde [https://windows.php.net/download](https://windows.php.net/download)
   - Elige la versión **8.x Thread Safe** en formato ZIP
2. Descomprime el contenido en `C:\php`
3. Agrega `C:\php` al **PATH** de Windows:
   - Busca **"Variables de entorno"** en el menú inicio
   - En **Variables del sistema** → `Path` → **Editar** → **Nuevo** → escribe `C:\php`
   - Acepta y cierra
4. Cierra y vuelve a abrir la terminal
5. Verifica la instalación:

```bash
php -v
```

Deberías ver:

```
PHP 8.x.x (cli) ...
```

---

## Instalación

```bash
# 1. Instalar dependencias
composer install

# 2. Configurar variables de entorno
copy .env .env.local
# Editar .env con tus credenciales
```

### Variables de entorno (`.env`)

```env
DB_HOST=localhost
DB_NAME=todo_app
DB_USER=root
DB_PASS=your_password
JWT_SECRET=change-this-secret-in-production
JWT_EXPIRATION=3600
```

> ⚠️ Cambia `JWT_SECRET` por un valor seguro en producción.

### Base de datos

```bash
mysql -u root -p < database.sql
```

### Levantar el servidor de desarrollo

```bash
cd "C:\Users\User\Desktop\ABEL CONTRERAS\ToDo-App\backend"
php -S localhost:8000 -t public
```

El backend quedará disponible en: **http://localhost:8000**

> La flag `-t public` apunta al entry point correcto (`public/index.php`).
> Si solo ejecutas `php -S localhost:8000` sin `-t public`, el router no funcionará.

---

## Base de Datos

### Tabla `users`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INT PK AUTO_INCREMENT | Identificador |
| name | VARCHAR(100) | Nombre |
| last_name | VARCHAR(100) | Apellido |
| email | VARCHAR(150) UNIQUE | Correo electrónico |
| phone | VARCHAR(20) | Teléfono (opcional) |
| department | VARCHAR(100) | Departamento (opcional) |
| position | VARCHAR(100) | Cargo (opcional) |
| password_hash | VARCHAR(255) | Hash bcrypt |
| created_at | TIMESTAMP | Fecha de registro |

### Tabla `tasks`

| Campo | Tipo | Descripción |
|-------|------|-------------|
| id | INT PK AUTO_INCREMENT | Identificador |
| user_id | INT FK | Referencia al usuario |
| title | VARCHAR(255) | Título de la tarea |
| description | TEXT | Descripción |
| completed | TINYINT(1) | 0 = pendiente, 1 = completada |
| created_at | TIMESTAMP | Fecha de creación |
| updated_at | TIMESTAMP | Última actualización |

---

## Endpoints

### Autenticación

#### `POST /api/register`

Registra un nuevo usuario.

**Body:**
```json
{
  "name": "Abel",
  "last_name": "Contreras",
  "email": "abel@example.com",
  "password": "secret123",
  "phone": "5551234567",
  "department": "Tecnología",
  "position": "Developer"
}
```

**Respuesta `201`:**
```json
{
  "message": "User registered",
  "id": 1
}
```

---

#### `POST /api/login`

Autentica al usuario y retorna un JWT.

**Body:**
```json
{
  "email": "abel@example.com",
  "password": "secret123"
}
```

**Respuesta `200`:**
```json
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
  "user": {
    "id": 1,
    "name": "Abel",
    "email": "abel@example.com"
  }
}
```

---

### Tareas (requieren `Authorization: Bearer <token>`)

#### `GET /api/tasks`

Lista todas las tareas del usuario autenticado.

**Respuesta `200`:**
```json
[
  {
    "id": 1,
    "user_id": 1,
    "title": "Mi tarea",
    "description": "Descripción",
    "completed": false,
    "created_at": "2024-01-01 10:00:00",
    "updated_at": "2024-01-01 10:00:00"
  }
]
```

---

#### `POST /api/tasks`

Crea una nueva tarea.

**Body:**
```json
{
  "title": "Nueva tarea",
  "description": "Descripción opcional"
}
```

**Respuesta `201`:**
```json
{
  "id": 2,
  "user_id": 1,
  "title": "Nueva tarea",
  "description": "Descripción opcional",
  "completed": false,
  "created_at": "2024-01-01 11:00:00",
  "updated_at": "2024-01-01 11:00:00"
}
```

---

#### `PUT /api/tasks/{id}`

Actualiza una tarea existente.

**Body:**
```json
{
  "title": "Tarea actualizada",
  "description": "Nueva descripción",
  "completed": true
}
```

**Respuesta `200`:** objeto tarea actualizado.

---

#### `DELETE /api/tasks/{id}`

Elimina una tarea.

**Respuesta `200`:**
```json
{
  "message": "Task deleted"
}
```

---

## JWT

- Algoritmo: **HS256** (HMAC-SHA256)
- Expiración configurable vía `JWT_EXPIRATION` (default: 3600 segundos)
- Incluye claims: `sub` (user id), `iat` (issued at), `exp` (expiration)
- Enviar en header: `Authorization: Bearer <token>`

---

## Códigos de Error

| Código | Descripción |
|--------|-------------|
| 400 | Datos inválidos o usuario ya existe |
| 401 | Token ausente, inválido o expirado |
| 404 | Tarea no encontrada |
| 500 | Error interno del servidor |

---

## Dependencias

| Paquete | Versión | Uso |
|---------|---------|-----|
| `vlucas/phpdotenv` | ^5.5 | Variables de entorno |
| PHP | ^8.0 | Runtime |

> JWT implementado de forma nativa sin librerías externas.
