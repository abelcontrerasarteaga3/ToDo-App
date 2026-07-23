<?php

namespace App\Domain\Task;

interface TaskRepositoryInterface
{
    public function findByUserId(int $userId): array;
    public function findById(int $id): ?Task;
    public function save(Task $task): Task;
    public function delete(int $id): void;
}
