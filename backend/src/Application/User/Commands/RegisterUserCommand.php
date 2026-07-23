<?php

namespace App\Application\User\Commands;

class RegisterUserCommand
{
    public function __construct(
        public readonly string $name,
        public readonly string $lastName,
        public readonly string $email,
        public readonly string $password,
        public readonly ?string $phone = null,
        public readonly ?string $department = null,
        public readonly ?string $position = null
    ) {}
}
