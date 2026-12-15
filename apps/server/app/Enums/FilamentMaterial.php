<?php

declare(strict_types=1);

namespace App\Enums;

enum FilamentMaterial: string
{
    case PLA = 'PLA';
    case PETG = 'PETG';
    case ABS = 'ABS';
    case TPU = 'TPU';
    case RESIN = 'RESIN';
}
