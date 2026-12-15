<?php

declare(strict_types=1);

namespace App\Modules\Catalog\Requests;

use App\Enums\AssetFormat;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateModel3DRequest extends FormRequest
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
            'title' => ['sometimes', 'string', 'min:3', 'max:180'],
            'summary' => ['sometimes', 'string', 'min:10', 'max:280'],
            'description' => ['sometimes', 'string', 'min:20', 'max:5000'],
            'category' => ['sometimes', 'string', 'min:2', 'max:60'],
            'asset_format' => ['sometimes', Rule::enum(AssetFormat::class)],
            'preview_preset' => ['sometimes', 'string', 'max:48'],
            'base_price_cents' => ['sometimes', 'integer', 'min:100', 'max:10000000'],
            'digital_price_cents' => ['sometimes', 'integer', 'min:0', 'max:10000000'],
            'estimated_weight_grams' => ['sometimes', 'integer', 'min:1', 'max:25000'],
            'estimated_print_minutes' => ['sometimes', 'integer', 'min:5', 'max:50000'],
            'dimensions_x_mm' => ['sometimes', 'numeric', 'min:1', 'max:2000'],
            'dimensions_y_mm' => ['sometimes', 'numeric', 'min:1', 'max:2000'],
            'dimensions_z_mm' => ['sometimes', 'numeric', 'min:1', 'max:2000'],
            'triangle_count' => ['sometimes', 'integer', 'min:0', 'max:50000000'],
            'is_featured' => ['sometimes', 'boolean'],
            'is_published' => ['sometimes', 'boolean'],
        ];
    }
}
