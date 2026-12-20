import React from 'react';
import { useForm, usePage } from '@inertiajs/react';
import { Phone, MessageCircle, MessageSquare, Mail, Headphones, Send, User, FileText, Clock, MapPin, ShieldCheck } from 'lucide-react';
import { AppLayout } from '@/Layouts/AppLayout';
import { Breadcrumb } from '@/components/shared/Breadcrumb';
import { RichHtmlContent } from '@/components/shared/RichHtmlContent';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { PageProps } from '@/types';

interface ContactPageProps {
    page: {
        title: string;
        subtitle?: string;
        content?: string;
        support_email?: string;
    };
}

export default function Contact({ page }: ContactPageProps) {
    const { app, auth } = usePage<PageProps>().props;
    const supportPhone = app?.supportPhone || '+8801700000000';
    const supportWhatsapp = (app?.supportWhatsapp || '8801700000000').replace(/\D+/g, '');
    const supportMessenger = app?.supportMessenger || 'voxcart.ai';
    const supportEmail = page.support_email || 'support@voxcart.ai';

    const { data, setData, post, processing, errors, reset } = useForm({
        name: auth?.user?.name ?? '',
        email: auth?.user?.email ?? '',
        phone: auth?.user?.phone ?? '',
        subject: '',
        message: '',
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/contact', {
            preserveScroll: true,
            onSuccess: () => {
                reset('subject', 'message');
            },
        });
    };

    return (
        <AppLayout title={page.title}>
            <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
                <Breadcrumb className="mb-4" items={[{ label: page.title }]} />

                <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
                    <div className="bg-linear-to-br from-slate-900 via-indigo-950 to-slate-900 px-5 py-7 text-white sm:px-10 sm:py-12">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                            <Headphones className="h-3.5 w-3.5 text-indigo-300" />
                            Customer Support
                        </span>
                        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-4xl">{page.title}</h1>
                        {page.subtitle && (
                            <p className="mt-2 max-w-2xl text-xs text-white/80 sm:text-base">{page.subtitle}</p>
                        )}
                    </div>

                    <div className="space-y-6 p-4 sm:space-y-8 sm:p-10">
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                            <a
                                href={`tel:${supportPhone}`}
                                className="group flex flex-col rounded-xl border border-border bg-background p-3.5 transition-all hover:border-slate-400 hover:shadow-sm sm:rounded-2xl sm:p-5"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white sm:h-10 sm:w-10">
                                    <Phone className="h-4 w-4" />
                                </span>
                                <span className="mt-3 text-xs font-bold text-foreground sm:mt-4 sm:text-sm">Phone Support</span>
                                <span className="mt-1 truncate text-[11px] font-medium text-primary sm:text-xs">{supportPhone}</span>
                            </a>

                            <a
                                href={`https://wa.me/${supportWhatsapp}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex flex-col rounded-xl border border-border bg-background p-3.5 transition-all hover:border-[#25D366]/60 hover:shadow-sm sm:rounded-2xl sm:p-5"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#25D366] text-white sm:h-10 sm:w-10">
                                    <MessageSquare className="h-4 w-4" />
                                </span>
                                <span className="mt-3 text-xs font-bold text-foreground sm:mt-4 sm:text-sm">WhatsApp</span>
                                <span className="mt-1 text-[11px] text-muted-foreground sm:text-xs">Chat on WhatsApp</span>
                            </a>

                            <a
                                href={`https://m.me/${supportMessenger}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex flex-col rounded-xl border border-border bg-background p-3.5 transition-all hover:border-[#0084FF]/60 hover:shadow-sm sm:rounded-2xl sm:p-5"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0084FF] text-white sm:h-10 sm:w-10">
                                    <MessageCircle className="h-4 w-4" />
                                </span>
                                <span className="mt-3 text-xs font-bold text-foreground sm:mt-4 sm:text-sm">Messenger</span>
                                <span className="mt-1 text-[11px] text-muted-foreground sm:text-xs">Message on Facebook</span>
                            </a>

                            <a
                                href={`mailto:${supportEmail}`}
                                className="group flex flex-col rounded-xl border border-border bg-background p-3.5 transition-all hover:border-primary/60 hover:shadow-sm sm:rounded-2xl sm:p-5"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground sm:h-10 sm:w-10">
                                    <Mail className="h-4 w-4" />
                                </span>
                                <span className="mt-3 text-xs font-bold text-foreground sm:mt-4 sm:text-sm">Email Support</span>
                                <span className="mt-1 truncate text-[11px] font-medium text-primary sm:text-xs">{supportEmail}</span>
                            </a>
                        </div>

                        <div className="border-t border-border pt-8">
                            <div className="grid gap-8 lg:grid-cols-12">
                                <div className="lg:col-span-5">
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                                        <Send className="h-3.5 w-3.5" />
                                        Send a Message
                                    </span>
                                    <h2 className="mt-3 text-xl font-bold text-foreground sm:text-2xl">
                                        Have a question or need help?
                                    </h2>
                                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                        Fill out the form and our support team will get back to you as soon as possible.
                                    </p>

                                    {page.content && (
                                        <div className="mt-5 rounded-xl border border-border bg-background p-4 text-xs sm:rounded-2xl sm:p-5 sm:text-sm">
                                            <RichHtmlContent content={page.content} />
                                        </div>
                                    )}

                                    <div className="mt-4 space-y-3">
                                        <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3.5 sm:rounded-2xl sm:p-4">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                                <Clock className="h-4 w-4" />
                                            </span>
                                            <div>
                                                <p className="text-xs font-bold text-foreground sm:text-sm">Support Hours &amp; Response</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    Daily 9:00 AM – 10:00 PM (BST) · Typical reply within 1–2 hours
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3.5 sm:rounded-2xl sm:p-4">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                                                <ShieldCheck className="h-4 w-4" />
                                            </span>
                                            <div>
                                                <p className="text-xs font-bold text-foreground sm:text-sm">Order &amp; Warranty Help</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    Include your order number (e.g. VX-...) for faster tracking or return support.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-3.5 sm:rounded-2xl sm:p-4">
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                                                <MapPin className="h-4 w-4" />
                                            </span>
                                            <div>
                                                <p className="text-xs font-bold text-foreground sm:text-sm">Head Office</p>
                                                <p className="mt-0.5 text-xs text-muted-foreground">
                                                    Dhaka, Bangladesh · Nationwide delivery in 1–4 business days
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="lg:col-span-7">
                                    <form
                                        onSubmit={handleSubmit}
                                        className="space-y-4 rounded-xl border border-border bg-background p-4 sm:rounded-2xl sm:p-6"
                                    >
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="contact-name" required>
                                                    Full Name
                                                </Label>
                                                <Input
                                                    id="contact-name"
                                                    value={data.name}
                                                    onChange={(e) => setData('name', e.target.value)}
                                                    placeholder="Your name"
                                                    leftIcon={User}
                                                    error={errors.name}
                                                    required
                                                />
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="contact-email" required>
                                                    Email Address
                                                </Label>
                                                <Input
                                                    id="contact-email"
                                                    type="email"
                                                    value={data.email}
                                                    onChange={(e) => setData('email', e.target.value)}
                                                    placeholder="you@example.com"
                                                    leftIcon={Mail}
                                                    error={errors.email}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="contact-phone">Phone Number</Label>
                                                <Input
                                                    id="contact-phone"
                                                    value={data.phone}
                                                    onChange={(e) => setData('phone', e.target.value)}
                                                    placeholder="017XXXXXXXX (Optional)"
                                                    leftIcon={Phone}
                                                    error={errors.phone}
                                                />
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="contact-subject" required>
                                                    Subject
                                                </Label>
                                                <Input
                                                    id="contact-subject"
                                                    value={data.subject}
                                                    onChange={(e) => setData('subject', e.target.value)}
                                                    placeholder="Order inquiry, product question..."
                                                    leftIcon={FileText}
                                                    error={errors.subject}
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="contact-message" required>
                                                Message
                                            </Label>
                                            <Textarea
                                                id="contact-message"
                                                rows={4}
                                                value={data.message}
                                                onChange={(e) => setData('message', e.target.value)}
                                                placeholder="Write your message here..."
                                                error={errors.message}
                                                required
                                            />
                                        </div>

                                        <div className="flex justify-end pt-1">
                                            <Button type="submit" loading={processing} className="w-full sm:w-auto">
                                                <Send className="h-4 w-4" />
                                                Send Message
                                            </Button>
                                        </div>
                                    </form>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
