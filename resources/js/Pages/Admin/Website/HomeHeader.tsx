import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Plus,
    Save,
    Trash2,
    Sparkles,
    Eye,
    ArrowRight,
    Mic,
    ChevronLeft,
    ChevronRight,
    Zap,
    ShieldCheck,
    Truck,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type PromoMode = 'text' | 'image' | 'video';

interface HeroSlideConfig {
    badge: string;
    title: string;
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    secondaryVoice: boolean;
    gradient: string;
    productSource: 'featured' | 'trending' | 'new_arrivals';
}

interface HomeHeaderConfig {
    slides: HeroSlideConfig[];
    promo_cards: {
        voice: {
            mode?: PromoMode;
            mediaUrl?: string;
            badge: string;
            title: string;
            subtitle: string;
        };
        deals: {
            mode?: PromoMode;
            mediaUrl?: string;
            badge: string;
            title: string;
            href: string;
            highlights: string[];
        };
    };
}

const GRADIENT_PRESETS = [
    { label: 'Emerald Dark', value: 'from-emerald-950 via-[#06231d] to-teal-900' },
    { label: 'Slate Indigo', value: 'from-slate-900 via-indigo-950 to-slate-900' },
    { label: 'Zinc Neutral', value: 'from-zinc-900 via-neutral-800 to-zinc-900' },
    { label: 'Violet Royal', value: 'from-purple-950 via-indigo-950 to-slate-900' },
];

export default function HomeHeader({ homeHeader }: { homeHeader: HomeHeaderConfig }) {
    const [slides, setSlides] = useState<HeroSlideConfig[]>(homeHeader.slides);
    const [voicePromo, setVoicePromo] = useState({
        mode: (homeHeader.promo_cards.voice.mode ?? 'text') as PromoMode,
        mediaUrl: homeHeader.promo_cards.voice.mediaUrl ?? '',
        badge: homeHeader.promo_cards.voice.badge ?? '',
        title: homeHeader.promo_cards.voice.title ?? '',
        subtitle: homeHeader.promo_cards.voice.subtitle ?? '',
    });
    const [dealsPromo, setDealsPromo] = useState({
        mode: (homeHeader.promo_cards.deals.mode ?? 'text') as PromoMode,
        mediaUrl: homeHeader.promo_cards.deals.mediaUrl ?? '',
        badge: homeHeader.promo_cards.deals.badge ?? '',
        title: homeHeader.promo_cards.deals.title ?? '',
        href: homeHeader.promo_cards.deals.href ?? '/products',
        highlights: homeHeader.promo_cards.deals.highlights ?? [],
    });
    const [saving, setSaving] = useState(false);
    const [previewSlideIdx, setPreviewSlideIdx] = useState(0);

    const updateSlide = (idx: number, patch: Partial<HeroSlideConfig>) => {
        setSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
    };

    const addSlide = () => {
        if (slides.length >= 6) return;
        setSlides((prev) => [
            {
                badge: '',
                title: '',
                subtitle: '',
                ctaLabel: '',
                ctaHref: '',
                secondaryVoice: false,
                gradient: GRADIENT_PRESETS[0].value,
                productSource: 'featured',
            },
            ...prev,
        ]);
        setPreviewSlideIdx(0);
    };

    const removeSlide = (idx: number) => {
        if (slides.length <= 1) return;
        setSlides((prev) => prev.filter((_, i) => i !== idx));
        setPreviewSlideIdx(0);
    };

    const activePreviewSlide = slides[previewSlideIdx] ?? slides[0];

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        router.post(
            '/admin/website/home-header',
            {
                slides,
                promo_cards: {
                    voice: voicePromo,
                    deals: dealsPromo,
                },
            },
            {
                preserveScroll: true,
                onFinish: () => setSaving(false),
            }
        );
    };

    return (
        <AdminLayout title="Home Header" subtitle="Manage Home page hero slides & right-side promo cards">
            <div className="space-y-6">
                {activePreviewSlide && (
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="flex items-center justify-between text-sm">
                                <span className="flex items-center gap-2">
                                    <Eye className="h-4 w-4 text-primary" />
                                    Live Home Header Preview
                                </span>
                                <span className="text-xs font-normal text-muted-foreground">
                                    Slide {Math.min(previewSlideIdx + 1, slides.length)} of {slides.length}
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid gap-3 lg:grid-cols-12 lg:gap-4">
                                <div
                                    className={`relative h-[250px] overflow-hidden rounded-2xl bg-linear-to-br ${activePreviewSlide.gradient} text-white shadow-sm sm:h-[290px] lg:col-span-8`}
                                >
                                    <div className="grid h-full items-center gap-4 p-6 sm:grid-cols-12 sm:p-8">
                                        <div className="z-10 space-y-2.5 sm:col-span-8">
                                            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                                                <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                                                <span>{activePreviewSlide.badge || 'Badge text...'}</span>
                                            </div>
                                            <h3 className="line-clamp-2 text-lg font-bold leading-tight sm:text-2xl">
                                                {activePreviewSlide.title || 'Slide heading title...'}
                                            </h3>
                                            <p className="line-clamp-2 max-w-md text-xs text-white/80">
                                                {activePreviewSlide.subtitle || 'Slide subtitle description...'}
                                            </p>
                                            <div className="flex flex-wrap items-center gap-2 pt-1">
                                                <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 text-xs font-semibold text-white">
                                                    {activePreviewSlide.ctaLabel || 'Button Label'}
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                </span>
                                                {activePreviewSlide.secondaryVoice && (
                                                    <span className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white">
                                                        <Mic className="h-3.5 w-3.5" />
                                                        Try Voice AI
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                        <div className="hidden sm:col-span-4 sm:flex sm:justify-end">
                                            <div className="flex h-36 w-36 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-center text-[11px] font-medium text-white/80">
                                                {activePreviewSlide.productSource.replace('_', ' ')} product
                                            </div>
                                        </div>
                                    </div>

                                    {slides.length > 1 && (
                                        <>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
                                                }
                                                aria-label="Previous preview slide"
                                                className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md"
                                            >
                                                <ChevronLeft className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setPreviewSlideIdx((prev) => (prev + 1) % slides.length)
                                                }
                                                aria-label="Next preview slide"
                                                className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-zinc-900 shadow-md"
                                            >
                                                <ChevronRight className="h-4 w-4" />
                                            </button>
                                            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                                                {slides.map((_, idx) => (
                                                    <button
                                                        key={idx}
                                                        type="button"
                                                        onClick={() => setPreviewSlideIdx(idx)}
                                                        aria-label={`Preview slide ${idx + 1}`}
                                                        className={`h-1.5 cursor-pointer rounded-full transition-all ${
                                                            previewSlideIdx === idx ? 'w-5 bg-emerald-400' : 'w-1.5 bg-white/50'
                                                        }`}
                                                    />
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-4 lg:h-[290px] lg:grid-cols-1 lg:grid-rows-2">
                                    <div
                                        className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-200/70 ${
                                            voicePromo.mode === 'image' || voicePromo.mode === 'video'
                                                ? 'h-32 bg-zinc-900 p-0 lg:h-full'
                                                : 'bg-linear-to-br from-emerald-50 to-teal-100/70 p-4'
                                        }`}
                                    >
                                        {voicePromo.mode === 'image' && voicePromo.mediaUrl ? (
                                            <img
                                                src={voicePromo.mediaUrl}
                                                alt={voicePromo.title || 'Promo'}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : voicePromo.mode === 'video' && voicePromo.mediaUrl ? (
                                            <video
                                                src={voicePromo.mediaUrl}
                                                autoPlay
                                                muted
                                                loop
                                                playsInline
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                                        {voicePromo.badge || 'Badge'}
                                                    </span>
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                                                        <Mic className="h-3.5 w-3.5" />
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-zinc-900">
                                                        {voicePromo.title || 'Voice AI Title'}
                                                    </p>
                                                    <p className="line-clamp-1 text-[11px] text-zinc-600">
                                                        {voicePromo.subtitle || 'Subtitle...'}
                                                    </p>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    <div
                                        className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border border-amber-200/70 ${
                                            dealsPromo.mode === 'image' || dealsPromo.mode === 'video'
                                                ? 'h-32 bg-zinc-900 p-0 lg:h-full'
                                                : 'bg-linear-to-br from-amber-50 to-orange-100/70 p-4'
                                        }`}
                                    >
                                        {dealsPromo.mode === 'image' && dealsPromo.mediaUrl ? (
                                            <img
                                                src={dealsPromo.mediaUrl}
                                                alt={dealsPromo.title || 'Deals'}
                                                className="h-full w-full object-cover"
                                            />
                                        ) : dealsPromo.mode === 'video' && dealsPromo.mediaUrl ? (
                                            <video
                                                src={dealsPromo.mediaUrl}
                                                autoPlay
                                                muted
                                                loop
                                                playsInline
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <>
                                                <div className="flex items-start justify-between gap-2">
                                                    <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                                                        {dealsPromo.badge || 'Badge'}
                                                    </span>
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-600 text-white">
                                                        <Zap className="h-3.5 w-3.5" />
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-zinc-900">
                                                        {dealsPromo.title || 'Deals Title'}
                                                    </p>
                                                    <div className="mt-1 flex items-center gap-3 text-[11px] font-medium text-zinc-700">
                                                        {(dealsPromo.highlights ?? []).slice(0, 2).map((item, i) => (
                                                            <span key={item} className="flex items-center gap-1">
                                                                {i === 0 ? (
                                                                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                                                ) : (
                                                                    <Truck className="h-3 w-3 text-orange-600" />
                                                                )}
                                                                {item}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <Card>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-base">
                        <Sparkles className="h-4 w-4 text-primary" />
                        Hero Slides &amp; Promo Cards
                    </CardTitle>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addSlide}
                        disabled={slides.length >= 6}
                        className="gap-1.5"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Add Slide
                    </Button>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit} className="space-y-6">
                        <div className="space-y-4">
                            {slides.map((slide, idx) => (
                                <div
                                    key={idx}
                                    onFocus={() => setPreviewSlideIdx(idx)}
                                    className="space-y-3 rounded-xl border border-border bg-muted/20 p-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold uppercase tracking-wide text-primary">
                                            Hero Slide #{idx + 1}
                                        </span>
                                        {slides.length > 1 && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeSlide(idx)}
                                                className="h-7 gap-1 text-xs text-destructive hover:text-destructive"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                                Remove
                                            </Button>
                                        )}
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1">
                                            <Label className="text-xs">Badge Text</Label>
                                            <Input
                                                value={slide.badge}
                                                onChange={(e) => updateSlide(idx, { badge: e.target.value })}
                                                placeholder="Enter badge text"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Heading Title</Label>
                                            <Input
                                                value={slide.title}
                                                onChange={(e) => updateSlide(idx, { title: e.target.value })}
                                                placeholder="Enter slide heading"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <Label className="text-xs">Subtitle</Label>
                                        <Input
                                            value={slide.subtitle}
                                            onChange={(e) => updateSlide(idx, { subtitle: e.target.value })}
                                            placeholder="Enter slide subtitle"
                                            required
                                        />
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-4">
                                        <div className="space-y-1">
                                            <Label className="text-xs">Button Label</Label>
                                            <Input
                                                value={slide.ctaLabel}
                                                onChange={(e) => updateSlide(idx, { ctaLabel: e.target.value })}
                                                placeholder="e.g. Browse Catalog"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Button Link</Label>
                                            <Input
                                                value={slide.ctaHref}
                                                onChange={(e) => updateSlide(idx, { ctaHref: e.target.value })}
                                                placeholder="e.g. /products"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Background Theme</Label>
                                            <select
                                                value={slide.gradient}
                                                onChange={(e) => updateSlide(idx, { gradient: e.target.value })}
                                                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-xs"
                                            >
                                                {GRADIENT_PRESETS.map((g) => (
                                                    <option key={g.value} value={g.value}>
                                                        {g.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label className="text-xs">Product Showcase</Label>
                                            <select
                                                value={slide.productSource}
                                                onChange={(e) =>
                                                    updateSlide(idx, {
                                                        productSource: e.target.value as HeroSlideConfig['productSource'],
                                                    })
                                                }
                                                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-xs"
                                            >
                                                <option value="featured">Featured Products</option>
                                                <option value="trending">Trending Products</option>
                                                <option value="new_arrivals">New Arrivals</option>
                                            </select>
                                        </div>
                                    </div>

                                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                                        <input
                                            type="checkbox"
                                            checked={slide.secondaryVoice}
                                            onChange={(e) => updateSlide(idx, { secondaryVoice: e.target.checked })}
                                            className="h-4 w-4 accent-primary"
                                        />
                                        Show “Try Voice AI” button on this slide
                                    </label>
                                </div>
                            ))}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-3 rounded-xl border border-border p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                                        Top-Right Promo Card
                                    </p>
                                    <select
                                        value={voicePromo.mode}
                                        onChange={(e) =>
                                            setVoicePromo({ ...voicePromo, mode: e.target.value as PromoMode })
                                        }
                                        className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium"
                                    >
                                        <option value="text">Text Card</option>
                                        <option value="image">Image Banner</option>
                                        <option value="video">Video</option>
                                    </select>
                                </div>

                                {voicePromo.mode === 'text' ? (
                                    <>
                                        <Input
                                            value={voicePromo.badge}
                                            onChange={(e) => setVoicePromo({ ...voicePromo, badge: e.target.value })}
                                            placeholder="Badge"
                                            required
                                        />
                                        <Input
                                            value={voicePromo.title}
                                            onChange={(e) => setVoicePromo({ ...voicePromo, title: e.target.value })}
                                            placeholder="Title"
                                            required
                                        />
                                        <Input
                                            value={voicePromo.subtitle}
                                            onChange={(e) => setVoicePromo({ ...voicePromo, subtitle: e.target.value })}
                                            placeholder="Subtitle"
                                            required
                                        />
                                    </>
                                ) : (
                                    <>
                                        <Input
                                            value={voicePromo.mediaUrl}
                                            onChange={(e) => setVoicePromo({ ...voicePromo, mediaUrl: e.target.value })}
                                            placeholder={
                                                voicePromo.mode === 'image'
                                                    ? 'Image URL (https://... or /storage/...)'
                                                    : 'Video URL (MP4 / WebM)'
                                            }
                                            required
                                        />
                                        <Input
                                            value={voicePromo.title}
                                            onChange={(e) => setVoicePromo({ ...voicePromo, title: e.target.value })}
                                            placeholder="Alt / Title (optional)"
                                        />
                                    </>
                                )}
                            </div>

                            <div className="space-y-3 rounded-xl border border-border p-4">
                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs font-bold uppercase tracking-wide text-orange-700">
                                        Bottom-Right Promo Card
                                    </p>
                                    <select
                                        value={dealsPromo.mode}
                                        onChange={(e) =>
                                            setDealsPromo({ ...dealsPromo, mode: e.target.value as PromoMode })
                                        }
                                        className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs font-medium"
                                    >
                                        <option value="text">Text Card</option>
                                        <option value="image">Image Banner</option>
                                        <option value="video">Video</option>
                                    </select>
                                </div>

                                {dealsPromo.mode === 'text' ? (
                                    <>
                                        <Input
                                            value={dealsPromo.badge}
                                            onChange={(e) => setDealsPromo({ ...dealsPromo, badge: e.target.value })}
                                            placeholder="Badge"
                                            required
                                        />
                                        <Input
                                            value={dealsPromo.title}
                                            onChange={(e) => setDealsPromo({ ...dealsPromo, title: e.target.value })}
                                            placeholder="Title"
                                            required
                                        />
                                        <Input
                                            value={dealsPromo.href}
                                            onChange={(e) => setDealsPromo({ ...dealsPromo, href: e.target.value })}
                                            placeholder="Link URL"
                                            required
                                        />
                                        <Input
                                            value={dealsPromo.highlights.join(', ')}
                                            onChange={(e) =>
                                                setDealsPromo({
                                                    ...dealsPromo,
                                                    highlights: e.target.value
                                                        .split(',')
                                                        .map((s) => s.trim())
                                                        .filter(Boolean),
                                                })
                                            }
                                            placeholder="Highlights (comma separated)"
                                        />
                                    </>
                                ) : (
                                    <>
                                        <Input
                                            value={dealsPromo.mediaUrl}
                                            onChange={(e) => setDealsPromo({ ...dealsPromo, mediaUrl: e.target.value })}
                                            placeholder={
                                                dealsPromo.mode === 'image'
                                                    ? 'Image URL (https://... or /storage/...)'
                                                    : 'Video URL (MP4 / WebM)'
                                            }
                                            required
                                        />
                                        <Input
                                            value={dealsPromo.href}
                                            onChange={(e) => setDealsPromo({ ...dealsPromo, href: e.target.value })}
                                            placeholder="Link URL (optional, e.g. /products)"
                                        />
                                    </>
                                )}
                            </div>
                        </div>

                        <Button type="submit" disabled={saving} loading={saving} className="gap-1.5">
                            {!saving && <Save className="h-4 w-4" />}
                            {saving ? 'Saving...' : 'Save Home Header'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
            </div>
        </AdminLayout>
    );
}
