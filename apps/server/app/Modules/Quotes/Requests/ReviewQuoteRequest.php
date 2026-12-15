<?php

declare(strict_types=1);

namespace App\Modules\Quotes\Requests;

use App\Enums\QuoteStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewQuoteRequest extends FormRequest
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
            'status' => ['required', Rule::in([
                QuoteStatus::UnderReview->value,
                QuoteStatus::Approved->value,
                QuoteStatus::Rejected->value,
                QuoteStatus::Converted->value,
            ])],
            'estimated_price_cents' => ['sometimes', 'integer', 'min:100', 'max:10000000'],
            'admin_notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
