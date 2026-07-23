<?php

require_once __DIR__ . '/../vendor/autoload.php';

use App\Application\Task\Commands\{CreateTaskCommand, CreateTaskHandler, DeleteTaskCommand, DeleteTaskHandler, UpdateTaskCommand, UpdateTaskHandler};
use App\Application\Task\Queries\{GetUserTasksHandler, GetUserTasksQuery};
use App\Application\User\Commands\{RegisterUserCommand, RegisterUserHandler};
use App\Application\User\Queries\{LoginHandler, LoginQuery};
use App\Infrastructure\Http\{AuthMiddleware, JwtService, Response};
use App\Infrastructure\Persistence\{Database, MySQLTaskRepository, MySQLUserRepository};

$dotenv = Dotenv\Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->safeLoad();

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$uri    = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$uri    = preg_replace('#^/api#', '', $uri);
$body   = json_decode(file_get_contents('php://input'), true) ?? [];

$db             = Database::getInstance();
$jwtService     = new JwtService();
$authMiddleware = new AuthMiddleware($jwtService);
$userRepo       = new MySQLUserRepository($db);
$taskRepo       = new MySQLTaskRepository($db);

try {
    if ($method === 'POST' && $uri === '/register') {
        $handler = new RegisterUserHandler($userRepo);
        $user    = $handler->handle(new RegisterUserCommand(
            $body['name'] ?? '',
            $body['last_name'] ?? '',
            $body['email'] ?? '',
            $body['password'] ?? '',
            $body['phone'] ?? null,
            $body['department'] ?? null,
            $body['position'] ?? null
        ));
        Response::json(['message' => 'User registered', 'id' => $user->getId()], 201);
    }

    if ($method === 'POST' && $uri === '/login') {
        $handler = new LoginHandler($userRepo, $jwtService);
        Response::json($handler->handle(new LoginQuery($body['email'] ?? '', $body['password'] ?? '')));
    }

    $claims = $authMiddleware->authenticate();
    $userId = (int)$claims['sub'];

    if ($method === 'GET' && $uri === '/tasks') {
        $handler = new GetUserTasksHandler($taskRepo);
        Response::json($handler->handle(new GetUserTasksQuery($userId)));
    }

    if ($method === 'POST' && $uri === '/tasks') {
        $handler = new CreateTaskHandler($taskRepo);
        $task    = $handler->handle(new CreateTaskCommand($userId, $body['title'] ?? '', $body['description'] ?? ''));
        Response::json($task->toArray(), 201);
    }

    if ($method === 'PUT' && preg_match('#^/tasks/(\d+)$#', $uri, $m)) {
        $handler = new UpdateTaskHandler($taskRepo);
        $task    = $handler->handle(new UpdateTaskCommand((int)$m[1], $userId, $body['title'] ?? '', $body['description'] ?? '', (bool)($body['completed'] ?? false)));
        Response::json($task->toArray());
    }

    if ($method === 'DELETE' && preg_match('#^/tasks/(\d+)$#', $uri, $m)) {
        $handler = new DeleteTaskHandler($taskRepo);
        $handler->handle(new DeleteTaskCommand((int)$m[1], $userId));
        Response::json(['message' => 'Task deleted']);
    }

    Response::error('Not found', 404);
} catch (RuntimeException $e) {
    $code = match ($e->getMessage()) {
        'Unauthorized', 'Invalid token', 'Token expired', 'Invalid signature' => 401,
        'Task not found' => 404,
        default          => 400,
    };
    Response::error($e->getMessage(), $code);
} catch (Exception $e) {
    Response::error('Internal server error', 500);
}
