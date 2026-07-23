<?php

namespace App\Application\User\Queries;

use App\Domain\User\UserRepositoryInterface;
use App\Infrastructure\Http\JwtService;
use RuntimeException;

class LoginHandler
{
    public function __construct(
        private UserRepositoryInterface $userRepository,
        private JwtService $jwtService
    ) {}

    public function handle(LoginQuery $query): array
    {
        $user = $this->userRepository->findByEmail($query->email);

        if (!$user || !$user->verifyPassword($query->password)) {
            throw new RuntimeException('Invalid credentials');
        }

        $token = $this->jwtService->generate([
            'sub'   => $user->getId(),
            'email' => $user->getEmail(),
            'name'  => $user->getName(),
        ]);

        return ['token' => $token, 'user' => ['id' => $user->getId(), 'name' => $user->getName(), 'email' => $user->getEmail()]];
    }
}
