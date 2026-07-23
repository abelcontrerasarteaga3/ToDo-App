<?php

namespace App\Application\User\Queries;

class LoginQuery
{
    public function __construct(
        public readonly string $email,
        public readonly string $password
    ) {}
}
