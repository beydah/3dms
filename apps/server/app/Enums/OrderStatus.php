<?php

declare(strict_types=1);

namespace App\Enums;

enum OrderStatus: string
{
    case Pending = 'pending';
    case Slicing = 'slicing';
    case Printing = 'printing';
    case PostProcessing = 'post_processing';
    case Shipped = 'shipped';
    case Delivered = 'delivered';
    case Cancelled = 'cancelled';

    /**
     * @return list<self>
     */
    public function allowedNextStatuses(): array
    {
        return match ($this) {
            self::Pending => [self::Slicing, self::Cancelled],
            self::Slicing => [self::Printing, self::Cancelled],
            self::Printing => [self::PostProcessing, self::Cancelled],
            self::PostProcessing => [self::Shipped, self::Cancelled],
            self::Shipped => [self::Delivered],
            self::Delivered, self::Cancelled => [],
        };
    }

    public function canTransitionTo(self $target): bool
    {
        return in_array($target, $this->allowedNextStatuses(), true);
    }

    public function isDownloadEligible(): bool
    {
        return $this !== self::Cancelled;
    }
}
