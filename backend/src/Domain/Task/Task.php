<?php

namespace App\Domain\Task;

class Task
{
    public function __construct(
        private ?int $id,
        private int $userId,
        private string $title,
        private string $description,
        private bool $completed,
        private string $createdAt = '',
        private string $updatedAt = ''
    ) {}

    public static function create(int $userId, string $title, string $description = ''): self
    {
        return new self(null, $userId, $title, $description, false);
    }

    public function update(string $title, string $description, bool $completed): void
    {
        $this->title = $title;
        $this->description = $description;
        $this->completed = $completed;
    }

    public function getId(): ?int { return $this->id; }
    public function getUserId(): int { return $this->userId; }
    public function getTitle(): string { return $this->title; }
    public function getDescription(): string { return $this->description; }
    public function isCompleted(): bool { return $this->completed; }
    public function getCreatedAt(): string { return $this->createdAt; }
    public function getUpdatedAt(): string { return $this->updatedAt; }

    public function toArray(): array
    {
        return [
            'id'          => $this->id,
            'user_id'     => $this->userId,
            'title'       => $this->title,
            'description' => $this->description,
            'completed'   => $this->completed,
            'created_at'  => $this->createdAt,
            'updated_at'  => $this->updatedAt,
        ];
    }
}
