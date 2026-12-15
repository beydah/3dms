<?php

declare(strict_types=1);

namespace App\Modules\Filaments\Requests;

use App\Enums\FilamentMaterial;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFilamentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'material' => ['required', Rule::enum(FilamentMaterial::class)],
            'brand' => ['required', 'string', 'min:2', 'max:80'],
            'color_name' => ['required', 'string', 'min:2', 'max:60'],
            'color_hex' => ['required', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'diameter_mm' => ['sometimes', 'numeric', 'min:1.5', 'max:3.0'],
            'price_per_gram_cents' => ['required', 'integer', 'min:1', 'max:5000'],
            'stock_grams' => ['required', 'integer', 'min:0', 'max:1000000'],
            'low_stock_threshold_grams' => ['sometimes', 'integer', 'min:50', 'max:50000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
