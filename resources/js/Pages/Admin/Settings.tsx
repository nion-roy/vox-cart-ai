import React from 'react';
import { useForm } from '@inertiajs/react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface SettingsProps {
    settings: Array<{ id: number; group: string; key: string; value: string | null }>;
    runtime: {
        ai_provider: string;
        ai_model: string;
        ai_configured: boolean;
        voice_default_language: string;
        currency: string;
        payment_default: string;
    };
}

export default function Settings({ settings, runtime }: SettingsProps) {
    const { data, setData, post, processing, reset } = useForm({
        group: 'store',
        key: '',
        value: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/admin/settings', { onSuccess: () => reset() });
    };

    return (
        <AdminLayout title="Settings">
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Runtime Environment Status</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        <div className="flex justify-between border-b border-border pb-2">
                            <span className="text-muted-foreground">AI Provider / Model</span>
                            <span className="font-medium">
                                {runtime.ai_provider} · {runtime.ai_model}
                            </span>
                        </div>
                        <div className="flex justify-between border-b border-border pb-2">
                            <span className="text-muted-foreground">AI API Key</span>
                            <Badge variant={runtime.ai_configured ? 'success' : 'warning'}>
                                {runtime.ai_configured ? 'Configured' : 'Fallback Parser Active'}
                            </Badge>
                        </div>
                        <div className="flex justify-between border-b border-border pb-2">
                            <span className="text-muted-foreground">Voice Default Language</span>
                            <span className="font-medium">{runtime.voice_default_language}</span>
                        </div>
                        <div className="flex justify-between border-b border-border pb-2">
                            <span className="text-muted-foreground">Currency</span>
                            <span className="font-medium">{runtime.currency}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Default Payment Gateway</span>
                            <span className="font-medium uppercase">{runtime.payment_default}</span>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Store Settings</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <form onSubmit={submit} className="space-y-3">
                            <Input value={data.group} onChange={(e) => setData('group', e.target.value)} placeholder="Group (e.g. store, seo)" required />
                            <Input value={data.key} onChange={(e) => setData('key', e.target.value)} placeholder="Setting key (e.g. support_phone)" required />
                            <Input value={data.value} onChange={(e) => setData('value', e.target.value)} placeholder="Value" />
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Saving...' : 'Save Setting'}
                            </Button>
                        </form>

                        {settings.length > 0 && (
                            <div className="space-y-2 border-t border-border pt-4 text-xs">
                                {settings.map((s) => (
                                    <div key={s.id} className="flex justify-between">
                                        <span className="font-medium">
                                            [{s.group}] {s.key}
                                        </span>
                                        <span className="text-muted-foreground">{s.value ?? '-'}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
