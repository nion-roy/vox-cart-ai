import React from 'react';
import { Link, useForm } from '@inertiajs/react';
import { Phone, Lock } from 'lucide-react';
import { AuthLayout } from '@/Layouts/AuthLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <AuthLayout title="Sign in to your account" subtitle="Shop faster with Bangla & English voice AI">
            <form onSubmit={submit} className="space-y-4">
                <div className="space-y-1.5">
                    <Label htmlFor="email" required>Phone number</Label>
                    <Input
                        id="email"
                        type="text"
                        leftIcon={Phone}
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="01XXXXXXXXX"
                        error={errors.email}
                        autoComplete="username"
                        required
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
                        placeholder="Enter your password"
                        error={errors.password}
                        autoComplete="current-password"
                        required
                    />
                </div>

                <Checkbox
                    checked={data.remember}
                    onCheckedChange={(checked) => setData('remember', Boolean(checked))}
                    label="Keep me signed in"
                />

                <Button type="submit" className="w-full" loading={processing}>
                    {processing ? 'Signing in...' : 'Sign in'}
                </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
                New to VoxCart AI?{' '}
                <Link href="/register" className="font-medium text-primary hover:underline">
                    Create an account
                </Link>
            </p>
        </AuthLayout>
    );
}
