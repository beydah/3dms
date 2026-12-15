<?php

declare(strict_types=1);

namespace App\Exceptions;

use App\Enums\ApiErrorCode;
use RuntimeException;

class DomainException extends RuntimeException
{
    /**
     * @param  array<string, mixed>  $meta
     */
    public function __construct(
        string $message,
        public readonly ApiErrorCode $errorCode = ApiErrorCode::DomainError,
        public readonly int $statusCode = 422,
        public readonly array $meta = [],
    ) {
        parent::__construct($message);
    }
}
