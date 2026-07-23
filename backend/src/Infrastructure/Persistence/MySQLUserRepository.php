<?php

namespace App\Infrastructure\Persistence;

use App\Domain\User\User;
use App\Domain\User\UserRepositoryInterface;
use PDO;

class MySQLUserRepository implements UserRepositoryInterface
{
    public function __construct(private PDO $db) {}

    public function findByEmail(string $email): ?User
    {
        $stmt = $this->db->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $row = $stmt->fetch();

        return $row ? new User($row['id'], $row['name'], $row['last_name'], $row['email'], $row['password_hash'], $row['phone'], $row['department'], $row['position'], $row['created_at']) : null;
    }

    public function save(User $user): User
    {
        $stmt = $this->db->prepare('INSERT INTO users (name, last_name, email, phone, department, position, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$user->getName(), $user->getLastName(), $user->getEmail(), $user->getPhone(), $user->getDepartment(), $user->getPosition(), $user->getPasswordHash()]);
        return new User((int)$this->db->lastInsertId(), $user->getName(), $user->getLastName(), $user->getEmail(), $user->getPasswordHash(), $user->getPhone(), $user->getDepartment(), $user->getPosition());
    }
}
