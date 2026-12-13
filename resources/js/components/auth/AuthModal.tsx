import React, { useEffect, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { useForm } from '@inertiajs/react';
import { Mail, Lock, User, Phone, X, ArrowLeft, KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface AuthModalProps {
    open: boolean;
    initialMode?: 'login' | 'register' | 'forgot';
    onOpenChange: (open: boolean) => void;
}

export function AuthModal({ open, initialMode = 'login', onOpenChange }: AuthModalProps) {
    const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
    const [otpSent, setOtpSent] = useState(false);
    const [cooldownSeconds, setCooldownSeconds] = useState(0);

    const loginForm = useForm({
        email: '',
        password: '',
        remember: false,
        stay_on_page: true,
    });

    const registerForm = useForm({
        name: '',
        phone: '',
        email: '',
        password: '',
        password_confirmation: '',
        stay_on_page: true,
    });

    const otpSendForm = useForm({
        phone: '',
    });

    const otpResetForm = useForm({
        phone: '',
        otp: '',
        password: '',
        password_confirmation: '',
    });

    const resetAllForms = () => {
        loginForm.reset();
        loginForm.clearErrors();
        registerForm.reset();
        registerForm.clearErrors();
        otpSendForm.reset();
        otpSendForm.clearErrors();
        otpResetForm.reset();
        otpResetForm.clearErrors();
        setCooldownSeconds(0);
    };

    const switchMode = (nextMode: 'login' | 'register' | 'forgot') => {
        resetAllForms();
        setOtpSent(false);
        setMode(nextMode);
    };

    useEffect(() => {
        if (open) {
            resetAllForms();
            setMode(initialMode);
            setOtpSent(false);
        }
    }, [open, initialMode]);

    useEffect(() => {
        if (!open || mode !== 'forgot' || !otpSent || cooldownSeconds <= 0) return;

        const timer = window.setInterval(() => {
            setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => window.clearInterval(timer);
    }, [open, mode, otpSent, cooldownSeconds > 0]);

    const submitLogin = (e: React.FormEvent) => {
        e.preventDefault();
        loginForm.post('/login', {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    };

    const submitRegister = (e: React.FormEvent) => {
        e.preventDefault();
        registerForm.post('/register', {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    };

    const startOtpTimers = () => {
        setCooldownSeconds(120);
    };

    const submitSendOtp = (e: React.FormEvent) => {
        e.preventDefault();
        otpSendForm.post('/forgot-password/send-otp', {
            onSuccess: () => {
                otpResetForm.setData('phone', otpSendForm.data.phone);
                otpResetForm.clearErrors();
                startOtpTimers();
                setOtpSent(true);
            },
        });
    };

    const handleResendOtp = () => {
        if (cooldownSeconds > 0 || otpSendForm.processing) return;
        otpSendForm.post('/forgot-password/send-otp', {
            onSuccess: () => {
                otpResetForm.clearErrors();
                startOtpTimers();
            },
        });
    };

    const submitResetWithOtp = (e: React.FormEvent) => {
        e.preventDefault();
        otpResetForm.post('/forgot-password/reset-otp', {
            onSuccess: () => {
                switchMode('login');
            },
        });
    };

    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-2xs transition-opacity duration-200 data-[state=open]:opacity-100 data-[state=closed]:opacity-0" />
                <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl transition-all duration-200 data-[state=open]:scale-100 data-[state=open]:opacity-100 data-[state=closed]:scale-95 data-[state=closed]:opacity-0">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <Dialog.Title className="text-xl font-bold text-foreground">
                                {mode === 'login'
                                    ? 'Sign in to VoxCart AI'
                                    : mode === 'register'
                                      ? 'Create your account'
                                      : 'Reset password via Phone OTP'}
                            </Dialog.Title>
                            <Dialog.Description className="mt-1 text-xs text-muted-foreground">
                                {mode === 'login'
                                    ? 'Sign in using your phone number and password'
                                    : mode === 'register'
                                      ? 'Join VoxCart AI for personalized voice shopping'
                                      : otpSent
                                        ? 'Enter the 5-digit OTP sent to your phone'
                                        : 'Enter your registered phone number to receive a 5-digit OTP'}
                            </Dialog.Description>
                        </div>
                        <Dialog.Close asChild>
                            <button
                                type="button"
                                className="cursor-pointer rounded-md p-1 text-muted-foreground hover:bg-muted"
                                aria-label="Close modal"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </Dialog.Close>
                    </div>

                    {mode === 'login' && (
                        <form onSubmit={submitLogin} className="mt-5 space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_login_phone" required>Phone number</Label>
                                <Input
                                    id="modal_login_phone"
                                    type="text"
                                    leftIcon={Phone}
                                    value={loginForm.data.email}
                                    onChange={(e) => loginForm.setData('email', e.target.value)}
                                    placeholder="01XXXXXXXXX"
                                    error={loginForm.errors.email}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="modal_login_password" required>Password</Label>
                                    <button
                                        type="button"
                                        onClick={() => switchMode('forgot')}
                                        className="cursor-pointer text-xs font-medium text-primary hover:underline"
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                                <Input
                                    id="modal_login_password"
                                    type="password"
                                    leftIcon={Lock}
                                    value={loginForm.data.password}
                                    onChange={(e) => loginForm.setData('password', e.target.value)}
                                    placeholder="Enter your password"
                                    error={loginForm.errors.password}
                                    required
                                />
                            </div>
                            <Checkbox
                                checked={loginForm.data.remember}
                                onCheckedChange={(c) => loginForm.setData('remember', Boolean(c))}
                                label="Keep me signed in"
                            />
                            <Button type="submit" className="w-full" loading={loginForm.processing}>
                                {loginForm.processing ? 'Signing in...' : 'Sign in'}
                            </Button>
                            <p className="text-center text-xs text-muted-foreground">
                                New to VoxCart AI?{' '}
                                <button
                                    type="button"
                                    onClick={() => switchMode('register')}
                                    className="cursor-pointer font-semibold text-primary hover:underline"
                                >
                                    Create an account
                                </button>
                            </p>
                        </form>
                    )}

                    {mode === 'register' && (
                        <form onSubmit={submitRegister} className="mt-5 space-y-3.5">
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_reg_name" required>Full name</Label>
                                <Input
                                    id="modal_reg_name"
                                    leftIcon={User}
                                    value={registerForm.data.name}
                                    onChange={(e) => registerForm.setData('name', e.target.value)}
                                    placeholder="Enter your full name"
                                    error={registerForm.errors.name}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_reg_phone" required>Phone number</Label>
                                <Input
                                    id="modal_reg_phone"
                                    leftIcon={Phone}
                                    value={registerForm.data.phone}
                                    onChange={(e) => registerForm.setData('phone', e.target.value)}
                                    placeholder="01XXXXXXXXX"
                                    error={registerForm.errors.phone}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_reg_email">Email address (Optional)</Label>
                                <Input
                                    id="modal_reg_email"
                                    type="email"
                                    leftIcon={Mail}
                                    value={registerForm.data.email}
                                    onChange={(e) => registerForm.setData('email', e.target.value)}
                                    placeholder="you@example.com (optional)"
                                    error={registerForm.errors.email}
                                />
                            </div>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="modal_reg_pass" required>Password</Label>
                                    <Input
                                        id="modal_reg_pass"
                                        type="password"
                                        leftIcon={Lock}
                                        value={registerForm.data.password}
                                        onChange={(e) => registerForm.setData('password', e.target.value)}
                                        placeholder="Min 8 chars"
                                        error={registerForm.errors.password}
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="modal_reg_confirm" required>Confirm</Label>
                                    <Input
                                        id="modal_reg_confirm"
                                        type="password"
                                        leftIcon={Lock}
                                        value={registerForm.data.password_confirmation}
                                        onChange={(e) => registerForm.setData('password_confirmation', e.target.value)}
                                        placeholder="Repeat password"
                                        required
                                    />
                                </div>
                            </div>
                            <Button type="submit" className="w-full" loading={registerForm.processing}>
                                {registerForm.processing ? 'Creating account...' : 'Create account'}
                            </Button>
                            <p className="text-center text-xs text-muted-foreground">
                                Already have an account?{' '}
                                <button
                                    type="button"
                                    onClick={() => switchMode('login')}
                                    className="cursor-pointer font-semibold text-primary hover:underline"
                                >
                                    Sign in
                                </button>
                            </p>
                        </form>
                    )}

                    {mode === 'forgot' && !otpSent && (
                        <form onSubmit={submitSendOtp} className="mt-5 space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_forgot_phone" required>Phone number</Label>
                                <Input
                                    id="modal_forgot_phone"
                                    leftIcon={Phone}
                                    value={otpSendForm.data.phone}
                                    onChange={(e) => otpSendForm.setData('phone', e.target.value)}
                                    placeholder="01XXXXXXXXX"
                                    error={otpSendForm.errors.phone}
                                    required
                                />
                            </div>
                            <Button type="submit" className="w-full" loading={otpSendForm.processing}>
                                {otpSendForm.processing ? 'Sending OTP...' : 'Send 5-Digit OTP'}
                            </Button>
                            <button
                                type="button"
                                onClick={() => switchMode('login')}
                                className="flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign in
                            </button>
                        </form>
                    )}

                    {mode === 'forgot' && otpSent && (
                        <form onSubmit={submitResetWithOtp} className="mt-5 space-y-3.5">
                            {otpSendForm.errors.phone && (
                                <p className="text-xs font-medium text-destructive">{otpSendForm.errors.phone}</p>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="modal_otp_code" required>5-Digit OTP Code</Label>
                                <Input
                                    id="modal_otp_code"
                                    leftIcon={KeyRound}
                                    maxLength={5}
                                    value={otpResetForm.data.otp}
                                    onChange={(e) => otpResetForm.setData('otp', e.target.value)}
                                    placeholder="5-digit OTP (e.g. 48291)"
                                    error={otpResetForm.errors.otp}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_otp_pass" required>New Password</Label>
                                <Input
                                    id="modal_otp_pass"
                                    type="password"
                                    leftIcon={Lock}
                                    value={otpResetForm.data.password}
                                    onChange={(e) => otpResetForm.setData('password', e.target.value)}
                                    placeholder="Min 8 chars"
                                    error={otpResetForm.errors.password}
                                    required
                                />
                            </div>
                            <div className="space-y-1.5">
                                <Label htmlFor="modal_otp_confirm" required>Confirm New Password</Label>
                                <Input
                                    id="modal_otp_confirm"
                                    type="password"
                                    leftIcon={Lock}
                                    value={otpResetForm.data.password_confirmation}
                                    onChange={(e) => otpResetForm.setData('password_confirmation', e.target.value)}
                                    placeholder="Repeat password"
                                    required
                                />
                            </div>
                            <Button type="submit" className="w-full" loading={otpResetForm.processing}>
                                {otpResetForm.processing ? 'Resetting...' : 'Reset Password'}
                            </Button>

                            <div className="flex items-center justify-between pt-1 text-xs">
                                <button
                                    type="button"
                                    onClick={() => {
                                        otpSendForm.clearErrors();
                                        otpResetForm.clearErrors();
                                        setOtpSent(false);
                                    }}
                                    className="flex cursor-pointer items-center gap-1 font-medium text-muted-foreground hover:text-foreground"
                                >
                                    <ArrowLeft className="h-3.5 w-3.5" /> Change phone
                                </button>
                                <button
                                    type="button"
                                    onClick={handleResendOtp}
                                    disabled={cooldownSeconds > 0 || otpSendForm.processing}
                                    className="cursor-pointer font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:text-muted-foreground disabled:no-underline"
                                >
                                    {otpSendForm.processing
                                        ? 'Sending...'
                                        : cooldownSeconds > 0
                                          ? `Resend OTP in ${cooldownSeconds}s`
                                          : 'Resend OTP'}
                                </button>
                            </div>
                        </form>
                    )}
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}
