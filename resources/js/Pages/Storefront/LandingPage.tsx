import React from 'react';
import { Head } from '@inertiajs/react';
import { LandingPageRenderer, type LandingSection } from '@/components/storefront/LandingPageRenderer';

interface LandingPageProps {
    landingPage: {
        id: number;
        title: string;
        slug: string;
        meta_description: string | null;
        sections: LandingSection[];
    };
}

export default function LandingPage({ landingPage }: LandingPageProps) {
    return (
        <div className="min-h-screen bg-[#fbf9f4] text-foreground">
            <Head title={landingPage.title}>
                {landingPage.meta_description && (
                    <meta name="description" content={landingPage.meta_description} />
                )}
            </Head>

            <main className="mx-auto w-full max-w-[900px] px-2.5 py-3 sm:px-3.5 sm:py-4">
                <LandingPageRenderer sections={landingPage.sections ?? []} />
            </main>
        </div>
    );
}
