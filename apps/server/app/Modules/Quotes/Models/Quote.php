<?php

declare(strict_types=1);

namespace App\Modules\Quotes\Models;

use App\Enums\AssetFormat;
use App\Enums\QuoteStatus;
use App\Models\User;
use App\Modules\Filaments\Models\Filament;
use Database\Factories\QuoteFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'quote_number',
    'user_id',
    'filament_id',
    'customer_name',
    'customer_email',
    'project_title',
    'asset_format',
    'asset_path',
    'asset_original_name',
    'volume_cm3',
    'estimated_weight_grams',
    'infill_percent',
    'layer_height_mm',
    'quantity',
    'estimated_price_cents',
    'estimated_print_minutes',
    'status',
    'notes',
    'admin_notes',
])]
class Quote extends Model
{
    /** @use HasFactory<QuoteFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'asset_format' => AssetFormat::class,
            'status' => QuoteStatus::class,
            'volume_cm3' => 'float',
            'estimated_weight_grams' => 'integer',
            'infill_percent' => 'integer',
            'layer_height_mm' => 'float',
            'quantity' => 'integer',
            'estimated_price_cents' => 'integer',
            'estimated_print_minutes' => 'integer',
        ];
    }

    protected static function newFactory(): QuoteFactory
    {
        return QuoteFactory::new();
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Filament, $this>
     */
    public function filament(): BelongsTo
    {
        return $this->belongsTo(Filament::class);
    }
}
