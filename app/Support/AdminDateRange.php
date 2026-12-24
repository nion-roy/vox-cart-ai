<?php

namespace App\Support;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder as EloquentBuilder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Http\Request;

class AdminDateRange
{
    public const SESSION_FROM = 'admin_date_from';
    public const SESSION_TO = 'admin_date_to';

    public function __construct(
        public readonly ?string $from = null,
        public readonly ?string $to = null,
    ) {}

    public static function fromRequest(Request $request): self
    {
        $from = self::normalizeDate($request->has('date_from') ? $request->input('date_from') : ($request->hasSession() ? $request->session()->get(self::SESSION_FROM) : null));
        $to = self::normalizeDate($request->has('date_to') ? $request->input('date_to') : ($request->hasSession() ? $request->session()->get(self::SESSION_TO) : null));

        if ($from !== null && $to !== null && $from > $to) {
            [$from, $to] = [$to, $from];
        }

        return new self($from, $to);
    }

    public static function saveToSession(Request $request, ?string $from, ?string $to): self
    {
        $normalizedFrom = self::normalizeDate($from);
        $normalizedTo = self::normalizeDate($to);

        if ($normalizedFrom !== null && $normalizedTo !== null && $normalizedFrom > $normalizedTo) {
            [$normalizedFrom, $normalizedTo] = [$normalizedTo, $normalizedFrom];
        }

        if ($request->hasSession()) {
            if ($normalizedFrom === null && $normalizedTo === null) {
                $request->session()->forget([self::SESSION_FROM, self::SESSION_TO]);
            } else {
                $request->session()->put(self::SESSION_FROM, $normalizedFrom);
                $request->session()->put(self::SESSION_TO, $normalizedTo);
            }
        }

        return new self($normalizedFrom, $normalizedTo);
    }

    public function isActive(): bool
    {
        return $this->from !== null || $this->to !== null;
    }

    public function startDateTime(): ?CarbonImmutable
    {
        return $this->from ? CarbonImmutable::createFromFormat('Y-m-d', $this->from)?->startOfDay() : null;
    }

    public function endDateTime(): ?CarbonImmutable
    {
        return $this->to ? CarbonImmutable::createFromFormat('Y-m-d', $this->to)?->endOfDay() : null;
    }

    /**
     * Apply index-friendly range bounds on a timestamp column.
     *
     * @template TBuilder of EloquentBuilder|QueryBuilder
     * @param  TBuilder  $query
     * @return TBuilder
     */
    public function apply(EloquentBuilder|QueryBuilder $query, string $column = 'created_at'): EloquentBuilder|QueryBuilder
    {
        if ($start = $this->startDateTime()) {
            $query->where($column, '>=', $start);
        }

        if ($end = $this->endDateTime()) {
            $query->where($column, '<=', $end);
        }

        return $query;
    }

    /**
     * @return array{from: ?string, to: ?string}
     */
    public function toArray(): array
    {
        return [
            'from' => $this->from,
            'to' => $this->to,
        ];
    }

    private static function normalizeDate(mixed $value): ?string
    {
        if (! is_string($value)) {
            return null;
        }

        $trimmed = trim($value);
        if ($trimmed === '') {
            return null;
        }

        $parsed = CarbonImmutable::createFromFormat('Y-m-d', $trimmed);
        if ($parsed === false || $parsed->format('Y-m-d') !== $trimmed) {
            return null;
        }

        return $trimmed;
    }
}
