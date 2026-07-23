<?php

namespace App\Application\Task\Queries;

use App\Domain\Task\TaskRepositoryInterface;

class GetUserTasksHandler
{
    public function __construct(private TaskRepositoryInterface $taskRepository) {}

    public function handle(GetUserTasksQuery $query): array
    {
        $tasks = $this->taskRepository->findByUserId($query->userId);
        return array_map(fn($task) => $task->toArray(), $tasks);
    }
}
