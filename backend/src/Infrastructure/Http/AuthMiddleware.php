<?php

namespace App\Infrastructure\Http;

use RuntimeException;

class AuthMiddleware
{
    public function __construct(private JwtService $jwtService) {}

    public function authenticate(): array
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
        if (!str_starts_with($header, 'Bearer ')) {
            throw new RuntimeException('Unauthorized');
        }

        return $this->jwtService->verify(substr($header, 7));
    }
}
