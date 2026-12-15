<?php

declare(strict_types=1);

namespace App\Modules\Quotes\Requests;

use App\Enums\AssetFormat;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreQuoteRequest extends FormRequest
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
        $maxKb = max(1024, (int) env('MAX_3D_UPLOAD_KB', 51200));

        return [
            'customer_name' => ['required', 'string', 'min:2', 'max:120'],
            'customer_email' => ['required', 'string', 'email:rfc', 'max:160'],
            'project_title' => ['required', 'string', 'min:3', 'max:180'],
            'filament_id' => ['required', 'integer', 'exists:filaments,id'],
            'volume_cm3' => ['required', 'numeric', 'min:1', 'max:50000'],
            'infill_percent' => ['sometimes', 'integer', 'min:10', 'max:100'],
            'layer_height_mm' => ['sometimes', 'numeric', 'min:0.08', 'max:0.32'],
            'quantity' => ['sometimes', 'integer', 'min:1', 'max:500'],
            'asset_format' => ['sometimes', Rule::enum(AssetFormat::class)],
            'asset' => ['sometimes', 'nullable', 'file', 'max:'.$maxKb],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
