<?php

namespace App\Application\Task\Commands;

use App\Domain\Task\TaskRepositoryInterface;
use RuntimeException;

class DeleteTaskHandler
{
    public function __construct(private TaskRepositoryInterface $taskRepository) {}

    public function handle(DeleteTaskCommand $command): void
    {
        $task = $this->taskRepository->findById($command->taskId);

        if (!$task || $task->getUserId() !== $command->userId) {
            throw new RuntimeException('Task not found');
        }

        $this->taskRepository->delete($command->taskId);
    }
}
