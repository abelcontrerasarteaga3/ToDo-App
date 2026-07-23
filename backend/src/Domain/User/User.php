<?php

namespace App\Domain\User;

class User
{
    public function __construct(
        private ?int $id,
        private string $name,
        private string $lastName,
        private string $email,
        private string $passwordHash,
        private ?string $phone = null,
        private ?string $department = null,
        private ?string $position = null,
        private string $createdAt = ''
    ) {}

    public static function create(string $name, string $lastName, string $email, string $password, ?string $phone, ?string $department, ?string $position): self
    {
        return new self(null, $name, $lastName, $email, password_hash($password, PASSWORD_BCRYPT), $phone, $department, $position);
    }

    public function verifyPassword(string $password): bool
    {
        return password_verify($password, $this->passwordHash);
    }

    public function getId(): ?int { return $this->id; }
    public function getName(): string { return $this->name; }
    public function getLastName(): string { return $this->lastName; }
    public function getEmail(): string { return $this->email; }
    public function getPasswordHash(): string { return $this->passwordHash; }
    public function getPhone(): ?string { return $this->phone; }
    public function getDepartment(): ?string { return $this->department; }
    public function getPosition(): ?string { return $this->position; }
}
