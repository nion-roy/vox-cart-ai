<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Requests\Auth\ResetPasswordOtpRequest;
use App\Http\Requests\Auth\SendOtpRequest;
use App\Services\AuthService;
use App\Services\OtpService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function __construct(
        private readonly AuthService $authService,
        private readonly OtpService $otpService,
    ) {}

    public function showLogin(): Response
    {
        return Inertia::render('Auth/Login');
    }

    public function login(LoginRequest $request): RedirectResponse
    {
        $user = $this->authService->login(
            $request->string('email')->toString(),
            $request->string('password')->toString(),
            $request->boolean('remember'),
            $request,
        );

        if ($request->boolean('stay_on_page')) {
            return back()->with('success', 'Signed in successfully.');
        }

        if ($user->isAdmin()) {
            return redirect()->intended(route('admin.dashboard'));
        }

        return redirect()->intended(route('home'));
    }

    public function showRegister(): Response
    {
        return Inertia::render('Auth/Register');
    }

    public function register(RegisterRequest $request): RedirectResponse
    {
        $this->authService->register($request->validated(), $request);

        if ($request->boolean('stay_on_page')) {
            return back()->with('success', 'Welcome to VoxCart AI!');
        }

        return redirect()->route('home')->with('success', 'Welcome to VoxCart AI!');
    }

    public function logout(Request $request): RedirectResponse
    {
        $previousPath = (string) parse_url(url()->previous(), PHP_URL_PATH);
        $this->authService->logout($request);

        if (str_starts_with($previousPath, '/admin') || str_starts_with($previousPath, '/account') || str_starts_with($previousPath, '/orders')) {
            return redirect()->route('home');
        }

        return back();
    }

    public function sendOtp(SendOtpRequest $request): RedirectResponse
    {
        $phone = $request->string('phone')->toString();
        $otp = $this->otpService->sendPasswordResetOtp($phone);

        $message = config('app.debug')
            ? "5-digit OTP sent to {$phone} (Dev OTP: {$otp})."
            : "A 5-digit OTP has been sent to {$phone}.";

        return back()->with('success', $message);
    }

    public function resetWithOtp(ResetPasswordOtpRequest $request): RedirectResponse
    {
        $this->otpService->resetPasswordWithOtp(
            $request->string('phone')->toString(),
            $request->string('otp')->toString(),
            $request->string('password')->toString(),
        );

        return back()->with('success', 'Password reset successful! You can now sign in.');
    }
}
