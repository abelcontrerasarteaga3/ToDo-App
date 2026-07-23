<?php

namespace App\Infrastructure\Persistence;

use App\Domain\Task\Task;
use App\Domain\Task\TaskRepositoryInterface;
use PDO;

class MySQLTaskRepository implements TaskRepositoryInterface
{
    public function __construct(private PDO $db) {}

    public function findByUserId(int $userId): array
    {
        $stmt = $this->db->prepare('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC');
        $stmt->execute([$userId]);
        return array_map(fn($row) => $this->hydrate($row), $stmt->fetchAll());
    }

    public function findById(int $id): ?Task
    {
        $stmt = $this->db->prepare('SELECT * FROM tasks WHERE id = ?');
        $stmt->execute([$id]);
        $row = $stmt->fetch();
        return $row ? $this->hydrate($row) : null;
    }

    public function save(Task $task): Task
    {
        if ($task->getId() === null) {
            $stmt = $this->db->prepare('INSERT INTO tasks (user_id, title, description, completed) VALUES (?, ?, ?, ?)');
            $stmt->execute([$task->getUserId(), $task->getTitle(), $task->getDescription(), (int)$task->isCompleted()]);
            return $this->findById((int)$this->db->lastInsertId());
        }

        $stmt = $this->db->prepare('UPDATE tasks SET title=?, description=?, completed=?, updated_at=NOW() WHERE id=?');
        $stmt->execute([$task->getTitle(), $task->getDescription(), (int)$task->isCompleted(), $task->getId()]);
        return $this->findById($task->getId());
    }

    public function delete(int $id): void
    {
        $this->db->prepare('DELETE FROM tasks WHERE id = ?')->execute([$id]);
    }

    private function hydrate(array $row): Task
    {
        return new Task(
            (int)$row['id'],
            (int)$row['user_id'],
            $row['title'],
            $row['description'] ?? '',
            (bool)$row['completed'],
            $row['created_at'] ?? '',
            $row['updated_at'] ?? ''
        );
    }
}
