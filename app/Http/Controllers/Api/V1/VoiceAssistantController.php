<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\AI\VoiceAssistantService;
use App\Services\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class VoiceAssistantController extends Controller
{
    public function __construct(
        private readonly VoiceAssistantService $voiceService,
        private readonly CartService $cartService,
    ) {}

    public function message(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:500'],
            'language' => ['sometimes', 'string', 'max:20'],
            'page_path' => ['nullable', 'string', 'max:255'],
        ]);

        $result = $this->voiceService->handleMessage(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            $validated['message'],
            $validated['language'] ?? config('ai.voice.default_language', 'en-US'),
            $validated['page_path'] ?? null,
        );

        return response()->json($result);
    }

    public function audioMessage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'audio' => ['required', 'file', 'max:10240'],
            'language' => ['sometimes', 'string', 'max:20'],
            'page_path' => ['nullable', 'string', 'max:255'],
            'live_transcript' => ['nullable', 'string', 'max:500'],
        ]);

        $file = $request->file('audio');
        $bytes = file_get_contents($file->getRealPath()) ?: '';
        $mimeType = $file->getMimeType() ?: 'audio/webm';
        $languageHint = $validated['language'] ?? config('ai.voice.default_language', 'bn-BD');

        $result = $this->voiceService->handleAudioMessage(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            $bytes,
            $mimeType,
            $languageHint,
            $validated['page_path'] ?? null,
            $validated['live_transcript'] ?? null,
        );

        return response()->json($result);
    }

    public function transcribe(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'audio' => ['required', 'file', 'max:10240'],
            'language' => ['sometimes', 'string', 'max:20'],
        ]);

        $file = $request->file('audio');
        $bytes = file_get_contents($file->getRealPath());
        $mimeType = $file->getMimeType() ?: 'audio/webm';
        $languageHint = $validated['language'] ?? config('ai.voice.default_language', 'bn-BD');

        $text = $this->voiceService->transcribeAudio($bytes ?: '', $mimeType, $languageHint);

        return response()->json([
            'text' => $text,
        ]);
    }

    public function confirm(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string', 'max:100'],
        ]);

        $result = $this->voiceService->confirmAction(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
            $validated['token'],
        );

        return response()->json($result);
    }

    public function history(Request $request): JsonResponse
    {
        $conversation = $this->voiceService->resolveConversation(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $recent = $conversation->messages()
            ->latest('id')
            ->limit(100)
            ->get(['id', 'role', 'content', 'language', 'intent', 'structured_payload', 'created_at']);

        return response()->json([
            'conversation_id' => $conversation->id,
            'messages' => $recent->reverse()->values(),
        ]);
    }

    public function clear(Request $request): JsonResponse
    {
        $conversation = $this->voiceService->resolveConversation(
            $request->user(),
            $this->cartService->resolveGuestToken($request),
        );

        $conversation->messages()->delete();
        $conversation->update(['context_state' => []]);

        return response()->json(['message' => 'Conversation cleared.']);
    }

    public function logClientError(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'error_code' => ['required', 'string', 'max:60'],
            'language' => ['nullable', 'string', 'max:20'],
            'details' => ['nullable', 'string', 'max:255'],
        ]);

        Log::warning('Voice speech recognition client error', [
            'error_code' => $validated['error_code'],
            'language' => $validated['language'] ?? null,
            'details' => $validated['details'] ?? null,
            'user_id' => $request->user()?->id,
            'ip' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);

        return response()->json(['logged' => true]);
    }
}
