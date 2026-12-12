import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';

interface SpeechRecognitionInstance {
    lang: string;
    interimResults: boolean;
    continuous: boolean;
    onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
    onerror: ((event: { error: string }) => void) | null;
    onend: (() => void) | null;
    start: () => void;
    stop: () => void;
}

declare global {
    interface Window {
        SpeechRecognition?: new () => SpeechRecognitionInstance;
        webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    }
}

export function useSpeech(defaultLanguage = 'en-US') {
    const [language, setLanguage] = useState(defaultLanguage);
    const [listening, setListening] = useState(false);
    const [speaking, setSpeaking] = useState(false);
    const [muted, setMuted] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);
    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

    const speechSupported =
        typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

    const stopListening = useCallback(() => {
        recognitionRef.current?.stop();
        setListening(false);
    }, []);

    const startListening = useCallback(
        (onFinalTranscript: (text: string) => void) => {
            if (typeof window !== 'undefined' && !window.isSecureContext) {
                const msg =
                    'Voice input requires HTTPS (or localhost). On a phone over HTTP, the browser blocks microphone access. Use HTTPS or type below.';
                setError(msg);
                axios
                    .post('/api/v1/voice/client-error', {
                        error_code: 'insecure-context',
                        language,
                        details: `${window.location.origin} is not a secure context`,
                    })
                    .catch(() => {});
                return;
            }

            if (!speechSupported) {
                setError('Browser speech recognition is not supported here. Please type your request.');
                return;
            }

            setError(null);
            setTranscript('');

            const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRec) return;

            const rec = new SpeechRec();
            rec.lang = language;
            rec.interimResults = true;
            rec.continuous = false;

            rec.onresult = (event) => {
                const lastIdx = event.results.length - 1;
                const result = event.results[lastIdx];
                const text = result?.[0]?.transcript ?? '';
                setTranscript(text);
                if (text && (result as unknown as { isFinal?: boolean }).isFinal !== false) {
                    onFinalTranscript(text);
                }
            };

            rec.onerror = (event) => {
                const errorMessages: Record<string, string> = {
                    'audio-capture':
                        'No microphone was detected or it is unavailable. Please check your mic or type your request below.',
                    'not-allowed':
                        'Microphone permission denied. Please allow microphone access or type your request.',
                    'service-not-allowed':
                        'Speech service is blocked in this browser. Please type your request below.',
                    'no-speech': 'No speech was detected. Please try speaking again.',
                    network: 'Speech recognition network error. Please check your connection or type your request.',
                };

                const friendly = errorMessages[event.error] ?? `Speech error: ${event.error}`;
                setError(friendly);
                setListening(false);

                axios
                    .post('/api/v1/voice/client-error', {
                        error_code: event.error,
                        language,
                        details: friendly,
                    })
                    .catch(() => {});
            };

            rec.onend = () => {
                setListening(false);
            };

            recognitionRef.current = rec;
            setListening(true);
            rec.start();
        },
        [language, speechSupported]
    );

    const speak = useCallback(
        (text: string, langOverride?: string) => {
            if (!ttsSupported || muted || !text) return;
            window.speechSynthesis.cancel();
            const targetLang = langOverride ?? language;
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.lang = targetLang;
            const voices = window.speechSynthesis.getVoices();
            if (voices.length > 0) {
                const langPrefix = targetLang.split('-')[0].toLowerCase();
                const matchedVoice =
                    voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ??
                    voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
                if (matchedVoice) {
                    utterance.voice = matchedVoice;
                }
            }
            utterance.onstart = () => setSpeaking(true);
            utterance.onend = () => setSpeaking(false);
            utterance.onerror = () => setSpeaking(false);
            window.speechSynthesis.speak(utterance);
        },
        [language, muted, ttsSupported]
    );

    const stopSpeaking = useCallback(() => {
        if (ttsSupported) {
            window.speechSynthesis.cancel();
            setSpeaking(false);
        }
    }, [ttsSupported]);

    useEffect(() => {
        return () => {
            recognitionRef.current?.stop();
            if (ttsSupported) {
                window.speechSynthesis.cancel();
            }
        };
    }, [ttsSupported]);

    return {
        language,
        setLanguage,
        listening,
        speaking,
        muted,
        setMuted,
        transcript,
        error,
        speechSupported,
        ttsSupported,
        startListening,
        stopListening,
        speak,
        stopSpeaking,
    };
}
