<?php

namespace App\Application\Task\Commands;

use App\Domain\Task\Task;
use App\Domain\Task\TaskRepositoryInterface;

class CreateTaskHandler
{
    public function __construct(private TaskRepositoryInterface $taskRepository) {}

    public function handle(CreateTaskCommand $command): Task
    {
        $task = Task::create($command->userId, $command->title, $command->description);
        return $this->taskRepository->save($task);
    }
}
