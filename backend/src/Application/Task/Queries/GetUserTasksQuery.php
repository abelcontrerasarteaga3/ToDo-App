<?php

namespace App\Application\Task\Queries;

class GetUserTasksQuery
{
    public function __construct(public readonly int $userId) {}
}
