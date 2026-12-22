import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowDown,
    ArrowRight,
    ArrowUp,
    CheckCircle2,
    ChevronDown,
    Copy,
    GripVertical,
    MessageSquare,
    Phone,
    Quote,
    ShoppingBag,
    Sparkles,
    Star,
    Tag,
    Trash2,
    Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    LandingOrderWidget,
    type LandingDeliveryZone,
    type LandingPackageItem,
} from '@/components/storefront/LandingOrderWidget';

export type LandingSectionType =
    | 'brand_header'
    | 'video_hero'
    | 'hero'
    | 'features'
    | 'offer'
    | 'image_text'
    | 'testimonials'
    | 'faq'
    | 'cta'
    | 'divider'
    | 'package_order';

export interface LandingSection {
    id: string;
    type: LandingSectionType;
    data: Record<string, unknown>;
}

interface LandingPageRendererProps {
    sections: LandingSection[];
    isPreview?: boolean;
    selectedSectionId?: string | null;
    selectedElementKey?: string | null;
    dragOverIndex?: number | null;
    onSelectSection?: (id: string) => void;
    onSelectElement?: (sectionId: string, elementKey: string) => void;
    onDragStartSection?: (index: number) => void;
    onDragOverSection?: (e: React.DragEvent, index: number) => void;
    onDropSection?: (e: React.DragEvent, index: number) => void;
    onMoveSection?: (index: number, direction: -1 | 1) => void;
    onDuplicateSection?: (index: number) => void;
    onDeleteSection?: (index: number) => void;
    onUpdateSectionData?: (index: number, patch: Record<string, unknown>) => void;
}

const paddingClassMap: Record<string, string> = {
    compact: 'py-5 px-4 sm:py-6 sm:px-6',
    normal: 'py-8 px-5 sm:py-10 sm:px-8',
    spacious: 'py-12 px-6 sm:py-16 sm:px-12',
};

const alignClassMap: Record<string, string> = {
    left: 'text-left',
    center: 'text-center',
    right: 'text-right',
};

const radiusClassMap: Record<string, string> = {
    none: 'rounded-none',
    md: 'rounded-xl',
    '2xl': 'rounded-2xl',
};

export function LandingPageRenderer({
    sections,
    isPreview = false,
    selectedSectionId = null,
    selectedElementKey = null,
    dragOverIndex = null,
    onSelectSection,
    onSelectElement,
    onDragStartSection,
    onDragOverSection,
    onDropSection,
    onMoveSection,
    onDuplicateSection,
    onDeleteSection,
    onUpdateSectionData,
}: LandingPageRendererProps) {
    const [openFaq, setOpenFaq] = useState<string | null>(null);
    const [draggedInnerKey, setDraggedInnerKey] = useState<{ sectionIndex: number; key: string } | null>(null);

    if (sections.length === 0) {
        return (
            <div className="rounded-2xl border-2 border-dashed border-primary/30 bg-card p-12 text-center text-sm text-muted-foreground">
                Drag &amp; drop widgets here from the left panel to build your landing page.
            </div>
        );
    }

    const renderCtaLink = (href: string, label: string, variant: 'default' | 'secondary' = 'default') => {
        const safeHref = href || '/products';
        if (isPreview) {
            return (
                <Button type="button" variant={variant} className="gap-1.5">
                    {label || 'Shop Now'}
                    <ArrowRight className="h-4 w-4" />
                </Button>
            );
        }

        return (
            <Link href={safeHref}>
                <Button variant={variant} className="gap-1.5">
                    {label || 'Shop Now'}
                    <ArrowRight className="h-4 w-4" />
                </Button>
            </Link>
        );
    };

    const moveInnerElement = (
        sectionIndex: number,
        order: string[],
        fromKey: string,
        toKeyOrDelta: string | -1 | 1
    ) => {
        const fromIdx = order.indexOf(fromKey);
        if (fromIdx === -1) return;
        const toIdx =
            typeof toKeyOrDelta === 'number' ? fromIdx + toKeyOrDelta : order.indexOf(toKeyOrDelta);
        if (toIdx < 0 || toIdx >= order.length || fromIdx === toIdx) return;

        const nextOrder = [...order];
        const [moved] = nextOrder.splice(fromIdx, 1);
        nextOrder.splice(toIdx, 0, moved);
        onUpdateSectionData?.(sectionIndex, { elementOrder: nextOrder });
    };

    interface ElementStyleConfig {
        color?: string;
        bgColor?: string;
        align?: string;
        fontSizePx?: number | string;
        fontWeight?: string;
        width?: string;
        radius?: string;
        icon?: string;
    }

    const getElementStyle = (section: LandingSection, key: string): ElementStyleConfig => {
        const map = (section.data?.elementStyles ?? {}) as Record<string, ElementStyleConfig>;
        return map[key] ?? {};
    };

    const renderButtonIcon = (iconName?: string) => {
        switch (iconName) {
            case 'cart':
                return <ShoppingBag className="h-4 w-4" />;
            case 'zap':
                return <Zap className="h-4 w-4" />;
            case 'sparkles':
                return <Sparkles className="h-4 w-4" />;
            case 'phone':
                return <Phone className="h-4 w-4" />;
            case 'none':
                return null;
            case 'arrow':
            default:
                return <ArrowRight className="h-4 w-4" />;
        }
    };

    const renderStyledCtaButton = (
        href: string,
        label: string,
        style: ElementStyleConfig,
        variant: 'default' | 'secondary' = 'default'
    ) => {
        const widthClass = style.width === 'full' ? 'w-full' : '';
        const radiusClass =
            style.radius === 'full'
                ? 'rounded-full'
                : style.radius === 'md'
                  ? 'rounded-md'
                  : 'rounded-xl';
        const btnStyle: React.CSSProperties = {
            ...(style.bgColor ? { backgroundColor: style.bgColor } : {}),
            ...(style.color ? { color: style.color } : {}),
            ...(style.fontSizePx ? { fontSize: `${Math.max(10, Number(style.fontSizePx))}px` } : {}),
            ...(style.fontWeight ? { fontWeight: style.fontWeight } : {}),
        };
        const iconNode = renderButtonIcon(style.icon);

        if (isPreview) {
            return (
                <Button type="button" variant={variant} style={btnStyle} className={`gap-1.5 ${widthClass} ${radiusClass}`}>
                    <span>{label || 'Order Now'}</span>
                    {iconNode}
                </Button>
            );
        }

        return (
            <Link href={href || '/products'} className={style.width === 'full' ? 'block w-full' : undefined}>
                <Button variant={variant} style={btnStyle} className={`gap-1.5 ${widthClass} ${radiusClass}`}>
                    <span>{label || 'Order Now'}</span>
                    {iconNode}
                </Button>
            </Link>
        );
    };

    const getElementInlineStyle = (style: ElementStyleConfig): React.CSSProperties => ({
        ...(style.color ? { color: style.color } : {}),
        ...(style.bgColor ? { backgroundColor: style.bgColor } : {}),
        ...(style.fontSizePx ? { fontSize: `${Math.max(10, Number(style.fontSizePx))}px`, lineHeight: 1.3 } : {}),
        ...(style.fontWeight ? { fontWeight: Number(style.fontWeight) || style.fontWeight } : {}),
        ...(style.radius === 'full'
            ? { borderRadius: '9999px' }
            : style.radius === 'md'
              ? { borderRadius: '0.5rem' }
              : style.radius === 'xl'
                ? { borderRadius: '0.75rem' }
                : {}),
    });

    const wrapInnerElement = (
        section: LandingSection,
        sectionIndex: number,
        order: string[],
        key: string,
        label: string,
        node: React.ReactNode
    ) => {
        if (!node) return null;
        const elStyle = getElementStyle(section, key);
        const alignClass =
            elStyle.align === 'center'
                ? 'text-center'
                : elStyle.align === 'right'
                  ? 'text-right'
                  : elStyle.align === 'left'
                    ? 'text-left'
                    : '';

        const styledNode = <div className={`w-full ${alignClass}`}>{node}</div>;

        if (!isPreview) return <React.Fragment key={key}>{styledNode}</React.Fragment>;

        const pos = order.indexOf(key);
        const isElementSelected = selectedSectionId === section.id && selectedElementKey === key;

        return (
            <div
                key={key}
                draggable
                onClick={(e) => {
                    e.stopPropagation();
                    onSelectElement?.(section.id, key);
                }}
                onDragStart={(e) => {
                    e.stopPropagation();
                    e.dataTransfer.setData('text/plain', `inner:${sectionIndex}:${key}`);
                    setDraggedInnerKey({ sectionIndex, key });
                }}
                onDragOver={(e) => {
                    if (draggedInnerKey && draggedInnerKey.sectionIndex === sectionIndex) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                }}
                onDrop={(e) => {
                    if (draggedInnerKey && draggedInnerKey.sectionIndex === sectionIndex) {
                        e.preventDefault();
                        e.stopPropagation();
                        moveInnerElement(sectionIndex, order, draggedInnerKey.key, key);
                        setDraggedInnerKey(null);
                    }
                }}
                onDragEnd={() => setDraggedInnerKey(null)}
                className={`group/item relative rounded-lg transition-all ${
                    isElementSelected
                        ? 'ring-2 ring-emerald-400 ring-offset-1'
                        : 'hover:ring-1 hover:ring-emerald-400/80'
                }`}
            >
                <div
                    className={`absolute -top-2.5 right-1 z-20 flex items-center gap-0.5 rounded-full bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow-sm transition-opacity ${
                        isElementSelected ? 'opacity-100' : 'opacity-0 group-hover/item:opacity-100'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <GripVertical className="h-3 w-3 cursor-grab opacity-75" />
                    <span className="mr-0.5 uppercase">{label}</span>
                    <button
                        type="button"
                        disabled={pos <= 0}
                        onClick={() => moveInnerElement(sectionIndex, order, key, -1)}
                        className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
                        title="Move up"
                    >
                        <ArrowUp className="h-2.5 w-2.5" />
                    </button>
                    <button
                        type="button"
                        disabled={pos === -1 || pos >= order.length - 1}
                        onClick={() => moveInnerElement(sectionIndex, order, key, 1)}
                        className="rounded p-0.5 hover:bg-white/20 disabled:opacity-30"
                        title="Move down"
                    >
                        <ArrowDown className="h-2.5 w-2.5" />
                    </button>
                </div>
                {styledNode}
            </div>
        );
    };

    const renderSectionBody = (section: LandingSection, sectionIndex: number) => {
        const d = section.data ?? {};
        const paddingClass = paddingClassMap[String(d.paddingY || 'normal')] ?? paddingClassMap.normal;
        const alignClass = alignClassMap[String(d.textAlign || 'left')] ?? alignClassMap.left;
        const radiusClass = radiusClassMap[String(d.borderRadius || '2xl')] ?? radiusClassMap['2xl'];
        const customBg = d.bgColor ? String(d.bgColor) : undefined;
        const customText = d.textColor ? String(d.textColor) : undefined;

        if (section.type === 'brand_header') {
            const iconText = String(d.iconText ?? '');
            const brandName = String(d.brandName ?? '');
            const tagline = String(d.tagline ?? '');
            const badge1 = String(d.badge1 ?? '');
            const badge2 = String(d.badge2 ?? '');
            const bgColor = String(d.bgColor || '#1a1a2e');
            const accentColor = String(d.accentColor || '#d4af37');

            return (
                <header
                    style={{
                        background: `linear-gradient(180deg, #0f0f1d 0%, ${bgColor} 100%)`,
                        borderBottom: `3px solid ${accentColor}`,
                        ...(customText ? { color: customText } : {}),
                    }}
                    className={`${radiusClass} p-3.5 text-white shadow-md`}
                >
                    <div className="flex flex-col items-stretch justify-between gap-2.5 @min-[580px]:flex-row @min-[580px]:items-center @min-[580px]:gap-3.5">
                        {(iconText || brandName || tagline) && (
                            <div className="flex items-center justify-center gap-2.5 text-left @min-[580px]:justify-start">
                                {iconText && (
                                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-xl shadow-xs @min-[580px]:h-12 @min-[580px]:w-12 @min-[580px]:text-2xl">
                                        {iconText}
                                    </span>
                                )}
                                {(brandName || tagline) && (
                                    <div className="min-w-0">
                                        {brandName && (
                                            <p className="text-lg font-extrabold leading-tight text-[#fdf6e2] @min-[580px]:text-xl">
                                                {brandName}
                                            </p>
                                        )}
                                        {tagline && (
                                            <p className="mt-0.5 text-[11px] leading-snug text-[#dcd6c5] @min-[580px]:text-xs">{tagline}</p>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                        {(badge1 || badge2) && (
                            <div className="flex w-full shrink-0 flex-nowrap items-center justify-between gap-1.5 @min-[580px]:w-auto @min-[580px]:justify-end @min-[580px]:gap-2">
                                {badge1 && (
                                    <span className="flex-1 whitespace-nowrap rounded-lg border border-rose-400/70 bg-[#b71c1c] px-2 py-1.5 text-center text-xs font-extrabold text-white shadow-xs @min-[580px]:flex-initial @min-[580px]:px-3">
                                        {badge1}
                                    </span>
                                )}
                                {badge2 && (
                                    <span
                                        style={{ borderColor: accentColor }}
                                        className="flex-1 whitespace-nowrap rounded-lg border bg-white/10 px-2 py-1.5 text-center text-xs font-extrabold text-white @min-[580px]:flex-initial @min-[580px]:px-3"
                                    >
                                        {badge2}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </header>
            );
        }

        if (section.type === 'video_hero') {
            const title = String(d.title ?? '');
            const subtitle = String(d.subtitle ?? '');
            const videoUrl = String(d.videoUrl ?? '');
            const priceTitle = String(d.priceTitle ?? '');
            const priceLabel = String(d.priceLabel ?? '');
            const oldPriceLabel = String(d.oldPriceLabel ?? '');
            const callPhone = String(d.callPhone ?? '');
            const whatsappPhone = String(d.whatsappPhone ?? '').replace(/\D+/g, '');
            const ctaLabel = String(d.ctaLabel ?? '');
            const trustItems = Array.isArray(d.trustItems)
                ? (d.trustItems as string[]).filter((t) => String(t).trim() !== '')
                : [];
            const accentColor = String(d.accentColor || '#d4af37');
            const primaryColor = String(d.bgColor || '#1a1a2e');

            const vhTitleStyle = getElementStyle(section, 'title');
            const vhSubStyle = getElementStyle(section, 'subtitle');
            const vhPriceStyle = getElementStyle(section, 'price');
            const vhCtaStyle = getElementStyle(section, 'cta');
            const defaultOrder = ['title', 'subtitle', 'video', 'price', 'contact', 'cta', 'trust'];
            const order = Array.isArray(d.elementOrder) && d.elementOrder.length > 0
                ? (d.elementOrder as string[])
                : defaultOrder;

            const elements: Record<string, { label: string; node: React.ReactNode }> = {
                title: {
                    label: 'Title',
                    node: title ? (
                        <h2
                            style={getElementInlineStyle(vhTitleStyle)}
                            className={`${vhTitleStyle.fontSizePx ? '' : 'text-lg sm:text-xl'} ${vhTitleStyle.fontWeight ? '' : 'font-extrabold'} leading-snug text-slate-900`}
                        >
                            {title}
                        </h2>
                    ) : null,
                },
                subtitle: {
                    label: 'Subtitle',
                    node: subtitle ? (
                        <p
                            style={getElementInlineStyle(vhSubStyle)}
                            className={`${vhSubStyle.fontSizePx ? '' : 'text-xs sm:text-sm'} leading-relaxed text-[#61522f]`}
                        >
                            {subtitle}
                        </p>
                    ) : null,
                },
                video: {
                    label: 'Video',
                    node: videoUrl ? (
                        <div
                            style={{ borderColor: accentColor }}
                            className="aspect-video w-full overflow-hidden rounded-xl border-2 bg-black shadow-sm"
                        >
                            <iframe
                                src={videoUrl}
                                title={title || 'Video'}
                                allowFullScreen
                                className="h-full w-full border-0"
                            />
                        </div>
                    ) : null,
                },
                price: {
                    label: 'Price Box',
                    node: priceTitle || priceLabel || oldPriceLabel ? (
                        <div
                            style={{ borderColor: accentColor }}
                            className="rounded-xl border-2 border-dashed bg-[#fffcf2] p-3 text-center"
                        >
                            {priceTitle && <p className="text-xs font-bold text-slate-800">{priceTitle}</p>}
                            {(priceLabel || oldPriceLabel) && (
                                <div
                                    style={getElementInlineStyle(vhPriceStyle)}
                                    className="mt-1 flex items-baseline justify-center gap-2 font-mono text-2xl font-extrabold text-rose-700"
                                >
                                    {priceLabel && <span>{priceLabel}</span>}
                                    {oldPriceLabel && (
                                        <span className="text-sm font-normal text-slate-400 line-through">
                                            {oldPriceLabel}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    ) : null,
                },
                contact: {
                    label: 'Call & WA',
                    node: callPhone || whatsappPhone ? (
                        <div className={`grid gap-2 ${callPhone && whatsappPhone ? 'grid-cols-2' : 'grid-cols-1'}`}>
                            {callPhone && (
                                <a
                                    href={isPreview ? undefined : `tel:${callPhone}`}
                                    onClick={(e) => isPreview && e.preventDefault()}
                                    className="flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2.5 text-xs font-bold text-white shadow-xs"
                                >
                                    <Phone className="h-3.5 w-3.5" />
                                    সরাসরি কল করুন
                                </a>
                            )}
                            {whatsappPhone && (
                                <a
                                    href={isPreview ? undefined : `https://wa.me/${whatsappPhone}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => isPreview && e.preventDefault()}
                                    className="flex items-center justify-center gap-1.5 rounded-xl bg-[#25D366] px-3 py-2.5 text-xs font-bold text-white shadow-xs"
                                >
                                    <MessageSquare className="h-3.5 w-3.5" />
                                    WhatsApp
                                </a>
                            )}
                        </div>
                    ) : null,
                },
                cta: {
                    label: 'Order Btn',
                    node: ctaLabel ? (
                        <a
                            href="#lp-checkout-section"
                            onClick={(e) => {
                                if (isPreview) {
                                    e.preventDefault();
                                    return;
                                }
                                const el = document.getElementById('lp-checkout-section');
                                if (el) {
                                    e.preventDefault();
                                    el.scrollIntoView({ behavior: 'smooth' });
                                }
                            }}
                            style={{
                                background: vhCtaStyle.bgColor
                                    ? vhCtaStyle.bgColor
                                    : 'linear-gradient(180deg, #e53935 0%, #b71c1c 100%)',
                                ...(vhCtaStyle.color ? { color: vhCtaStyle.color } : {}),
                                ...(vhCtaStyle.fontSizePx ? { fontSize: `${Math.max(10, Number(vhCtaStyle.fontSizePx))}px` } : {}),
                                ...(vhCtaStyle.fontWeight ? { fontWeight: Number(vhCtaStyle.fontWeight) || vhCtaStyle.fontWeight } : {}),
                            }}
                            className="block w-full rounded-lg px-4 py-3.5 text-center text-base font-extrabold text-white shadow-md transition-opacity hover:opacity-95"
                        >
                            {ctaLabel}
                        </a>
                    ) : null,
                },
                trust: {
                    label: 'Trust Grid',
                    node: trustItems.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2 text-center @min-[580px]:grid-cols-4">
                            {trustItems.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="rounded-md border border-dashed border-[#e2d7b5] bg-[#fffcf2] px-2 py-2.5 text-xs font-bold text-[#1a1a2e]"
                                >
                                    {item}
                                </div>
                            ))}
                        </div>
                    ) : null,
                },
            };

            return (
                <section
                    style={{ borderColor: accentColor }}
                    className={`${radiusClass} border bg-white p-4 text-center shadow-xs sm:p-5`}
                >
                    <div className="space-y-3.5">
                        {order.map((key) => {
                            const entry = elements[key];
                            return entry ? wrapInnerElement(section, sectionIndex, order, key, entry.label, entry.node) : null;
                        })}
                    </div>
                </section>
            );
        }

        if (section.type === 'package_order') {
            return (
                <LandingOrderWidget
                    heading={String(d.heading || 'অর্ডার করতে নিচের তথ্য দিন')}
                    subheading={String(d.subheading || 'পণ্য হাতে পেয়ে চেক করে সম্পূর্ণ মূল্য ডেলিভারিম্যানকে পরিশোধ করবেন')}
                    packages={Array.isArray(d.packages) ? (d.packages as LandingPackageItem[]) : []}
                    deliveryZones={Array.isArray(d.deliveryZones) ? (d.deliveryZones as LandingDeliveryZone[]) : []}
                    submitLabel={String(d.submitLabel || 'অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)')}
                    accentColor={String(d.accentColor || '#d4af37')}
                    primaryColor={String(d.primaryColor || '#1a1a2e')}
                    isPreview={isPreview}
                />
            );
        }

        if (section.type === 'hero') {
            const gradient = String(d.gradient || 'from-slate-900 via-indigo-950 to-slate-900');
            const badge = String(d.badge ?? '');
            const title = String(d.title ?? '');
            const subtitle = String(d.subtitle ?? '');
            const ctaLabel = String(d.ctaLabel ?? '');
            const ctaHref = String(d.ctaHref || '/products');
            const imageUrl = String(d.imageUrl ?? '');
            const defaultOrder = ['badge', 'title', 'subtitle', 'cta', 'image'];
            const order = Array.isArray(d.elementOrder) && d.elementOrder.length > 0
                ? (d.elementOrder as string[])
                : defaultOrder;

            const badgeStyle = getElementStyle(section, 'badge');
            const titleStyle = getElementStyle(section, 'title');
            const subtitleStyle = getElementStyle(section, 'subtitle');
            const ctaStyle = getElementStyle(section, 'cta');
            const imageStyle = getElementStyle(section, 'image');

            const elements: Record<string, { label: string; node: React.ReactNode }> = {
                badge: {
                    label: 'Badge',
                    node: badge ? (
                        <div>
                            <span
                                style={getElementInlineStyle(badgeStyle)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs"
                            >
                                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                                {badge}
                            </span>
                        </div>
                    ) : null,
                },
                title: {
                    label: 'Title',
                    node: title ? (
                        <h1
                            style={getElementInlineStyle(titleStyle)}
                            className={`${titleStyle.fontSizePx ? '' : 'text-2xl sm:text-4xl'} ${titleStyle.fontWeight ? '' : 'font-bold'} tracking-tight ${titleStyle.bgColor ? 'rounded-xl px-3 py-1.5' : ''}`}
                        >
                            {title}
                        </h1>
                    ) : null,
                },
                subtitle: {
                    label: 'Subtitle',
                    node: subtitle ? (
                        <p
                            style={getElementInlineStyle(subtitleStyle)}
                            className={`${subtitleStyle.fontSizePx ? '' : 'text-sm sm:text-base'} leading-relaxed opacity-85 ${subtitleStyle.bgColor ? 'rounded-xl px-3 py-1.5' : ''}`}
                        >
                            {subtitle}
                        </p>
                    ) : null,
                },
                cta: {
                    label: 'Button',
                    node: ctaLabel ? (
                        <div
                            className={`flex w-full ${
                                (ctaStyle.align ?? d.textAlign) === 'center'
                                    ? 'justify-center'
                                    : (ctaStyle.align ?? d.textAlign) === 'right'
                                      ? 'justify-end'
                                      : 'justify-start'
                            }`}
                        >
                            {renderStyledCtaButton(ctaHref, ctaLabel, ctaStyle)}
                        </div>
                    ) : null,
                },
                image: {
                    label: 'Image',
                    node: imageUrl ? (
                        <div
                            style={getElementInlineStyle(imageStyle)}
                            className="overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-2"
                        >
                            <img src={imageUrl} alt={title} className="aspect-video w-full rounded-xl object-cover" />
                        </div>
                    ) : null,
                },
            };

            return (
                <section
                    style={customBg || customText ? { background: customBg, color: customText } : undefined}
                    className={`overflow-hidden ${radiusClass} ${
                        customBg ? '' : `bg-linear-to-br ${gradient}`
                    } ${paddingClass} ${alignClass} text-white shadow-sm`}
                >
                    <div className="space-y-4">
                        {order.map((key) => {
                            const entry = elements[key];
                            return entry ? wrapInnerElement(section, sectionIndex, order, key, entry.label, entry.node) : null;
                        })}
                    </div>
                </section>
            );
        }

        if (section.type === 'features') {
            const heading = String(d.heading ?? '');
            const items = Array.isArray(d.items)
                ? (d.items as Array<{ title?: string; description?: string }>)
                : [];

            return (
                <section
                    style={customBg || customText ? { background: customBg, color: customText } : undefined}
                    className={`${radiusClass} border border-[#e2d7b5] bg-white p-4 shadow-xs sm:p-5 space-y-3`}
                >
                    {heading && (
                        <h2 className="border-b-2 border-[#e2d7b5] pb-2 text-left text-base font-extrabold text-[#1a1a2e] sm:text-lg">
                            {heading}
                        </h2>
                    )}
                    <div className="grid grid-cols-1 gap-2 @min-[580px]:grid-cols-2">
                        {items.map((item, idx) => (
                            <div
                                key={`${section.id}-feat-${idx}`}
                                className="flex items-center gap-2.5 rounded-lg border border-[#ffcdd2] bg-[#fffafa] px-3 py-2.5 transition-colors hover:border-[#b71c1c]"
                            >
                                <span className="shrink-0 text-base font-black text-[#d4af37]">✓</span>
                                <div className="min-w-0">
                                    <h3 className="text-sm font-extrabold leading-snug text-[#b71c1c]">
                                        {item.title || `Feature ${idx + 1}`}
                                    </h3>
                                    {item.description && (
                                        <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                                            {item.description}
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        if (section.type === 'offer') {
            const badge = String(d.badge ?? '');
            const title = String(d.title ?? '');
            const description = String(d.description ?? '');
            const priceLabel = String(d.priceLabel ?? '');
            const originalPriceLabel = String(d.originalPriceLabel ?? '');
            const ctaLabel = String(d.ctaLabel ?? '');
            const ctaHref = String(d.ctaHref || '/products');
            const imageUrl = String(d.imageUrl ?? '');
            const defaultOrder = ['badge', 'title', 'description', 'price', 'cta', 'image'];
            const order = Array.isArray(d.elementOrder) && d.elementOrder.length > 0
                ? (d.elementOrder as string[])
                : defaultOrder;

            const offerBadgeStyle = getElementStyle(section, 'badge');
            const offerTitleStyle = getElementStyle(section, 'title');
            const offerDescStyle = getElementStyle(section, 'description');
            const offerPriceStyle = getElementStyle(section, 'price');

            const elements: Record<string, { label: string; node: React.ReactNode }> = {
                badge: {
                    label: 'Badge',
                    node: badge ? (
                        <div>
                            <span
                                style={getElementInlineStyle(offerBadgeStyle)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3 py-1 text-xs font-bold text-white"
                            >
                                <Tag className="h-3.5 w-3.5" />
                                {badge}
                            </span>
                        </div>
                    ) : null,
                },
                title: {
                    label: 'Title',
                    node: title ? (
                        <h2
                            style={getElementInlineStyle(offerTitleStyle)}
                            className={`${offerTitleStyle.fontSizePx ? '' : 'text-xl sm:text-3xl'} ${offerTitleStyle.fontWeight ? '' : 'font-bold'}`}
                        >
                            {title}
                        </h2>
                    ) : null,
                },
                description: {
                    label: 'Text',
                    node: description ? (
                        <p
                            style={getElementInlineStyle(offerDescStyle)}
                            className={`${offerDescStyle.fontSizePx ? '' : 'text-xs sm:text-sm'} leading-relaxed opacity-80`}
                        >
                            {description}
                        </p>
                    ) : null,
                },
                price: {
                    label: 'Price',
                    node: priceLabel || originalPriceLabel ? (
                        <div className="flex flex-wrap items-baseline gap-3">
                            {priceLabel && (
                                <span
                                    style={getElementInlineStyle(offerPriceStyle)}
                                    className={`font-mono ${offerPriceStyle.fontSizePx ? '' : 'text-2xl'} ${offerPriceStyle.fontWeight ? '' : 'font-bold'} text-primary`}
                                >
                                    {priceLabel}
                                </span>
                            )}
                            {originalPriceLabel && (
                                <span className="font-mono text-sm opacity-50 line-through">{originalPriceLabel}</span>
                            )}
                        </div>
                    ) : null,
                },
                cta: {
                    label: 'Button',
                    node: ctaLabel ? (
                        <div className="flex w-full">
                            {renderStyledCtaButton(ctaHref, ctaLabel, getElementStyle(section, 'cta'))}
                        </div>
                    ) : null,
                },
                image: {
                    label: 'Image',
                    node: imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={title}
                            className="aspect-square w-full rounded-2xl border border-amber-200 object-cover"
                        />
                    ) : null,
                },
            };

            return (
                <section
                    style={customBg || customText ? { background: customBg, color: customText } : undefined}
                    className={`overflow-hidden ${radiusClass} border border-amber-200 ${
                        customBg ? '' : 'bg-linear-to-br from-amber-50 via-white to-orange-50 text-slate-900'
                    } ${paddingClass} ${alignClass} shadow-xs`}
                >
                    <div className="space-y-4">
                        {order.map((key) => {
                            const entry = elements[key];
                            return entry ? wrapInnerElement(section, sectionIndex, order, key, entry.label, entry.node) : null;
                        })}
                    </div>
                </section>
            );
        }

        if (section.type === 'image_text') {
            const title = String(d.title || 'Crafted for Everyday Performance');
            const body = String(d.body || 'Describe your product story, materials, or unique selling points here.');
            const imageUrl = String(d.imageUrl || 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80');
            const ctaLabel = String(d.ctaLabel || '');
            const ctaHref = String(d.ctaHref || '/products');
            const defaultOrder = d.imagePosition === 'right' ? ['title', 'body', 'cta', 'image'] : ['image', 'title', 'body', 'cta'];
            const order = Array.isArray(d.elementOrder) && d.elementOrder.length > 0
                ? (d.elementOrder as string[])
                : defaultOrder;

            const itTitleStyle = getElementStyle(section, 'title');
            const itBodyStyle = getElementStyle(section, 'body');

            const elements: Record<string, { label: string; node: React.ReactNode }> = {
                image: {
                    label: 'Image',
                    node: <img src={imageUrl} alt={title} className="aspect-video w-full rounded-xl object-cover" />,
                },
                title: {
                    label: 'Title',
                    node: (
                        <h2
                            style={getElementInlineStyle(itTitleStyle)}
                            className={`${itTitleStyle.fontSizePx ? '' : 'text-xl sm:text-2xl'} ${itTitleStyle.fontWeight ? '' : 'font-bold'}`}
                        >
                            {title}
                        </h2>
                    ),
                },
                body: {
                    label: 'Text',
                    node: (
                        <p
                            style={getElementInlineStyle(itBodyStyle)}
                            className={`whitespace-pre-line ${itBodyStyle.fontSizePx ? '' : 'text-xs sm:text-sm'} leading-relaxed opacity-80`}
                        >
                            {body}
                        </p>
                    ),
                },
                cta: {
                    label: 'Button',
                    node: ctaLabel ? (
                        <div className="flex w-full pt-1">
                            {renderStyledCtaButton(ctaHref, ctaLabel, getElementStyle(section, 'cta'))}
                        </div>
                    ) : null,
                },
            };

            return (
                <section
                    style={customBg || customText ? { background: customBg, color: customText } : undefined}
                    className={`overflow-hidden ${radiusClass} border border-border ${
                        customBg ? '' : 'bg-card text-foreground'
                    } ${paddingClass} ${alignClass} shadow-2xs`}
                >
                    <div className="space-y-4">
                        {order.map((key) => {
                            const entry = elements[key];
                            return entry ? wrapInnerElement(section, sectionIndex, order, key, entry.label, entry.node) : null;
                        })}
                    </div>
                </section>
            );
        }

        if (section.type === 'testimonials') {
            const heading = String(d.heading || 'What Our Customers Say');
            const items = Array.isArray(d.items)
                ? (d.items as Array<{ quote?: string; author?: string; location?: string }>)
                : [];

            return (
                <section
                    style={customBg || customText ? { background: customBg, color: customText } : undefined}
                    className={`${radiusClass} ${customBg ? paddingClass : ''} space-y-4`}
                >
                    <h2 className="text-center text-xl font-bold sm:text-2xl">{heading}</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {items.map((item, idx) => (
                            <div
                                key={`${section.id}-test-${idx}`}
                                className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 text-foreground shadow-2xs"
                            >
                                <div>
                                    <div className="flex items-center gap-1 text-amber-500">
                                        {Array.from({ length: 5 }).map((_, sIdx) => (
                                            <Star key={sIdx} className="h-3.5 w-3.5 fill-current" />
                                        ))}
                                    </div>
                                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                        <Quote className="mr-1 inline h-3.5 w-3.5 text-primary/60" />
                                        {item.quote || 'Great product and super fast delivery!'}
                                    </p>
                                </div>
                                <div className="mt-4 border-t border-border pt-3 text-xs">
                                    <p className="font-bold text-foreground">{item.author || 'Happy Customer'}</p>
                                    {item.location && <p className="text-muted-foreground">{item.location}</p>}
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            );
        }

        if (section.type === 'faq') {
            const heading = String(d.heading || 'Frequently Asked Questions');
            const items = Array.isArray(d.items)
                ? (d.items as Array<{ question?: string; answer?: string }>)
                : [];

            return (
                <section
                    style={customBg || customText ? { background: customBg, color: customText } : undefined}
                    className={`${radiusClass} ${customBg ? paddingClass : ''} space-y-4`}
                >
                    <h2 className="text-center text-xl font-bold sm:text-2xl">{heading}</h2>
                    <div className="mx-auto max-w-3xl space-y-2.5">
                        {items.map((item, idx) => {
                            const key = `${section.id}-faq-${idx}`;
                            const isOpen = openFaq === key;
                            return (
                                <div key={key} className="overflow-hidden rounded-xl border border-border bg-card text-foreground">
                                    <button
                                        type="button"
                                        onClick={() => setOpenFaq(isOpen ? null : key)}
                                        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold"
                                    >
                                        <span>{item.question || `Question ${idx + 1}`}</span>
                                        <ChevronDown
                                            className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                                                isOpen ? 'rotate-180' : ''
                                            }`}
                                        />
                                    </button>
                                    {isOpen && (
                                        <div className="border-t border-border bg-muted/20 px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                            {item.answer || 'Answer goes here.'}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>
            );
        }

        if (section.type === 'divider') {
            const label = String(d.label || '');
            return (
                <div className="flex items-center gap-3 py-2">
                    <div className="h-px flex-1 bg-border" />
                    {label && <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>}
                    <div className="h-px flex-1 bg-border" />
                </div>
            );
        }

        // 'cta'
        const title = String(d.title || 'Ready to Order?');
        const subtitle = String(d.subtitle || '');
        const buttonLabel = String(d.buttonLabel || 'Shop Now');
        const buttonHref = String(d.buttonHref || '/products');

        return (
            <section
                style={customBg || customText ? { background: customBg, color: customText } : undefined}
                className={`${radiusClass} border border-border ${
                    customBg ? '' : 'bg-primary text-primary-foreground'
                } ${paddingClass} text-center shadow-sm`}
            >
                <h2 className="text-xl font-bold sm:text-3xl">{title}</h2>
                {subtitle && <p className="mx-auto mt-2 max-w-xl text-xs opacity-90 sm:text-sm">{subtitle}</p>}
                <div className="mt-5 flex justify-center">{renderCtaLink(buttonHref, buttonLabel, 'secondary')}</div>
            </section>
        );
    };

    return (
        <div className="@container space-y-6">
            {sections.map((section, index) => {
                const body = renderSectionBody(section, index);
                if (!isPreview) {
                    return <React.Fragment key={section.id}>{body}</React.Fragment>;
                }

                const isSelected = selectedSectionId === section.id;
                const isDragOver = dragOverIndex === index;

                return (
                    <div
                        key={section.id}
                        draggable
                        onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', String(index));
                            onDragStartSection?.(index);
                        }}
                        onDragOver={(e) => onDragOverSection?.(e, index)}
                        onDrop={(e) => onDropSection?.(e, index)}
                        onClick={() => onSelectSection?.(section.id)}
                        className={`group relative cursor-pointer rounded-2xl transition-all ${
                            isSelected
                                ? 'ring-2 ring-primary ring-offset-2'
                                : 'hover:ring-2 hover:ring-primary/40 hover:ring-offset-2'
                        } ${isDragOver ? 'border-t-4 border-primary pt-2' : ''}`}
                    >
                        {/* Elementor-style Floating Block Toolbar */}
                        <div
                            className={`absolute -top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground shadow-md transition-opacity ${
                                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                            }`}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <GripVertical className="h-3.5 w-3.5 cursor-grab opacity-80" />
                            <span className="mr-1 uppercase">{section.type.replace('_', ' ')}</span>
                            <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => onMoveSection?.(index, -1)}
                                className="rounded p-0.5 hover:bg-white/20 disabled:opacity-40"
                                title="Move up"
                            >
                                <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                                type="button"
                                disabled={index === sections.length - 1}
                                onClick={() => onMoveSection?.(index, 1)}
                                className="rounded p-0.5 hover:bg-white/20 disabled:opacity-40"
                                title="Move down"
                            >
                                <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                                type="button"
                                onClick={() => onDuplicateSection?.(index)}
                                className="rounded p-0.5 hover:bg-white/20"
                                title="Duplicate block"
                            >
                                <Copy className="h-3 w-3" />
                            </button>
                            <button
                                type="button"
                                disabled={sections.length <= 1}
                                onClick={() => onDeleteSection?.(index)}
                                className="rounded p-0.5 hover:bg-rose-500 disabled:opacity-40"
                                title="Delete block"
                            >
                                <Trash2 className="h-3 w-3" />
                            </button>
                        </div>

                        {body}
                    </div>
                );
            })}
        </div>
    );
}
