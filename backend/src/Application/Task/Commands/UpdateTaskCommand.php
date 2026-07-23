<?php

namespace App\Application\Task\Commands;

class UpdateTaskCommand
{
    public function __construct(
        public readonly int $taskId,
        public readonly int $userId,
        public readonly string $title,
        public readonly string $description,
        public readonly bool $completed
    ) {}
}
