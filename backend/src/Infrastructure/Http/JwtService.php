<?php

namespace App\Infrastructure\Http;

use RuntimeException;

class JwtService
{
    private string $secret;
    private int $expiration;

    public function __construct()
    {
        $this->secret     = $_ENV['JWT_SECRET'] ?? 'your-secret-key-change-in-production';
        $this->expiration = (int)($_ENV['JWT_EXPIRATION'] ?? 3600);
    }

    public function generate(array $payload): string
    {
        $header  = $this->base64url(json_encode(['alg' => 'HS256', 'typ' => 'JWT']));
        $payload = $this->base64url(json_encode(array_merge($payload, [
            'iat' => time(),
            'exp' => time() + $this->expiration,
        ])));

        $signature = $this->base64url(hash_hmac('sha256', "$header.$payload", $this->secret, true));
        return "$header.$payload.$signature";
    }

    public function verify(string $token): array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) throw new RuntimeException('Invalid token');

        [$header, $payload, $signature] = $parts;
        $expected = $this->base64url(hash_hmac('sha256', "$header.$payload", $this->secret, true));

        if (!hash_equals($expected, $signature)) throw new RuntimeException('Invalid signature');

        $data = json_decode(base64_decode(strtr($payload, '-_', '+/')), true);
        if ($data['exp'] < time()) throw new RuntimeException('Token expired');

        return $data;
    }

    private function base64url(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
