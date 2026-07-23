<?php

namespace App\Application\User\Commands;

use App\Domain\User\User;
use App\Domain\User\UserRepositoryInterface;
use RuntimeException;

class RegisterUserHandler
{
    public function __construct(private UserRepositoryInterface $userRepository) {}

    public function handle(RegisterUserCommand $command): User
    {
        if ($this->userRepository->findByEmail($command->email)) {
            throw new RuntimeException('Email already registered');
        }

        $user = User::create($command->name, $command->lastName, $command->email, $command->password, $command->phone, $command->department, $command->position);
        return $this->userRepository->save($user);
    }
}
