import React from 'react';
import { Link, useForm } from '@inertiajs/react';
import { User, Phone, Mail, Lock } from 'lucide-react';
import { AuthLayout } from '@/Layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        phone: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <AuthLayout title="Create your account" subtitle="Join VoxCart AI for personalized voice shopping">
            <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5">
                    <Label htmlFor="name" required>Full name</Label>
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
                    <Label htmlFor="phone" required>Phone number</Label>
                    <Input
                        id="phone"
                        leftIcon={Phone}
                        value={data.phone}
                        onChange={(e) => setData('phone', e.target.value)}
                        placeholder="01XXXXXXXXX"
                        error={errors.phone}
                        required
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="email">Email address (Optional)</Label>
                    <Input
                        id="email"
                        type="email"
                        leftIcon={Mail}
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="you@example.com (optional)"
                        error={errors.email}
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password" required>Password</Label>
                    <Input
                        id="password"
                        type="password"
                        leftIcon={Lock}
                        value={data.password}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Min 8 chars"
                        error={errors.password}
                        required
                    />
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="password_confirmation" required>Confirm password</Label>
                    <Input
                        id="password_confirmation"
                        type="password"
                        leftIcon={Lock}
                        value={data.password_confirmation}
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        placeholder="Repeat password"
                        required
                    />
                </div>

                <Button type="submit" className="w-full" loading={processing}>
                    {processing ? 'Creating account...' : 'Create account'}
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link href="/login" className="font-medium text-primary hover:underline">
                    Sign in
                </Link>
            </p>
        </AuthLayout>
    );
}
