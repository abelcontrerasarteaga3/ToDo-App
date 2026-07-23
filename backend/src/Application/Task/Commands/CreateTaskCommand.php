<?php

namespace App\Application\Task\Commands;

class CreateTaskCommand
{
    public function __construct(
        public readonly int $userId,
        public readonly string $title,
        public readonly string $description = ''
    ) {}
}
