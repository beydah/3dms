<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Requests;

use App\Enums\AssetFormat;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreModel3DRequest extends FormRequest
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
            'title' => ['required', 'string', 'min:3', 'max:180'],
            'slug' => ['sometimes', 'string', 'max:160', 'regex:/^[a-z0-9-]+$/', 'unique:models_3d,slug'],
            'summary' => ['required', 'string', 'min:10', 'max:280'],
            'description' => ['required', 'string', 'min:20', 'max:5000'],
            'category' => ['required', 'string', 'min:2', 'max:60'],
            'asset_format' => ['sometimes', Rule::enum(AssetFormat::class)],
            'preview_preset' => ['sometimes', 'string', 'max:48'],
            'base_price_cents' => ['required', 'integer', 'min:100', 'max:10000000'],
            'digital_price_cents' => ['required', 'integer', 'min:0', 'max:10000000'],
            'estimated_weight_grams' => ['required', 'integer', 'min:1', 'max:25000'],
            'estimated_print_minutes' => ['required', 'integer', 'min:5', 'max:50000'],
            'dimensions_x_mm' => ['required', 'numeric', 'min:1', 'max:2000'],
            'dimensions_y_mm' => ['required', 'numeric', 'min:1', 'max:2000'],
            'dimensions_z_mm' => ['required', 'numeric', 'min:1', 'max:2000'],
            'triangle_count' => ['sometimes', 'integer', 'min:0', 'max:50000000'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_published' => ['sometimes', 'boolean'],
        ];
    }
}
