import React from 'react';
import { useForm } from '@inertiajs/react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ProfileProps {
    user: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
        preferred_language: 'en' | 'bn';
    };
}

export default function Profile({ user }: ProfileProps) {
    const { data, setData, patch, processing } = useForm({
        name: user.name,
        phone: user.phone ?? '',
        preferred_language: user.preferred_language,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        patch('/account/profile');
    };

    return (
        <CustomerLayout title="Profile & Language">
            <Card className="max-w-xl">
                <CardHeader>
                    <CardTitle className="text-base">Account Settings</CardTitle>
                </CardHeader>
                <CardContent>
                    <form onSubmit={submit} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="name">Name</Label>
                            <Input id="name" value={data.name} onChange={(e) => setData('name', e.target.value)} required />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" value={user.email} disabled />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="phone">Phone</Label>
                            <Input id="phone" value={data.phone} onChange={(e) => setData('phone', e.target.value)} />
                        </div>
                        <div className="space-y-1.5">
                            <Label htmlFor="preferred_language">Preferred Voice AI Language</Label>
                            <select
                                id="preferred_language"
                                value={data.preferred_language}
                                onChange={(e) => setData('preferred_language', e.target.value as 'en' | 'bn')}
                                className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                            >
                                <option value="en">English</option>
                                <option value="bn">Bangla (বাংলা)</option>
                            </select>
                        </div>
                        <Button type="submit" disabled={processing}>
                            {processing ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </CustomerLayout>
    );
}
