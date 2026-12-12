import React from 'react';
import { AdminLayout } from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface AiLogsProps {
    actionLogs: Array<{ id: number; intent: string; status: string; result_summary: string; created_at: string }>;
    providerLogs: Array<{ id: number; provider: string; model: string; status: string; latency_ms: number; error_message?: string | null }>;
}

export default function AiLogs({ actionLogs, providerLogs }: AiLogsProps) {
    return (
        <AdminLayout title="Voice AI & Provider Logs">
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Recent AI Action Logs</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        {actionLogs.map((log) => (
                            <div key={log.id} className="border-b border-border pb-2 last:border-0">
                                <div className="flex items-center justify-between">
                                    <span className="font-semibold">{log.intent}</span>
                                    <Badge variant="secondary">{log.status}</Badge>
                                </div>
                                <p className="mt-1 text-xs text-muted-foreground">{log.result_summary}</p>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">AI Provider Telemetry</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                        {providerLogs.map((p) => (
                            <div key={p.id} className="flex items-center justify-between border-b border-border pb-2 last:border-0">
                                <div>
                                    <p className="font-medium">
                                        {p.provider} · {p.model}
                                    </p>
                                    <p className="text-xs text-muted-foreground">{p.latency_ms}ms</p>
                                    {p.error_message && (
                                        <p className="mt-1 text-xs text-destructive">{p.error_message}</p>
                                    )}
                                </div>
                                <Badge variant={p.status === 'success' ? 'success' : 'warning'}>{p.status}</Badge>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}
