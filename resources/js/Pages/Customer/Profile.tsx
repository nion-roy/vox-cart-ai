import React from 'react';
import { UserCog } from 'lucide-react';
import { CustomerLayout } from '@/Layouts/CustomerLayout';
import { ProfileFormCard, type CustomerProfileUser } from '@/components/customer/ProfileFormCard';

export default function Profile({ user }: { user: CustomerProfileUser }) {
    return (
        <CustomerLayout title="Profile & Language">
            <div className="space-y-6">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <UserCog className="h-5 w-5" />
                    </span>
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">Profile &amp; Preferences</h1>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                            Update your personal details and choose your preferred Voice AI language.
                        </p>
                    </div>
                </div>

                <ProfileFormCard user={user} />
            </div>
        </CustomerLayout>
    );
}
