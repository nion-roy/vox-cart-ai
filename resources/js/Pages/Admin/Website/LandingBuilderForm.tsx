import React, { useState } from 'react';
import { Link, useForm } from '@inertiajs/react';
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    ArrowLeft,
    Check,
    Eye,
    HelpCircle,
    Image as ImageIcon,
    Layers,
    Megaphone,
    Minus,
    Monitor,
    Palette,
    Plus,
    Quote,
    Settings2,
    ShoppingBag,
    Smartphone,
    Sparkles,
    Tag,
    Trash2,
    Video,
    Wand2,
} from 'lucide-react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
    LandingPageRenderer,
    type LandingSection,
    type LandingSectionType,
} from '@/components/storefront/LandingPageRenderer';

interface LandingPageRecord {
    id: number;
    title: string;
    slug: string;
    meta_description: string | null;
    sections: LandingSection[];
    is_published: boolean;
}

interface LandingBuilderFormProps {
    landingPage: LandingPageRecord | null;
}

const WIDGET_PALETTE: Array<{
    type: LandingSectionType;
    label: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
}> = [
    { type: 'brand_header', label: 'Brand Header', desc: 'Logo, tagline & 2 badges', icon: Sparkles },
    { type: 'video_hero', label: 'Video + Price', desc: 'Video, price box, Call/WA', icon: Video },
    { type: 'package_order', label: 'Package Order', desc: 'Packages + COD checkout', icon: ShoppingBag },
    { type: 'hero', label: 'Hero Banner', desc: 'Headline, badge, CTA & image', icon: Sparkles },
    { type: 'features', label: 'Features Grid', desc: '3-column highlights', icon: Layers },
    { type: 'offer', label: 'Offer / Deal', desc: 'Price, discount & CTA', icon: Tag },
    { type: 'image_text', label: 'Image & Text', desc: 'Split media + story block', icon: ImageIcon },
    { type: 'testimonials', label: 'Testimonials', desc: '5-star customer reviews', icon: Quote },
    { type: 'faq', label: 'FAQ Accordion', desc: 'Expandable Q&A items', icon: HelpCircle },
    { type: 'cta', label: 'CTA Banner', desc: 'Centered conversion block', icon: Megaphone },
    { type: 'divider', label: 'Divider', desc: 'Section separator line', icon: Minus },
];

const HERO_GRADIENTS = [
    { label: 'Indigo Night', value: 'from-slate-900 via-indigo-950 to-slate-900' },
    { label: 'Emerald Dark', value: 'from-emerald-950 via-[#06231d] to-teal-900' },
    { label: 'Royal Violet', value: 'from-violet-950 via-purple-900 to-indigo-950' },
    { label: 'Sunset Amber', value: 'from-rose-950 via-orange-900 to-amber-900' },
];

const createDefaultSection = (type: LandingSectionType): LandingSection => {
    const id = `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    switch (type) {
        case 'brand_header':
            return {
                id,
                type,
                data: {
                    iconText: '✨',
                    brandName: 'Promise Perfume',
                    tagline: 'ফরাসি ফর্মুলেশনে তৈরি এক্সক্লুসিভ লাক্সারি লং-লাস্টিং পারফিউম',
                    badge1: '⚡ ফ্রি ডেলিভারি',
                    badge2: '🛡️ ১২+ ঘণ্টা স্থায়ী',
                    bgColor: '#1a1a2e',
                    accentColor: '#d4af37',
                },
            };
        case 'video_hero':
            return {
                id,
                type,
                data: {
                    title: 'অভিজাত ব্যক্তিত্ব ও রাজকীয় আভিজাত্যের প্রতীক — Promise Signature Perfume!',
                    subtitle: 'বডিতে ৬+ ঘণ্টা ও কাপড়ে ১২+ ঘণ্টারও বেশি স্থায়ী সুবাস — যা ভিড়ের মাঝেও আপনাকে রাখবে আকর্ষণীয় ও অনন্য।',
                    videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=0&controls=1&rel=0',
                    priceTitle: 'সিগনেচার ৩-ইন-১ কম্বো প্যাক অফার মূল্য:',
                    priceLabel: '৳২,২৫০/-',
                    oldPriceLabel: '৳২,৯৫০',
                    callPhone: '01700000000',
                    whatsappPhone: '8801700000000',
                    ctaLabel: '🛒 ক্যাশ অন ডেলিভারিতে অর্ডার করুন',
                    trustItems: [
                        '📦 পণ্য দেখে পেমেন্ট',
                        '🚚 কম্বোতে ফ্রি ডেলিভারি',
                        '💎 EDP Plus গ্রেড',
                        '🔄 অপছন্দে সাথে সাথে ফেরত',
                    ],
                    bgColor: '#1a1a2e',
                    accentColor: '#d4af37',
                },
            };
        case 'package_order':
            return {
                id,
                type,
                data: {
                    heading: 'অর্ডার করতে নিচের তথ্য দিন',
                    subheading: 'পণ্য হাতে পেয়ে চেক করে সম্পূর্ণ মূল্য ডেলিভারিম্যানকে পরিশোধ করবেন',
                    submitLabel: 'অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)',
                    accentColor: '#d4af37',
                    primaryColor: '#1a1a2e',
                    packages: [
                        {
                            id: 'combo-3in1',
                            badge: 'সেরা ডিল (ফ্রি ডেলিভারি) 🔥',
                            title: '৩-ইন-১ লাক্সারি কম্বো',
                            accord: '🌲 উডি + 🍓 সুইট + 🌊 অ্যাকোয়াটিক',
                            subtitle: '৩টি ৫০ml প্রিমিয়াম বটল',
                            price: 2250,
                            oldPrice: 2950,
                            imageUrl: 'https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=150&q=80',
                            freeDelivery: true,
                        },
                        {
                            id: 'dark-forest',
                            title: 'ডার্ক ফরেস্ট',
                            accord: '🌲 উডি, স্পাইসি ও স্মোকি একর্ড',
                            subtitle: '৫০ml বটল (গম্ভীর ও অভিজাত)',
                            price: 850,
                            oldPrice: 1050,
                            imageUrl: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=150&q=80',
                            freeDelivery: false,
                        },
                    ],
                    deliveryZones: [
                        { label: 'ঢাকার ভেতরে', charge: 70, days: 2 },
                        { label: 'সাব-আরবান', charge: 100, days: 3 },
                        { label: 'ঢাকার বাইরে', charge: 130, days: 5 },
                    ],
                },
            };
        case 'hero':
            return {
                id,
                type,
                data: {
                    badge: 'Special Launch Offer',
                    title: 'Experience Smart Shopping Today',
                    subtitle: 'Limited time campaign with Cash on Delivery and fast nationwide shipping.',
                    ctaLabel: 'Order Now',
                    ctaHref: '/products',
                    imageUrl: '',
                    gradient: HERO_GRADIENTS[0].value,
                    paddingY: 'normal',
                    textAlign: 'left',
                    borderRadius: '2xl',
                },
            };
        case 'features':
            return {
                id,
                type,
                data: {
                    heading: 'Why Customers Love It',
                    items: [
                        { title: '100% Authentic', description: 'Verified quality with official warranty support.' },
                        { title: 'Fast Delivery', description: '1–2 days inside Dhaka, 2–4 days nationwide.' },
                        { title: 'Cash on Delivery', description: 'Pay safely when your parcel arrives.' },
                    ],
                    paddingY: 'normal',
                    textAlign: 'center',
                    borderRadius: '2xl',
                },
            };
        case 'offer':
            return {
                id,
                type,
                data: {
                    badge: 'Flash Bundle',
                    title: 'Exclusive Combo Offer',
                    description: 'Grab this limited bundle before stock runs out.',
                    priceLabel: '৳2,490',
                    originalPriceLabel: '৳3,200',
                    ctaLabel: 'Claim Offer',
                    ctaHref: '/products',
                    imageUrl: '',
                    paddingY: 'normal',
                    textAlign: 'left',
                    borderRadius: '2xl',
                },
            };
        case 'image_text':
            return {
                id,
                type,
                data: {
                    title: 'Crafted for Everyday Performance',
                    body: 'Built with premium materials and backed by our 7-day replacement guarantee.',
                    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
                    imagePosition: 'left',
                    ctaLabel: 'Explore Details',
                    ctaHref: '/products',
                    paddingY: 'normal',
                    textAlign: 'left',
                    borderRadius: '2xl',
                },
            };
        case 'testimonials':
            return {
                id,
                type,
                data: {
                    heading: 'What Our Customers Say',
                    items: [
                        { quote: 'Super fast delivery and authentic product!', author: 'Tanvir Ahmed', location: 'Dhaka' },
                        { quote: 'Ordered via Voice AI in seconds. Loved it.', author: 'Nusrat Jahan', location: 'Chattogram' },
                        { quote: 'Great packaging and genuine warranty card.', author: 'Rakib Hasan', location: 'Sylhet' },
                    ],
                    paddingY: 'normal',
                    borderRadius: '2xl',
                },
            };
        case 'faq':
            return {
                id,
                type,
                data: {
                    heading: 'Frequently Asked Questions',
                    items: [
                        {
                            question: 'How long does delivery take?',
                            answer: 'Inside Dhaka 1–2 business days and outside Dhaka 2–4 business days.',
                        },
                        {
                            question: 'Is Cash on Delivery available?',
                            answer: 'Yes, Cash on Delivery is available nationwide.',
                        },
                    ],
                    paddingY: 'normal',
                    borderRadius: '2xl',
                },
            };
        case 'divider':
            return {
                id,
                type,
                data: { label: '' },
            };
        case 'cta':
            return {
                id,
                type,
                data: {
                    title: 'Ready to Order Now?',
                    subtitle: 'Limited stock available. Place your order in seconds.',
                    buttonLabel: 'Shop Collection',
                    buttonHref: '/products',
                    paddingY: 'normal',
                    borderRadius: '2xl',
                },
            };
    }
};

export default function AdminLandingBuilderForm({ landingPage }: LandingBuilderFormProps) {
    const isEdit = Boolean(landingPage);
    const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
    const [leftTab, setLeftTab] = useState<'widgets' | 'content' | 'style' | 'page'>('widgets');
    const [draggedWidget, setDraggedWidget] = useState<LandingSectionType | null>(null);
    const [draggedSectionIndex, setDraggedSectionIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

    const initialSections =
        landingPage && Array.isArray(landingPage.sections) && landingPage.sections.length > 0
            ? landingPage.sections
            : [createDefaultSection('hero'), createDefaultSection('features')];

    const [selectedSectionId, setSelectedSectionId] = useState<string | null>(initialSections[0]?.id ?? null);
    const [selectedElementKey, setSelectedElementKey] = useState<string | null>(null);

    const { data, setData, post, put, processing, errors } = useForm<{
        title: string;
        slug: string;
        meta_description: string;
        is_published: boolean;
        sections: LandingSection[];
    }>({
        title: landingPage?.title ?? '',
        slug: landingPage?.slug ?? '',
        meta_description: landingPage?.meta_description ?? '',
        is_published: landingPage ? Boolean(landingPage.is_published) : true,
        sections: initialSections,
    });

    const selectedIndex = data.sections.findIndex((s) => s.id === selectedSectionId);
    const selectedSection = selectedIndex >= 0 ? data.sections[selectedIndex] : null;

    const insertSection = (type: LandingSectionType, atIndex?: number) => {
        const nextSection = createDefaultSection(type);
        const nextList = [...data.sections];
        if (typeof atIndex === 'number' && atIndex >= 0 && atIndex <= nextList.length) {
            nextList.splice(atIndex, 0, nextSection);
        } else {
            nextList.push(nextSection);
        }
        setData('sections', nextList);
        setSelectedSectionId(nextSection.id);
        setLeftTab('content');
    };

    const removeSection = (index: number) => {
        if (data.sections.length <= 1) return;
        const removedId = data.sections[index]?.id;
        const next = data.sections.filter((_, idx) => idx !== index);
        setData('sections', next);
        if (removedId === selectedSectionId) {
            setSelectedSectionId(next[0]?.id ?? null);
        }
    };

    const duplicateSection = (index: number) => {
        const source = data.sections[index];
        if (!source) return;
        const clone: LandingSection = {
            id: `${source.type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            type: source.type,
            data: JSON.parse(JSON.stringify(source.data ?? {})),
        };
        const next = [...data.sections];
        next.splice(index + 1, 0, clone);
        setData('sections', next);
        setSelectedSectionId(clone.id);
        setLeftTab('content');
    };

    const moveSection = (index: number, direction: -1 | 1) => {
        const target = index + direction;
        if (target < 0 || target >= data.sections.length) return;
        const copy = [...data.sections];
        [copy[index], copy[target]] = [copy[target], copy[index]];
        setData('sections', copy);
    };

    const reorderSection = (fromIndex: number, toIndex: number) => {
        if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
        const copy = [...data.sections];
        const [moved] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, moved);
        setData('sections', copy);
    };

    const updateSectionDataByIndex = (index: number, patch: Record<string, unknown>) => {
        setData(
            'sections',
            data.sections.map((section, idx) =>
                idx === index ? { ...section, data: { ...section.data, ...patch } } : section
            )
        );
    };

    const updateSelectedData = (patch: Record<string, unknown>) => {
        if (selectedIndex < 0) return;
        updateSectionDataByIndex(selectedIndex, patch);
    };

    const handleCanvasDropAt = (e: React.DragEvent, targetIndex: number) => {
        e.preventDefault();
        e.stopPropagation();
        if (draggedWidget) {
            insertSection(draggedWidget, targetIndex);
        } else if (draggedSectionIndex !== null) {
            reorderSection(draggedSectionIndex, targetIndex);
        }
        setDraggedWidget(null);
        setDraggedSectionIndex(null);
        setDragOverIndex(null);
    };

    const loadPerfumeTemplate = () => {
        const templateSections: LandingSection[] = [
            createDefaultSection('brand_header'),
            createDefaultSection('video_hero'),
            {
                ...createDefaultSection('features'),
                data: {
                    heading: 'কেন প্রমিস পারফিউম অন্যদের চেয়ে সম্পূর্ণ আলাদা?',
                    items: [
                        { title: '২৪ ঘণ্টার বেশি স্থায়ী সুবাস', description: 'ফ্রান্স এর অরিজিনাল এসেনশিয়াল ফ্র্যাগ্রেন্স অয়েল' },
                        { title: 'ত্বকের জন্য শতভাগ নিরাপদ', description: 'কাপড়ে কোনো ধরনের দাগ বা হলদে ভাব ফেলবে না' },
                        { title: 'EDP Plus কনসেন্ট্রেটেড গ্রেড', description: 'লাক্সারি ক্রিম্প ক্যাপ ও হেভি গ্লাস বটল' },
                    ],
                    paddingY: 'normal',
                    textAlign: 'left',
                    borderRadius: '2xl',
                },
            },
            createDefaultSection('package_order'),
        ];
        setData('sections', templateSections);
        if (!data.title) {
            setData('title', 'Promise Perfume Campaign');
        }
        setSelectedSectionId(templateSections[0].id);
        setSelectedElementKey(null);
        setLeftTab('content');
    };

    const submitForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (landingPage) {
            put(`/admin/website/landing-builder/${landingPage.id}`);
        } else {
            post('/admin/website/landing-builder');
        }
    };

    const sd = selectedSection?.data ?? {};
    const elementStylesMap = (sd.elementStyles ?? {}) as Record<
        string,
        {
            color?: string;
            bgColor?: string;
            align?: string;
            fontSizePx?: number | string;
            fontWeight?: string;
            width?: string;
            radius?: string;
            icon?: string;
        }
    >;
    const activeElStyle = selectedElementKey ? (elementStylesMap[selectedElementKey] ?? {}) : {};

    const updateSelectedElementStyle = (patch: {
        color?: string;
        bgColor?: string;
        align?: string;
        fontSizePx?: number | string;
        fontWeight?: string;
        width?: string;
        radius?: string;
        icon?: string;
    }) => {
        if (!selectedElementKey) return;
        updateSelectedData({
            elementStyles: {
                ...elementStylesMap,
                [selectedElementKey]: {
                    ...activeElStyle,
                    ...patch,
                },
            },
        });
    };

    return (
        <AdminLayout
            title={isEdit ? `Visual Builder: ${landingPage?.title}` : 'Visual Landing Page Builder'}
            subtitle="Drag widgets onto the canvas, click any block to edit content & style in real time"
            headerActions={
                <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="secondary" onClick={loadPerfumeTemplate}>
                        <Wand2 />
                        Load Perfume Template
                    </Button>
                    {isEdit && landingPage?.is_published && (
                        <Button asChild variant="outline">
                            <a href={`/lp/${landingPage.slug}`} target="_blank" rel="noopener noreferrer">
                                <Eye />
                                View Live
                            </a>
                        </Button>
                    )}
                    <Button asChild variant="outline">
                        <Link href="/admin/website/landing-builder">
                            <ArrowLeft />
                            Back to List
                        </Link>
                    </Button>
                </div>
            }
        >
            <form onSubmit={submitForm} className="space-y-4">
                <div className="grid gap-5 xl:grid-cols-12">
                    {/* Left Panel: WordPress/Elementor-style Sidebar */}
                    <div className="xl:col-span-4">
                        <Card className="sticky top-20 overflow-hidden p-0">
                            {/* Inspector Tabs */}
                            <div className="grid grid-cols-4 border-b border-border bg-muted/40 text-xs font-semibold">
                                {[
                                    { key: 'widgets', label: 'Widgets', icon: Plus },
                                    { key: 'content', label: 'Content', icon: Layers },
                                    { key: 'style', label: 'Style', icon: Palette },
                                    { key: 'page', label: 'Page', icon: Settings2 },
                                ].map((tab) => {
                                    const Icon = tab.icon;
                                    const active = leftTab === tab.key;
                                    return (
                                        <button
                                            key={tab.key}
                                            type="button"
                                            onClick={() => setLeftTab(tab.key as typeof leftTab)}
                                            className={`flex cursor-pointer flex-col items-center gap-1 border-b-2 py-2.5 transition-colors ${
                                                active
                                                    ? 'border-primary bg-card text-primary'
                                                    : 'border-transparent text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            <Icon className="h-3.5 w-3.5" />
                                            <span>{tab.label}</span>
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="max-h-[68vh] space-y-4 overflow-y-auto p-4">
                                {leftTab === 'widgets' && (
                                    <div className="space-y-3">
                                        <p className="text-xs text-muted-foreground">
                                            Drag any widget onto the preview canvas, or click to append.
                                        </p>
                                        <div className="grid grid-cols-2 gap-2.5">
                                            {WIDGET_PALETTE.map((w) => {
                                                const Icon = w.icon;
                                                return (
                                                    <div
                                                        key={w.type}
                                                        draggable
                                                        onDragStart={() => {
                                                            setDraggedWidget(w.type);
                                                            setDraggedSectionIndex(null);
                                                        }}
                                                        onDragEnd={() => {
                                                            setDraggedWidget(null);
                                                            setDragOverIndex(null);
                                                        }}
                                                        onClick={() => insertSection(w.type)}
                                                        className="group flex cursor-grab flex-col items-center rounded-xl border border-border bg-background p-3 text-center transition-all hover:border-primary/50 hover:bg-primary/5 active:cursor-grabbing"
                                                    >
                                                        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-110">
                                                            <Icon className="h-4 w-4" />
                                                        </span>
                                                        <span className="mt-2 text-xs font-bold text-foreground">
                                                            {w.label}
                                                        </span>
                                                        <span className="mt-0.5 text-[10px] text-muted-foreground">
                                                            {w.desc}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                {leftTab === 'content' && (
                                    <div className="space-y-3">
                                        {!selectedSection ? (
                                            <p className="py-6 text-center text-xs text-muted-foreground">
                                                Click any block in the preview canvas to edit its content.
                                            </p>
                                        ) : (
                                            <>
                                                <div className="flex items-center justify-between border-b border-border pb-2">
                                                    <span className="text-xs font-bold uppercase tracking-wide text-primary">
                                                        Editing: {selectedSection.type.replace('_', ' ')}
                                                        {selectedElementKey ? ` → ${selectedElementKey}` : ''}
                                                    </span>
                                                    {selectedElementKey ? (
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedElementKey(null)}
                                                            className="text-[11px] font-semibold text-primary hover:underline"
                                                        >
                                                            All Block Fields
                                                        </button>
                                                    ) : (
                                                        <span className="text-[11px] text-muted-foreground">
                                                            Block #{selectedIndex + 1}
                                                        </span>
                                                    )}
                                                </div>

                                                {selectedElementKey && (
                                                    <div className="space-y-3 rounded-xl border border-primary/25 bg-primary/5 p-3">
                                                        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                                            Element Style ({selectedElementKey})
                                                        </p>
                                                        <div className="grid grid-cols-3 gap-1.5">
                                                            {[
                                                                { val: 'left', icon: AlignLeft, label: 'Left' },
                                                                { val: 'center', icon: AlignCenter, label: 'Center' },
                                                                { val: 'right', icon: AlignRight, label: 'Right' },
                                                            ].map((opt) => {
                                                                const Icon = opt.icon;
                                                                return (
                                                                    <Button
                                                                        key={opt.val}
                                                                        type="button"
                                                                        size="sm"
                                                                        variant={(activeElStyle.align ?? 'left') === opt.val ? 'default' : 'outline'}
                                                                        onClick={() => updateSelectedElementStyle({ align: opt.val })}
                                                                    >
                                                                        <Icon className="h-3.5 w-3.5" />
                                                                        {opt.label}
                                                                    </Button>
                                                                );
                                                            })}
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="space-y-1">
                                                                <Label className="text-[11px]">Text Color</Label>
                                                                <div className="flex items-center gap-1.5">
                                                                    <input
                                                                        type="color"
                                                                        value={activeElStyle.color || '#ffffff'}
                                                                        onChange={(e) => updateSelectedElementStyle({ color: e.target.value })}
                                                                        className="h-8 w-9 cursor-pointer rounded border border-border bg-card p-0.5"
                                                                    />
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        className="h-8 px-2 text-xs"
                                                                        onClick={() => updateSelectedElementStyle({ color: '' })}
                                                                    >
                                                                        Reset
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <Label className="text-[11px]">Background</Label>
                                                                <div className="flex items-center gap-1.5">
                                                                    <input
                                                                        type="color"
                                                                        value={activeElStyle.bgColor || '#4f46e5'}
                                                                        onChange={(e) => updateSelectedElementStyle({ bgColor: e.target.value })}
                                                                        className="h-8 w-9 cursor-pointer rounded border border-border bg-card p-0.5"
                                                                    />
                                                                    <Button
                                                                        type="button"
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        className="h-8 px-2 text-xs"
                                                                        onClick={() => updateSelectedElementStyle({ bgColor: '' })}
                                                                    >
                                                                        Reset
                                                                    </Button>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div className="space-y-1">
                                                                <Label className="text-[11px]">Font Size (px, min 10)</Label>
                                                                <Input
                                                                    type="number"
                                                                    min={10}
                                                                    max={96}
                                                                    value={activeElStyle.fontSizePx ?? ''}
                                                                    onChange={(e) =>
                                                                        updateSelectedElementStyle({
                                                                            fontSizePx: e.target.value ? Math.max(10, Number(e.target.value)) : '',
                                                                        })
                                                                    }
                                                                    placeholder="e.g. 16, 24, 32"
                                                                    className="h-8 text-xs"
                                                                />
                                                            </div>
                                                            <div className="space-y-1">
                                                                <Label className="text-[11px]">Font Weight</Label>
                                                                <div className="grid grid-cols-2 gap-1">
                                                                    {[
                                                                        { val: '400', label: 'Normal' },
                                                                        { val: '700', label: 'Bold' },
                                                                    ].map((fw) => (
                                                                        <Button
                                                                            key={fw.val}
                                                                            type="button"
                                                                            size="sm"
                                                                            variant={(activeElStyle.fontWeight ?? '400') === fw.val ? 'default' : 'outline'}
                                                                            onClick={() => updateSelectedElementStyle({ fontWeight: fw.val })}
                                                                            className="h-8 px-2 text-[11px]"
                                                                        >
                                                                            {fw.label}
                                                                        </Button>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {selectedElementKey === 'cta' && (
                                                            <div className="space-y-2.5 border-t border-primary/15 pt-2.5">
                                                                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                                                                    Button Design
                                                                </p>
                                                                <div className="grid grid-cols-2 gap-2">
                                                                    <div className="space-y-1">
                                                                        <Label className="text-[11px]">Width</Label>
                                                                        <div className="grid grid-cols-2 gap-1">
                                                                            {[
                                                                                { val: 'auto', label: 'Auto' },
                                                                                { val: 'full', label: 'Full' },
                                                                            ].map((w) => (
                                                                                <Button
                                                                                    key={w.val}
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    variant={(activeElStyle.width ?? 'auto') === w.val ? 'default' : 'outline'}
                                                                                    onClick={() => updateSelectedElementStyle({ width: w.val })}
                                                                                    className="h-7 px-2 text-[11px]"
                                                                                >
                                                                                    {w.label}
                                                                                </Button>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                    <div className="space-y-1">
                                                                        <Label className="text-[11px]">Radius</Label>
                                                                        <div className="grid grid-cols-3 gap-1">
                                                                            {[
                                                                                { val: 'md', label: 'MD' },
                                                                                { val: 'xl', label: 'XL' },
                                                                                { val: 'full', label: 'Pill' },
                                                                            ].map((r) => (
                                                                                <Button
                                                                                    key={r.val}
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    variant={(activeElStyle.radius ?? 'xl') === r.val ? 'default' : 'outline'}
                                                                                    onClick={() => updateSelectedElementStyle({ radius: r.val })}
                                                                                    className="h-7 px-1 text-[11px]"
                                                                                >
                                                                                    {r.label}
                                                                                </Button>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="space-y-1">
                                                                    <Label className="text-[11px]">Button Icon</Label>
                                                                    <div className="grid grid-cols-3 gap-1">
                                                                        {[
                                                                            { val: 'arrow', label: 'Arrow' },
                                                                            { val: 'cart', label: 'Cart' },
                                                                            { val: 'zap', label: 'Zap' },
                                                                            { val: 'sparkles', label: 'Sparkle' },
                                                                            { val: 'phone', label: 'Phone' },
                                                                            { val: 'none', label: 'None' },
                                                                        ].map((ic) => (
                                                                            <Button
                                                                                key={ic.val}
                                                                                type="button"
                                                                                size="sm"
                                                                                variant={(activeElStyle.icon ?? 'arrow') === ic.val ? 'default' : 'outline'}
                                                                                onClick={() => updateSelectedElementStyle({ icon: ic.val })}
                                                                                className="h-7 px-1 text-[11px]"
                                                                            >
                                                                                {ic.label}
                                                                            </Button>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {selectedSection.type === 'brand_header' && (
                                                    <div className="space-y-2.5">
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <Input
                                                                value={String(sd.iconText ?? '')}
                                                                onChange={(e) => updateSelectedData({ iconText: e.target.value })}
                                                                placeholder="✨"
                                                            />
                                                            <div className="col-span-2">
                                                                <Input
                                                                    value={String(sd.brandName ?? '')}
                                                                    onChange={(e) => updateSelectedData({ brandName: e.target.value })}
                                                                    placeholder="Brand Name"
                                                                />
                                                            </div>
                                                        </div>
                                                        <Input
                                                            value={String(sd.tagline ?? '')}
                                                            onChange={(e) => updateSelectedData({ tagline: e.target.value })}
                                                            placeholder="Tagline"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.badge1 ?? '')}
                                                                onChange={(e) => updateSelectedData({ badge1: e.target.value })}
                                                                placeholder="Badge 1"
                                                            />
                                                            <Input
                                                                value={String(sd.badge2 ?? '')}
                                                                onChange={(e) => updateSelectedData({ badge2: e.target.value })}
                                                                placeholder="Badge 2"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'video_hero' && (
                                                    <div className="space-y-2.5">
                                                        <Textarea
                                                            rows={2}
                                                            value={String(sd.title ?? '')}
                                                            onChange={(e) => updateSelectedData({ title: e.target.value })}
                                                            placeholder="Main Headline"
                                                        />
                                                        <Textarea
                                                            rows={2}
                                                            value={String(sd.subtitle ?? '')}
                                                            onChange={(e) => updateSelectedData({ subtitle: e.target.value })}
                                                            placeholder="Sub Headline"
                                                        />
                                                        <Input
                                                            value={String(sd.videoUrl ?? '')}
                                                            onChange={(e) => updateSelectedData({ videoUrl: e.target.value })}
                                                            placeholder="YouTube Embed URL"
                                                        />
                                                        <Input
                                                            value={String(sd.priceTitle ?? '')}
                                                            onChange={(e) => updateSelectedData({ priceTitle: e.target.value })}
                                                            placeholder="Price Box Title"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.priceLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ priceLabel: e.target.value })}
                                                                placeholder="Offer Price (৳২,২৫০/-)"
                                                            />
                                                            <Input
                                                                value={String(sd.oldPriceLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ oldPriceLabel: e.target.value })}
                                                                placeholder="Old Price (৳২,৯৫০)"
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.callPhone ?? '')}
                                                                onChange={(e) => updateSelectedData({ callPhone: e.target.value })}
                                                                placeholder="Call Phone"
                                                            />
                                                            <Input
                                                                value={String(sd.whatsappPhone ?? '')}
                                                                onChange={(e) => updateSelectedData({ whatsappPhone: e.target.value })}
                                                                placeholder="WhatsApp (8801...)"
                                                            />
                                                        </div>
                                                        <Input
                                                            value={String(sd.ctaLabel ?? '')}
                                                            onChange={(e) => updateSelectedData({ ctaLabel: e.target.value })}
                                                            placeholder="Order Button Text"
                                                        />
                                                    </div>
                                                )}

                                                {selectedSection.type === 'package_order' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.heading ?? '')}
                                                            onChange={(e) => updateSelectedData({ heading: e.target.value })}
                                                            placeholder="Order Form Heading"
                                                        />
                                                        <Input
                                                            value={String(sd.subheading ?? '')}
                                                            onChange={(e) => updateSelectedData({ subheading: e.target.value })}
                                                            placeholder="Order Form Subtitle"
                                                        />
                                                        <Input
                                                            value={String(sd.submitLabel ?? '')}
                                                            onChange={(e) => updateSelectedData({ submitLabel: e.target.value })}
                                                            placeholder="Submit Button Label"
                                                        />
                                                        <p className="pt-1 text-[11px] font-bold text-foreground">Packages</p>
                                                        {((sd.packages as Array<{ id?: string; badge?: string; title?: string; accord?: string; subtitle?: string; price?: number; oldPrice?: number; imageUrl?: string; freeDelivery?: boolean }>) ?? []).map(
                                                            (pack, pIdx) => (
                                                                <div key={pIdx} className="space-y-1.5 rounded-lg border border-border p-2.5">
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-[11px] font-semibold text-primary">
                                                                            Package {pIdx + 1}
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const next = ((sd.packages as Array<unknown>) ?? []).filter((_, i) => i !== pIdx);
                                                                                updateSelectedData({ packages: next });
                                                                            }}
                                                                            className="text-destructive"
                                                                        >
                                                                            <Trash2 className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </div>
                                                                    <Input
                                                                        value={pack.title ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                            next[pIdx] = { ...next[pIdx], title: e.target.value };
                                                                            updateSelectedData({ packages: next });
                                                                        }}
                                                                        placeholder="Package Title"
                                                                    />
                                                                    <div className="grid grid-cols-2 gap-1.5">
                                                                        <Input
                                                                            type="number"
                                                                            value={pack.price ?? 0}
                                                                            onChange={(e) => {
                                                                                const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                                next[pIdx] = { ...next[pIdx], price: Number(e.target.value) };
                                                                                updateSelectedData({ packages: next });
                                                                            }}
                                                                            placeholder="Price"
                                                                        />
                                                                        <Input
                                                                            type="number"
                                                                            value={pack.oldPrice ?? ''}
                                                                            onChange={(e) => {
                                                                                const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                                next[pIdx] = { ...next[pIdx], oldPrice: Number(e.target.value) };
                                                                                updateSelectedData({ packages: next });
                                                                            }}
                                                                            placeholder="Old Price"
                                                                        />
                                                                    </div>
                                                                    <Input
                                                                        value={pack.imageUrl ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                            next[pIdx] = { ...next[pIdx], imageUrl: e.target.value };
                                                                            updateSelectedData({ packages: next });
                                                                        }}
                                                                        placeholder="Image URL"
                                                                    />
                                                                    <Input
                                                                        value={pack.badge ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                            next[pIdx] = { ...next[pIdx], badge: e.target.value };
                                                                            updateSelectedData({ packages: next });
                                                                        }}
                                                                        placeholder="Badge (optional)"
                                                                    />
                                                                </div>
                                                            )
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                updateSelectedData({
                                                                    packages: [
                                                                        ...((sd.packages as Array<unknown>) ?? []),
                                                                        {
                                                                            id: `pack-${Date.now()}`,
                                                                            title: 'নতুন প্যাকেজ',
                                                                            subtitle: '৫০ml বটল',
                                                                            price: 990,
                                                                            oldPrice: 1200,
                                                                            freeDelivery: false,
                                                                        },
                                                                    ],
                                                                })
                                                            }
                                                            className="w-full"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                            Add Package
                                                        </Button>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'hero' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.badge ?? '')}
                                                            onChange={(e) => updateSelectedData({ badge: e.target.value })}
                                                            placeholder="Badge text"
                                                        />
                                                        <Input
                                                            value={String(sd.title ?? '')}
                                                            onChange={(e) => updateSelectedData({ title: e.target.value })}
                                                            placeholder="Hero Headline"
                                                        />
                                                        <Textarea
                                                            rows={3}
                                                            value={String(sd.subtitle ?? '')}
                                                            onChange={(e) => updateSelectedData({ subtitle: e.target.value })}
                                                            placeholder="Hero Subtitle"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.ctaLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ ctaLabel: e.target.value })}
                                                                placeholder="Button Label"
                                                            />
                                                            <Input
                                                                value={String(sd.ctaHref ?? '')}
                                                                onChange={(e) => updateSelectedData({ ctaHref: e.target.value })}
                                                                placeholder="/products"
                                                            />
                                                        </div>
                                                        <Input
                                                            value={String(sd.imageUrl ?? '')}
                                                            onChange={(e) => updateSelectedData({ imageUrl: e.target.value })}
                                                            placeholder="Hero Image URL (optional)"
                                                        />
                                                    </div>
                                                )}

                                                {selectedSection.type === 'features' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.heading ?? '')}
                                                            onChange={(e) => updateSelectedData({ heading: e.target.value })}
                                                            placeholder="Section Heading"
                                                        />
                                                        {((sd.items as Array<{ title?: string; description?: string }>) ?? []).map(
                                                            (feat, fIdx) => (
                                                                <div key={fIdx} className="space-y-1.5 rounded-lg border border-border p-2.5">
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-[11px] font-semibold text-muted-foreground">
                                                                            Item {fIdx + 1}
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const next = ((sd.items as Array<unknown>) ?? []).filter(
                                                                                    (_, i) => i !== fIdx
                                                                                );
                                                                                updateSelectedData({ items: next });
                                                                            }}
                                                                            className="text-destructive hover:opacity-80"
                                                                        >
                                                                            <Trash2 className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </div>
                                                                    <Input
                                                                        value={feat.title ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.items as Array<{ title?: string; description?: string }>) ?? [])];
                                                                            next[fIdx] = { ...next[fIdx], title: e.target.value };
                                                                            updateSelectedData({ items: next });
                                                                        }}
                                                                        placeholder="Feature title"
                                                                    />
                                                                    <Input
                                                                        value={feat.description ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.items as Array<{ title?: string; description?: string }>) ?? [])];
                                                                            next[fIdx] = { ...next[fIdx], description: e.target.value };
                                                                            updateSelectedData({ items: next });
                                                                        }}
                                                                        placeholder="Short description"
                                                                    />
                                                                </div>
                                                            )
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                updateSelectedData({
                                                                    items: [
                                                                        ...((sd.items as Array<unknown>) ?? []),
                                                                        { title: 'New Feature', description: 'Feature details' },
                                                                    ],
                                                                })
                                                            }
                                                            className="w-full"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                            Add Feature Item
                                                        </Button>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'offer' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.badge ?? '')}
                                                            onChange={(e) => updateSelectedData({ badge: e.target.value })}
                                                            placeholder="Offer badge"
                                                        />
                                                        <Input
                                                            value={String(sd.title ?? '')}
                                                            onChange={(e) => updateSelectedData({ title: e.target.value })}
                                                            placeholder="Offer title"
                                                        />
                                                        <Textarea
                                                            rows={2}
                                                            value={String(sd.description ?? '')}
                                                            onChange={(e) => updateSelectedData({ description: e.target.value })}
                                                            placeholder="Offer description"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.priceLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ priceLabel: e.target.value })}
                                                                placeholder="Offer Price (৳2,490)"
                                                            />
                                                            <Input
                                                                value={String(sd.originalPriceLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ originalPriceLabel: e.target.value })}
                                                                placeholder="Regular Price (৳3,200)"
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.ctaLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ ctaLabel: e.target.value })}
                                                                placeholder="Button Label"
                                                            />
                                                            <Input
                                                                value={String(sd.ctaHref ?? '')}
                                                                onChange={(e) => updateSelectedData({ ctaHref: e.target.value })}
                                                                placeholder="/products"
                                                            />
                                                        </div>
                                                        <Input
                                                            value={String(sd.imageUrl ?? '')}
                                                            onChange={(e) => updateSelectedData({ imageUrl: e.target.value })}
                                                            placeholder="Product Image URL (optional)"
                                                        />
                                                    </div>
                                                )}

                                                {selectedSection.type === 'image_text' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.title ?? '')}
                                                            onChange={(e) => updateSelectedData({ title: e.target.value })}
                                                            placeholder="Section Title"
                                                        />
                                                        <Textarea
                                                            rows={3}
                                                            value={String(sd.body ?? '')}
                                                            onChange={(e) => updateSelectedData({ body: e.target.value })}
                                                            placeholder="Story / Description"
                                                        />
                                                        <Input
                                                            value={String(sd.imageUrl ?? '')}
                                                            onChange={(e) => updateSelectedData({ imageUrl: e.target.value })}
                                                            placeholder="Image URL"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant={sd.imagePosition !== 'right' ? 'default' : 'outline'}
                                                                onClick={() => updateSelectedData({ imagePosition: 'left' })}
                                                            >
                                                                Image Left
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant={sd.imagePosition === 'right' ? 'default' : 'outline'}
                                                                onClick={() => updateSelectedData({ imagePosition: 'right' })}
                                                            >
                                                                Image Right
                                                            </Button>
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.ctaLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ ctaLabel: e.target.value })}
                                                                placeholder="Button Label (optional)"
                                                            />
                                                            <Input
                                                                value={String(sd.ctaHref ?? '')}
                                                                onChange={(e) => updateSelectedData({ ctaHref: e.target.value })}
                                                                placeholder="/products"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'testimonials' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.heading ?? '')}
                                                            onChange={(e) => updateSelectedData({ heading: e.target.value })}
                                                            placeholder="Section Heading"
                                                        />
                                                        {((sd.items as Array<{ quote?: string; author?: string; location?: string }>) ?? []).map(
                                                            (t, tIdx) => (
                                                                <div key={tIdx} className="space-y-1.5 rounded-lg border border-border p-2.5">
                                                                    <Textarea
                                                                        rows={2}
                                                                        value={t.quote ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.items as Array<{ quote?: string; author?: string; location?: string }>) ?? [])];
                                                                            next[tIdx] = { ...next[tIdx], quote: e.target.value };
                                                                            updateSelectedData({ items: next });
                                                                        }}
                                                                        placeholder="Customer quote"
                                                                    />
                                                                    <div className="grid grid-cols-2 gap-2">
                                                                        <Input
                                                                            value={t.author ?? ''}
                                                                            onChange={(e) => {
                                                                                const next = [...((sd.items as Array<{ quote?: string; author?: string; location?: string }>) ?? [])];
                                                                                next[tIdx] = { ...next[tIdx], author: e.target.value };
                                                                                updateSelectedData({ items: next });
                                                                            }}
                                                                            placeholder="Name"
                                                                        />
                                                                        <Input
                                                                            value={t.location ?? ''}
                                                                            onChange={(e) => {
                                                                                const next = [...((sd.items as Array<{ quote?: string; author?: string; location?: string }>) ?? [])];
                                                                                next[tIdx] = { ...next[tIdx], location: e.target.value };
                                                                                updateSelectedData({ items: next });
                                                                            }}
                                                                            placeholder="City"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                )}

                                                {selectedSection.type === 'faq' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.heading ?? '')}
                                                            onChange={(e) => updateSelectedData({ heading: e.target.value })}
                                                            placeholder="FAQ Heading"
                                                        />
                                                        {((sd.items as Array<{ question?: string; answer?: string }>) ?? []).map(
                                                            (faqItem, qIdx) => (
                                                                <div key={qIdx} className="space-y-1.5 rounded-lg border border-border p-2.5">
                                                                    <Input
                                                                        value={faqItem.question ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.items as Array<{ question?: string; answer?: string }>) ?? [])];
                                                                            next[qIdx] = { ...next[qIdx], question: e.target.value };
                                                                            updateSelectedData({ items: next });
                                                                        }}
                                                                        placeholder="Question"
                                                                    />
                                                                    <Input
                                                                        value={faqItem.answer ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.items as Array<{ question?: string; answer?: string }>) ?? [])];
                                                                            next[qIdx] = { ...next[qIdx], answer: e.target.value };
                                                                            updateSelectedData({ items: next });
                                                                        }}
                                                                        placeholder="Answer"
                                                                    />
                                                                </div>
                                                            )
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                updateSelectedData({
                                                                    items: [
                                                                        ...((sd.items as Array<unknown>) ?? []),
                                                                        { question: 'New Question?', answer: 'Answer goes here.' },
                                                                    ],
                                                                })
                                                            }
                                                            className="w-full"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                            Add FAQ Item
                                                        </Button>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'cta' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.title ?? '')}
                                                            onChange={(e) => updateSelectedData({ title: e.target.value })}
                                                            placeholder="CTA Title"
                                                        />
                                                        <Input
                                                            value={String(sd.subtitle ?? '')}
                                                            onChange={(e) => updateSelectedData({ subtitle: e.target.value })}
                                                            placeholder="CTA Subtitle"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.buttonLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ buttonLabel: e.target.value })}
                                                                placeholder="Button Label"
                                                            />
                                                            <Input
                                                                value={String(sd.buttonHref ?? '')}
                                                                onChange={(e) => updateSelectedData({ buttonHref: e.target.value })}
                                                                placeholder="/products"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'divider' && (
                                                    <Input
                                                        value={String(sd.label ?? '')}
                                                        onChange={(e) => updateSelectedData({ label: e.target.value })}
                                                        placeholder="Divider label (optional)"
                                                    />
                                                )}
                                            </>
                                        )}
                                    </div>
                                )}

                                {leftTab === 'style' && (
                                    <div className="space-y-4">
                                        {!selectedSection ? (
                                            <p className="py-6 text-center text-xs text-muted-foreground">
                                                Select a block on the canvas to customize its colors &amp; spacing.
                                            </p>
                                        ) : (
                                            <>
                                                <div className="space-y-1.5">
                                                    <Label>Text Alignment</Label>
                                                    <div className="grid grid-cols-3 gap-1.5">
                                                        {[
                                                            { val: 'left', icon: AlignLeft, label: 'Left' },
                                                            { val: 'center', icon: AlignCenter, label: 'Center' },
                                                            { val: 'right', icon: AlignRight, label: 'Right' },
                                                        ].map((opt) => {
                                                            const Icon = opt.icon;
                                                            return (
                                                                <Button
                                                                    key={opt.val}
                                                                    type="button"
                                                                    size="sm"
                                                                    variant={(sd.textAlign ?? 'left') === opt.val ? 'default' : 'outline'}
                                                                    onClick={() => updateSelectedData({ textAlign: opt.val })}
                                                                >
                                                                    <Icon className="h-3.5 w-3.5" />
                                                                    {opt.label}
                                                                </Button>
                                                            );
                                                        })}
                                                    </div>
                                                </div>

                                                <div className="space-y-1.5">
                                                    <Label>Vertical Padding</Label>
                                                    <div className="grid grid-cols-3 gap-1.5">
                                                        {['compact', 'normal', 'spacious'].map((pad) => (
                                                            <Button
                                                                key={pad}
                                                                type="button"
                                                                size="sm"
                                                                variant={(sd.paddingY ?? 'normal') === pad ? 'default' : 'outline'}
                                                                onClick={() => updateSelectedData({ paddingY: pad })}
                                                                className="capitalize"
                                                            >
                                                                {pad}
                                                            </Button>
                                                        ))}
                                                    </div>
                                                </div>

                                                {selectedSection.type === 'brand_header' && (
                                                    <div className="space-y-2.5">
                                                        <div className="grid grid-cols-3 gap-2">
                                                            <Input
                                                                value={String(sd.iconText ?? '')}
                                                                onChange={(e) => updateSelectedData({ iconText: e.target.value })}
                                                                placeholder="✨"
                                                            />
                                                            <div className="col-span-2">
                                                                <Input
                                                                    value={String(sd.brandName ?? '')}
                                                                    onChange={(e) => updateSelectedData({ brandName: e.target.value })}
                                                                    placeholder="Brand Name"
                                                                />
                                                            </div>
                                                        </div>
                                                        <Input
                                                            value={String(sd.tagline ?? '')}
                                                            onChange={(e) => updateSelectedData({ tagline: e.target.value })}
                                                            placeholder="Tagline"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.badge1 ?? '')}
                                                                onChange={(e) => updateSelectedData({ badge1: e.target.value })}
                                                                placeholder="Badge 1"
                                                            />
                                                            <Input
                                                                value={String(sd.badge2 ?? '')}
                                                                onChange={(e) => updateSelectedData({ badge2: e.target.value })}
                                                                placeholder="Badge 2"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'video_hero' && (
                                                    <div className="space-y-2.5">
                                                        <Textarea
                                                            rows={2}
                                                            value={String(sd.title ?? '')}
                                                            onChange={(e) => updateSelectedData({ title: e.target.value })}
                                                            placeholder="Main Headline"
                                                        />
                                                        <Textarea
                                                            rows={2}
                                                            value={String(sd.subtitle ?? '')}
                                                            onChange={(e) => updateSelectedData({ subtitle: e.target.value })}
                                                            placeholder="Sub Headline"
                                                        />
                                                        <Input
                                                            value={String(sd.videoUrl ?? '')}
                                                            onChange={(e) => updateSelectedData({ videoUrl: e.target.value })}
                                                            placeholder="YouTube Embed URL"
                                                        />
                                                        <Input
                                                            value={String(sd.priceTitle ?? '')}
                                                            onChange={(e) => updateSelectedData({ priceTitle: e.target.value })}
                                                            placeholder="Price Box Title"
                                                        />
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.priceLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ priceLabel: e.target.value })}
                                                                placeholder="Offer Price (৳২,২৫০/-)"
                                                            />
                                                            <Input
                                                                value={String(sd.oldPriceLabel ?? '')}
                                                                onChange={(e) => updateSelectedData({ oldPriceLabel: e.target.value })}
                                                                placeholder="Old Price (৳২,৯৫০)"
                                                            />
                                                        </div>
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <Input
                                                                value={String(sd.callPhone ?? '')}
                                                                onChange={(e) => updateSelectedData({ callPhone: e.target.value })}
                                                                placeholder="Call Phone"
                                                            />
                                                            <Input
                                                                value={String(sd.whatsappPhone ?? '')}
                                                                onChange={(e) => updateSelectedData({ whatsappPhone: e.target.value })}
                                                                placeholder="WhatsApp (8801...)"
                                                            />
                                                        </div>
                                                        <Input
                                                            value={String(sd.ctaLabel ?? '')}
                                                            onChange={(e) => updateSelectedData({ ctaLabel: e.target.value })}
                                                            placeholder="Order Button Text"
                                                        />
                                                    </div>
                                                )}

                                                {selectedSection.type === 'package_order' && (
                                                    <div className="space-y-2.5">
                                                        <Input
                                                            value={String(sd.heading ?? '')}
                                                            onChange={(e) => updateSelectedData({ heading: e.target.value })}
                                                            placeholder="Order Form Heading"
                                                        />
                                                        <Input
                                                            value={String(sd.subheading ?? '')}
                                                            onChange={(e) => updateSelectedData({ subheading: e.target.value })}
                                                            placeholder="Order Form Subtitle"
                                                        />
                                                        <Input
                                                            value={String(sd.submitLabel ?? '')}
                                                            onChange={(e) => updateSelectedData({ submitLabel: e.target.value })}
                                                            placeholder="Submit Button Label"
                                                        />
                                                        <p className="pt-1 text-[11px] font-bold text-foreground">Packages</p>
                                                        {((sd.packages as Array<{ id?: string; badge?: string; title?: string; accord?: string; subtitle?: string; price?: number; oldPrice?: number; imageUrl?: string; freeDelivery?: boolean }>) ?? []).map(
                                                            (pack, pIdx) => (
                                                                <div key={pIdx} className="space-y-1.5 rounded-lg border border-border p-2.5">
                                                                    <div className="flex items-center justify-between">
                                                                        <span className="text-[11px] font-semibold text-primary">
                                                                            Package {pIdx + 1}
                                                                        </span>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => {
                                                                                const next = ((sd.packages as Array<unknown>) ?? []).filter((_, i) => i !== pIdx);
                                                                                updateSelectedData({ packages: next });
                                                                            }}
                                                                            className="text-destructive"
                                                                        >
                                                                            <Trash2 className="h-3.5 w-3.5" />
                                                                        </button>
                                                                    </div>
                                                                    <Input
                                                                        value={pack.title ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                            next[pIdx] = { ...next[pIdx], title: e.target.value };
                                                                            updateSelectedData({ packages: next });
                                                                        }}
                                                                        placeholder="Package Title"
                                                                    />
                                                                    <div className="grid grid-cols-2 gap-1.5">
                                                                        <Input
                                                                            type="number"
                                                                            value={pack.price ?? 0}
                                                                            onChange={(e) => {
                                                                                const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                                next[pIdx] = { ...next[pIdx], price: Number(e.target.value) };
                                                                                updateSelectedData({ packages: next });
                                                                            }}
                                                                            placeholder="Price"
                                                                        />
                                                                        <Input
                                                                            type="number"
                                                                            value={pack.oldPrice ?? ''}
                                                                            onChange={(e) => {
                                                                                const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                                next[pIdx] = { ...next[pIdx], oldPrice: Number(e.target.value) };
                                                                                updateSelectedData({ packages: next });
                                                                            }}
                                                                            placeholder="Old Price"
                                                                        />
                                                                    </div>
                                                                    <Input
                                                                        value={pack.imageUrl ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                            next[pIdx] = { ...next[pIdx], imageUrl: e.target.value };
                                                                            updateSelectedData({ packages: next });
                                                                        }}
                                                                        placeholder="Image URL"
                                                                    />
                                                                    <Input
                                                                        value={pack.badge ?? ''}
                                                                        onChange={(e) => {
                                                                            const next = [...((sd.packages as Array<Record<string, unknown>>) ?? [])];
                                                                            next[pIdx] = { ...next[pIdx], badge: e.target.value };
                                                                            updateSelectedData({ packages: next });
                                                                        }}
                                                                        placeholder="Badge (optional)"
                                                                    />
                                                                </div>
                                                            )
                                                        )}
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={() =>
                                                                updateSelectedData({
                                                                    packages: [
                                                                        ...((sd.packages as Array<unknown>) ?? []),
                                                                        {
                                                                            id: `pack-${Date.now()}`,
                                                                            title: 'নতুন প্যাকেজ',
                                                                            subtitle: '৫০ml বটল',
                                                                            price: 990,
                                                                            oldPrice: 1200,
                                                                            freeDelivery: false,
                                                                        },
                                                                    ],
                                                                })
                                                            }
                                                            className="w-full"
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                            Add Package
                                                        </Button>
                                                    </div>
                                                )}

                                                {selectedSection.type === 'hero' && (
                                                    <div className="space-y-1.5">
                                                        <Label>Hero Gradient Theme</Label>
                                                        <div className="grid grid-cols-2 gap-1.5">
                                                            {HERO_GRADIENTS.map((g) => (
                                                                <button
                                                                    key={g.value}
                                                                    type="button"
                                                                    onClick={() => updateSelectedData({ gradient: g.value, bgColor: '' })}
                                                                    className={`rounded-lg border p-2 text-left text-[11px] font-semibold ${
                                                                        sd.gradient === g.value
                                                                            ? 'border-primary ring-1 ring-primary'
                                                                            : 'border-border'
                                                                    }`}
                                                                >
                                                                    <span className={`mb-1 block h-4 w-full rounded bg-linear-to-r ${g.value}`} />
                                                                    {g.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div className="space-y-1.5">
                                                        <Label>Custom Background</Label>
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="color"
                                                                value={String(sd.bgColor || '#0f172a')}
                                                                onChange={(e) => updateSelectedData({ bgColor: e.target.value })}
                                                                className="h-9 w-10 cursor-pointer rounded border border-border bg-card p-0.5"
                                                            />
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => updateSelectedData({ bgColor: '' })}
                                                            >
                                                                Reset
                                                            </Button>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <Label>Text Color</Label>
                                                        <div className="flex items-center gap-2">
                                                            <input
                                                                type="color"
                                                                value={String(sd.textColor || '#ffffff')}
                                                                onChange={(e) => updateSelectedData({ textColor: e.target.value })}
                                                                className="h-9 w-10 cursor-pointer rounded border border-border bg-card p-0.5"
                                                            />
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => updateSelectedData({ textColor: '' })}
                                                            >
                                                                Reset
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}

                                {leftTab === 'page' && (
                                    <div className="space-y-3">
                                        <div className="space-y-1.5">
                                            <Label required>Page Title</Label>
                                            <Input
                                                value={data.title}
                                                onChange={(e) => setData('title', e.target.value)}
                                                placeholder="e.g. Eid Mega Sale"
                                                error={errors.title}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label>URL Slug (Optional)</Label>
                                            <Input
                                                value={data.slug}
                                                onChange={(e) => setData('slug', e.target.value)}
                                                placeholder="eid-mega-sale"
                                                error={errors.slug}
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <Label>Meta Description</Label>
                                            <Textarea
                                                rows={3}
                                                value={data.meta_description}
                                                onChange={(e) => setData('meta_description', e.target.value)}
                                                placeholder="SEO summary for this landing page..."
                                            />
                                        </div>
                                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                                            <Checkbox
                                                checked={data.is_published}
                                                onCheckedChange={(v) => setData('is_published', Boolean(v))}
                                            />
                                            Published (Live at /lp/{data.slug || 'auto-slug'})
                                        </label>
                                    </div>
                                )}
                            </div>
                        </Card>
                    </div>

                    {/* Right Panel: Interactive Drag-and-Drop Live Canvas */}
                    <div className="xl:col-span-8">
                        <div className="overflow-hidden rounded-2xl border border-border bg-muted/20 shadow-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-4 py-2.5">
                                <span className="text-xs font-bold text-foreground">
                                    Interactive Live Canvas — Drag blocks to reorder or drop new widgets
                                </span>
                                <div className="flex items-center gap-1 rounded-lg border border-border bg-muted/40 p-0.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={previewDevice === 'desktop' ? 'default' : 'ghost'}
                                        onClick={() => setPreviewDevice('desktop')}
                                        className="h-7 px-2 text-xs"
                                    >
                                        <Monitor className="h-3.5 w-3.5" />
                                        PC (900px)
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={previewDevice === 'mobile' ? 'default' : 'ghost'}
                                        onClick={() => setPreviewDevice('mobile')}
                                        className="h-7 px-2 text-xs"
                                    >
                                        <Smartphone className="h-3.5 w-3.5" />
                                        Mobile
                                    </Button>
                                </div>
                            </div>

                            <div
                                className="min-h-[65vh] overflow-y-auto p-4 sm:p-6"
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => handleCanvasDropAt(e, data.sections.length)}
                            >
                                <div
                                    className={`mx-auto transition-all duration-200 ${
                                        previewDevice === 'mobile'
                                            ? 'max-w-[390px] rounded-2xl border-4 border-slate-800 bg-background p-3 shadow-lg'
                                            : 'w-full max-w-[900px]'
                                    }`}
                                >
                                    <LandingPageRenderer
                                        sections={data.sections}
                                        isPreview
                                        selectedSectionId={selectedSectionId}
                                        selectedElementKey={selectedElementKey}
                                        dragOverIndex={dragOverIndex}
                                        onSelectSection={(id) => {
                                            setSelectedSectionId(id);
                                            setSelectedElementKey(null);
                                            setLeftTab('content');
                                        }}
                                        onSelectElement={(sectionId, elementKey) => {
                                            setSelectedSectionId(sectionId);
                                            setSelectedElementKey(elementKey);
                                            setLeftTab('content');
                                        }}
                                        onDragStartSection={(index) => {
                                            setDraggedSectionIndex(index);
                                            setDraggedWidget(null);
                                        }}
                                        onDragOverSection={(e, index) => {
                                            e.preventDefault();
                                            setDragOverIndex(index);
                                        }}
                                        onDropSection={handleCanvasDropAt}
                                        onMoveSection={moveSection}
                                        onDuplicateSection={duplicateSection}
                                        onDeleteSection={removeSection}
                                        onUpdateSectionData={updateSectionDataByIndex}
                                    />

                                    {draggedWidget && (
                                        <div
                                            onDragOver={(e) => e.preventDefault()}
                                            onDrop={(e) => handleCanvasDropAt(e, data.sections.length)}
                                            className="mt-4 rounded-2xl border-2 border-dashed border-primary bg-primary/5 p-6 text-center text-xs font-semibold text-primary"
                                        >
                                            Drop widget here to add to bottom
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="sticky bottom-3 z-10 flex items-center justify-between gap-2 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-md backdrop-blur-xs">
                    <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                        <span>Page Title:</span>
                        <Input
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            placeholder="Enter page title..."
                            className="h-8 w-56 text-xs"
                            required
                        />
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <Button asChild variant="outline">
                            <Link href="/admin/website/landing-builder">Cancel</Link>
                        </Button>
                        <Button type="submit" loading={processing}>
                            {isEdit ? <Check /> : <Plus />}
                            {isEdit ? 'Save Landing Page' : 'Create Landing Page'}
                        </Button>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}
