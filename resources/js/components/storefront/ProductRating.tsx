import React from 'react';
import { Star } from 'lucide-react';

interface ProductRatingProps {
    rating: number;
    reviewsCount?: number;
}

export function ProductRating({ rating, reviewsCount }: ProductRatingProps) {
    return (
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-medium text-foreground">{rating.toFixed(1)}</span>
            {reviewsCount !== undefined && <span>({reviewsCount})</span>}
        </div>
    );
}
