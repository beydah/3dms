<?php

declare(strict_types=1);

namespace App\Enums;

enum AssetFormat: string
{
    case STL = 'stl';
    case THREEMF = '3mf';
    case GLB = 'glb';

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_map(static fn (self $case): string => $case->value, self::cases());
    }
}
