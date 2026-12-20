import React from 'react';
import { useForm } from '@inertiajs/react';
import { Check, Globe, Mail, Phone, Save, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface CustomerProfileUser {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    preferred_language: 'en' | 'bn';
}

export function ProfileFormCard({ user }: { user: CustomerProfileUser }) {
    const { data, setData, patch, processing, recentlySuccessful, errors } = useForm({
        name: user.name,
        phone: user.phone ?? '',
        preferred_language: user.preferred_language,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        patch('/account/profile');
    };

    const languages: Array<{ value: 'en' | 'bn'; title: string; subtitle: string }> = [
        { value: 'en', title: 'English', subtitle: 'Default English replies & voice' },
        { value: 'bn', title: 'বাংলা (Bangla)', subtitle: 'বাংলা ও বাংলিশ সাপোর্ট' },
    ];

    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <User className="h-4 w-4 text-primary" />
                    Account Information
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="name" className="flex items-center gap-1.5">
                                <User className="h-3.5 w-3.5 text-muted-foreground" />
                                Full Name
                            </Label>
                            <Input
                                id="name"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                            />
                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="phone" className="flex items-center gap-1.5">
                                <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                                Phone Number
                            </Label>
                            <Input
                                id="phone"
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                placeholder="017XXXXXXXX"
                            />
                            {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="email" className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                            Email Address
                        </Label>
                        <Input id="email" value={user.email} disabled className="bg-muted/50" />
                    </div>

                    <div className="space-y-2">
                        <Label className="flex items-center gap-1.5">
                            <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                            Preferred Voice AI Language
                        </Label>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {languages.map((lang) => {
                                const selected = data.preferred_language === lang.value;
                                return (
                                    <button
                                        key={lang.value}
                                        type="button"
                                        onClick={() => setData('preferred_language', lang.value)}
                                        className={`flex cursor-pointer items-start justify-between rounded-xl border p-3.5 text-left transition-all ${
                                            selected
                                                ? 'border-primary bg-primary/5 ring-2 ring-primary/15'
                                                : 'border-border bg-card hover:bg-muted/50'
                                        }`}
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-foreground">{lang.title}</p>
                                            <p className="mt-0.5 text-xs text-muted-foreground">{lang.subtitle}</p>
                                        </div>
                                        {selected && (
                                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                                <Check className="h-3 w-3" />
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                        <Button type="submit" disabled={processing} loading={processing} className="gap-1.5">
                            {!processing && <Save className="h-4 w-4" />}
                            {processing ? 'Saving...' : 'Save Changes'}
                        </Button>
                        {recentlySuccessful && (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                                <Check className="h-3.5 w-3.5" />
                                Saved!
                            </span>
                        )}
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
