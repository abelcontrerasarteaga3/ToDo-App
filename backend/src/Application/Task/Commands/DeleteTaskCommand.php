<?php

namespace App\Application\Task\Commands;

class DeleteTaskCommand
{
    public function __construct(
        public readonly int $taskId,
        public readonly int $userId
    ) {}
}
