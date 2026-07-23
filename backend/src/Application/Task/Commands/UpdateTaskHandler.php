<?php

namespace App\Application\Task\Commands;

use App\Domain\Task\Task;
use App\Domain\Task\TaskRepositoryInterface;
use RuntimeException;

class UpdateTaskHandler
{
    public function __construct(private TaskRepositoryInterface $taskRepository) {}

    public function handle(UpdateTaskCommand $command): Task
    {
        $task = $this->taskRepository->findById($command->taskId);

        if (!$task || $task->getUserId() !== $command->userId) {
            throw new RuntimeException('Task not found');
        }

        $task->update($command->title, $command->description, $command->completed);
        return $this->taskRepository->save($task);
    }
}
