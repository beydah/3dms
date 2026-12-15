<?php

declare(strict_types=1);

namespace App\Enums;

enum ApiErrorCode: string
{
    case ValidationError = 'VALIDATION_ERROR';
    case Unauthorized = 'UNAUTHORIZED';
    case Forbidden = 'FORBIDDEN';
    case NotFound = 'NOT_FOUND';
    case InsufficientStock = 'INSUFFICIENT_STOCK';
    case InvalidStatusTransition = 'INVALID_STATUS_TRANSITION';
    case InvalidAssetSignature = 'INVALID_ASSET_SIGNATURE';
    case RateLimited = 'RATE_LIMITED';
    case DomainError = 'DOMAIN_ERROR';
    case ServerError = 'SERVER_ERROR';
}
