<?php

declare(strict_types=1);

namespace App\Modules\Filaments\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AdjustStockRequest extends FormRequest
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
            'delta_grams' => ['required', 'integer', 'min:-50000', 'max:50000', 'not_in:0'],
            'reason' => ['sometimes', 'nullable', 'string', 'max:160'],
        ];
    }
}
