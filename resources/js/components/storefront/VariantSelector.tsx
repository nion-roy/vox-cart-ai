import React, { useMemo } from 'react';
import type { ProductVariant } from '@/types';

interface VariantSelectorProps {
    variants: ProductVariant[];
    selectedVariant: ProductVariant | null;
    onSelectVariant: (variant: ProductVariant) => void;
}

export function VariantSelector({
    variants,
    selectedVariant,
    onSelectVariant,
}: VariantSelectorProps) {
    const attributeKeys = useMemo(() => {
        const keys: string[] = [];
        for (const variant of variants) {
            if (!variant.attributes) continue;
            for (const key of Object.keys(variant.attributes)) {
                if (variant.attributes[key] && !keys.includes(key)) {
                    keys.push(key);
                }
            }
        }
        return keys;
    }, [variants]);

    const valuesByKey = useMemo(() => {
        const map: Record<string, string[]> = {};
        for (const key of attributeKeys) {
            const vals: string[] = [];
            for (const variant of variants) {
                const val = variant.attributes?.[key];
                if (val && !vals.includes(val)) {
                    vals.push(val);
                }
            }
            map[key] = vals;
        }
        return map;
    }, [attributeKeys, variants]);

    if (variants.length === 0) return null;

    // Fallback when variants have no structured attributes
    if (attributeKeys.length === 0) {
        return (
            <div className="space-y-2">
                <div className="text-xs font-medium text-foreground sm:text-sm">Variant:</div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {variants.map((variant) => {
                        const outOfStock = variant.available_stock <= 0;
                        const isSelected = selectedVariant?.id === variant.id;
                        return (
                            <button
                                key={variant.id}
                                type="button"
                                disabled={outOfStock}
                                onClick={() => onSelectVariant(variant)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                    outOfStock
                                        ? 'cursor-not-allowed border-border bg-muted/50 text-muted-foreground line-through opacity-50'
                                        : isSelected
                                          ? 'cursor-pointer border-primary bg-primary/5 text-primary'
                                          : 'cursor-pointer border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted'
                                }`}
                            >
                                {variant.name}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    const currentAttrs: Record<string, string> = selectedVariant?.attributes ?? {};

    const handleSelectAttribute = (attrKey: string, val: string) => {
        const otherKeys = attributeKeys.filter((k) => k !== attrKey);

        // 1. Exact match with all other currently selected attributes (prefer in-stock)
        const exactMatches = variants.filter(
            (v) =>
                v.attributes?.[attrKey] === val &&
                otherKeys.every((k) => !currentAttrs[k] || v.attributes?.[k] === currentAttrs[k])
        );
        const exactInStock = exactMatches.find((v) => v.available_stock > 0);
        if (exactInStock) {
            onSelectVariant(exactInStock);
            return;
        }
        if (exactMatches[0]) {
            onSelectVariant(exactMatches[0]);
            return;
        }

        // 2. Fallback: find best variant that has attrKey === val (prefer in-stock)
        const attrMatches = variants.filter((v) => v.attributes?.[attrKey] === val);
        const bestInStock = attrMatches.find((v) => v.available_stock > 0);
        if (bestInStock) {
            onSelectVariant(bestInStock);
            return;
        }
        if (attrMatches[0]) {
            onSelectVariant(attrMatches[0]);
        }
    };

    return (
        <div className="space-y-3">
            {attributeKeys.map((attrKey, attrIndex) => {
                const values = valuesByKey[attrKey] ?? [];
                const activeValue = currentAttrs[attrKey];

                return (
                    <div key={attrKey} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-xs sm:text-sm">
                            <span className="font-medium text-foreground">{attrKey}:</span>
                            {activeValue && (
                                <span className="font-semibold text-primary">{activeValue}</span>
                            )}
                        </div>
                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                            {values.map((val) => {
                                const matchingVariants = variants.filter((v) => {
                                    if (v.attributes?.[attrKey] !== val) return false;
                                    if (attrIndex === 0) return true;
                                    return attributeKeys
                                        .slice(0, attrIndex)
                                        .every(
                                            (prevKey) =>
                                                !currentAttrs[prevKey] ||
                                                v.attributes?.[prevKey] === currentAttrs[prevKey]
                                        );
                                });

                                const existsForSelection = matchingVariants.length > 0;
                                const hasStock = matchingVariants.some((v) => v.available_stock > 0);
                                const isDisabled = !existsForSelection || !hasStock;
                                const isSelected = activeValue === val && existsForSelection;

                                return (
                                    <button
                                        key={val}
                                        type="button"
                                        disabled={isDisabled}
                                        onClick={() => handleSelectAttribute(attrKey, val)}
                                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                            isDisabled
                                                ? 'cursor-not-allowed border-border bg-muted/50 text-muted-foreground line-through opacity-45'
                                                : isSelected
                                                  ? 'cursor-pointer border-primary bg-primary/5 text-primary'
                                                  : 'cursor-pointer border-border bg-card text-foreground hover:border-primary/50 hover:bg-muted'
                                        }`}
                                    >
                                        {val}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
}
