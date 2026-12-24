import React, { useEffect, useRef, useState } from 'react';
import { useForm } from '@inertiajs/react';
import { Camera, Check, Globe, KeyRound, Lock, Mail, Phone, Save, Trash2, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface CustomerProfileUser {
    id: number;
    name: string;
    email: string | null;
    phone: string | null;
    avatar_url?: string | null;
    preferred_language: 'en' | 'bn';
}

export function ProfileFormCard({ user }: { user: CustomerProfileUser }) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    const { data, setData, post, processing, recentlySuccessful, errors, reset } = useForm<{
        _method: 'patch';
        name: string;
        email: string;
        phone: string;
        preferred_language: 'en' | 'bn';
        avatar: File | null;
        remove_avatar: boolean;
        current_password: string;
        password: string;
        password_confirmation: string;
    }>({
        _method: 'patch',
        name: user.name,
        email: user.email ?? '',
        phone: user.phone ?? '',
        preferred_language: user.preferred_language,
        avatar: null,
        remove_avatar: false,
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
            }
        };
    }, [previewUrl]);

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        if (!file) return;
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }
        const nextPreviewUrl = URL.createObjectURL(file);
        setPreviewUrl(nextPreviewUrl);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('voxcart:avatar-preview', { detail: { url: nextPreviewUrl } }));
        }
        setData((prev) => ({
            ...prev,
            avatar: file,
            remove_avatar: false,
        }));
    };

    const handleRemoveAvatar = () => {
        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
        }
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('voxcart:avatar-preview', { detail: { url: null } }));
        }
        setData((prev) => ({
            ...prev,
            avatar: null,
            remove_avatar: true,
        }));
    };

    const displayedAvatar = data.remove_avatar ? null : previewUrl ?? user.avatar_url ?? null;
    const initials = user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/account/profile', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                if (previewUrl) {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                }
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                reset('avatar', 'remove_avatar', 'current_password', 'password', 'password_confirmation');
            },
        });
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
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/20 p-4">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-border bg-primary/10">
                            {displayedAvatar ? (
                                <img
                                    src={displayedAvatar}
                                    alt={user.name}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <span className="flex h-full w-full items-center justify-center text-base font-bold text-primary">
                                    {initials || <User className="h-6 w-6" />}
                                </span>
                            )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-sm font-semibold text-foreground">Profile Photo</p>
                            <p className="text-xs text-muted-foreground">
                                JPG, PNG or WEBP. Max 2MB.
                            </p>
                            {errors.avatar && <p className="text-xs text-destructive">{errors.avatar}</p>}
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleAvatarChange}
                                className="hidden"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => fileInputRef.current?.click()}
                                className="gap-1.5"
                            >
                                <Camera className="h-3.5 w-3.5" />
                                {displayedAvatar ? 'Change Photo' : 'Upload Photo'}
                            </Button>
                            {displayedAvatar && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleRemoveAvatar}
                                    className="gap-1 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Remove
                                </Button>
                            )}
                        </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <Label htmlFor="name">
                                Full Name <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="name"
                                leftIcon={User}
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Enter your full name"
                                error={errors.name}
                                required
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="phone">
                                Phone Number <span className="text-destructive">*</span>
                            </Label>
                            <Input
                                id="phone"
                                leftIcon={Phone}
                                value={data.phone}
                                onChange={(e) => setData('phone', e.target.value)}
                                placeholder="017XXXXXXXX"
                                error={errors.phone}
                                required
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <Label htmlFor="email">
                            Email Address{' '}
                            <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
                        </Label>
                        <Input
                            id="email"
                            type="email"
                            leftIcon={Mail}
                            value={data.email}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="you@example.com"
                            error={errors.email}
                        />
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

                    <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
                        <div className="flex items-center gap-2">
                            <KeyRound className="h-4 w-4 text-primary" />
                            <div>
                                <p className="text-sm font-semibold text-foreground">Change Password</p>
                                <p className="text-xs text-muted-foreground">
                                    Leave blank if you do not want to change your password.
                                </p>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="current_password">Current Password</Label>
                            <Input
                                id="current_password"
                                type="password"
                                leftIcon={Lock}
                                value={data.current_password}
                                onChange={(e) => setData('current_password', e.target.value)}
                                autoComplete="current-password"
                                placeholder="Enter current password"
                                error={errors.current_password}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="space-y-1.5">
                                <Label htmlFor="password">New Password</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    leftIcon={Lock}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    autoComplete="new-password"
                                    placeholder="Minimum 8 characters"
                                    error={errors.password}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="password_confirmation">Confirm New Password</Label>
                                <Input
                                    id="password_confirmation"
                                    type="password"
                                    leftIcon={Lock}
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    autoComplete="new-password"
                                    placeholder="Repeat new password"
                                />
                            </div>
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
