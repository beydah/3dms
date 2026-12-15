<?php

declare(strict_types=1);

namespace App\Modules\Orders\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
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
            'fulfillment_type' => ['required', Rule::in(['physical_print', 'digital_download'])],
            'notes' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'shipping_address' => ['required_if:fulfillment_type,physical_print', 'nullable', 'array'],
            'shipping_address.recipient' => ['required_with:shipping_address', 'string', 'max:120'],
            'shipping_address.line1' => ['required_with:shipping_address', 'string', 'max:180'],
            'shipping_address.city' => ['required_with:shipping_address', 'string', 'max:80'],
            'shipping_address.country' => ['required_with:shipping_address', 'string', 'max:80'],
            'shipping_address.postal_code' => ['required_with:shipping_address', 'string', 'max:32'],
            'items' => ['required', 'array', 'min:1', 'max:25'],
            'items.*.model_3d_id' => ['required', 'integer', 'exists:models_3d,id'],
            'items.*.filament_id' => ['required_if:fulfillment_type,physical_print', 'nullable', 'integer', 'exists:filaments,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:50'],
            'items.*.scale_percent' => ['sometimes', 'integer', 'min:50', 'max:200'],
            'items.*.infill_percent' => ['sometimes', 'integer', 'min:10', 'max:100'],
            'items.*.layer_height_mm' => ['sometimes', 'numeric', 'min:0.08', 'max:0.32'],
        ];
    }
}
