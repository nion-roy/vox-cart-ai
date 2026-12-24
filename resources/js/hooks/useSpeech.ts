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
    const [muted, setMuted] = useState(true);
    const [transcript, setTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);
    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const silenceTimerRef = useRef<number | null>(null);
    const maxTimerRef = useRef<number | null>(null);
    const audioContextRef = useRef<AudioContext | null>(null);
    const abortedStartRef = useRef(false);

    const mediaSupported =
        typeof window !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof MediaRecorder !== 'undefined';

    const legacySpeechSupported =
        typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

    const speechSupported = mediaSupported || legacySpeechSupported;
    const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

    const cleanupAudio = useCallback(() => {
        if (silenceTimerRef.current !== null) {
            window.clearInterval(silenceTimerRef.current);
            silenceTimerRef.current = null;
        }
        if (maxTimerRef.current !== null) {
            window.clearTimeout(maxTimerRef.current);
            maxTimerRef.current = null;
        }
        if (audioContextRef.current) {
            audioContextRef.current.close().catch(() => {});
            audioContextRef.current = null;
        }
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach((track) => track.stop());
            mediaStreamRef.current = null;
        }
        mediaRecorderRef.current = null;
    }, []);

    const stopListening = useCallback(() => {
        abortedStartRef.current = true;
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
        }
        try {
            recognitionRef.current?.stop();
        } catch {
            // ignore
        }
        recognitionRef.current = null;
        setListening(false);
    }, []);

    const startLegacyRecognition = useCallback(
        (onFinalTranscript: (text: string) => void) => {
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
                setError(`Speech error: ${event.error}`);
                setListening(false);
            };

            rec.onend = () => {
                setListening(false);
            };

            recognitionRef.current = rec;
            setListening(true);
            rec.start();
        },
        [language]
    );

    const startListening = useCallback(
        async (
            onFinalTranscript: (text: string) => void,
            options?: {
                holdToTalk?: boolean;
                onAudioRecorded?: (blob: Blob, mimeType: string) => Promise<void> | void;
                onInterimTranscript?: (text: string) => void;
            }
        ) => {
            const holdToTalk = Boolean(options?.holdToTalk);
            const onAudioRecorded = options?.onAudioRecorded;
            const onInterimTranscript = options?.onInterimTranscript;
            abortedStartRef.current = false;

            if (typeof window !== 'undefined' && !window.isSecureContext) {
                const msg =
                    'Voice input requires HTTPS (or localhost). Use HTTPS or type below.';
                setError(msg);
                return;
            }

            if (!speechSupported) {
                setError('Voice input is not supported in this browser. Please type your request.');
                return;
            }

            setError(null);
            setTranscript('');

            if (holdToTalk && legacySpeechSupported && onInterimTranscript && language !== 'auto') {
                const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
                if (SpeechRec) {
                    try {
                        const rec = new SpeechRec();
                        rec.lang = language;
                        rec.interimResults = true;
                        rec.continuous = true;

                        let latestText = '';
                        rec.onresult = (event) => {
                            let combined = '';
                            for (let i = 0; i < event.results.length; i += 1) {
                                const chunk = event.results[i]?.[0]?.transcript ?? '';
                                if (chunk) {
                                    combined += (combined ? ' ' : '') + chunk.trim();
                                }
                            }
                            latestText = combined.trim();
                            setTranscript(latestText);
                            onInterimTranscript(latestText);
                        };

                        rec.onerror = () => {
                            setListening(false);
                        };

                        rec.onend = () => {
                            setListening(false);
                            setTranscript('');
                            recognitionRef.current = null;
                            if (latestText) {
                                onFinalTranscript(latestText);
                            }
                        };

                        recognitionRef.current = rec;
                        setListening(true);
                        rec.start();
                        return;
                    } catch {
                        // Fall through to MediaRecorder if SpeechRecognition fails to start
                    }
                }
            }

            if (!mediaSupported) {
                startLegacyRecognition(onFinalTranscript);
                return;
            }

            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    audio: {
                        echoCancellation: true,
                        noiseSuppression: true,
                        autoGainControl: true,
                    },
                });
                if (abortedStartRef.current) {
                    stream.getTracks().forEach((track) => track.stop());
                    setListening(false);
                    return;
                }
                mediaStreamRef.current = stream;

                const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                    ? 'audio/webm;codecs=opus'
                    : MediaRecorder.isTypeSupported('audio/webm')
                      ? 'audio/webm'
                      : MediaRecorder.isTypeSupported('audio/mp4')
                        ? 'audio/mp4'
                        : '';

                const recorder = preferredMime
                    ? new MediaRecorder(stream, { mimeType: preferredMime })
                    : new MediaRecorder(stream);

                mediaRecorderRef.current = recorder;
                const chunks: Blob[] = [];

                recorder.ondataavailable = (e) => {
                    if (e.data && e.data.size > 0) {
                        chunks.push(e.data);
                    }
                };

                recorder.onstop = async () => {
                    const mimeType = recorder.mimeType || 'audio/webm';
                    cleanupAudio();
                    setListening(false);

                    if (chunks.length === 0) {
                        return;
                    }
                    const blob = new Blob(chunks, { type: mimeType });
                    if (blob.size < 500) {
                        return;
                    }

                    setTranscript('Processing...');
                    try {
                        if (onAudioRecorded) {
                            await onAudioRecorded(blob, mimeType);
                            setTranscript('');
                            return;
                        }

                        const formData = new FormData();
                        const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
                        formData.append('audio', blob, `voice.${ext}`);
                        formData.append('language', language);
                        const res = await axios.post<{ text?: string }>('/api/v1/voice/transcribe', formData, {
                            headers: { 'Content-Type': 'multipart/form-data' },
                        });
                        const text = (res.data?.text ?? '').trim();
                        setTranscript('');
                        if (text) {
                            onFinalTranscript(text);
                        }
                    } catch {
                        setTranscript('');
                    }
                };

                recorder.start(150);
                setListening(true);

                // Auto-stop after ~1.6s of silence only in tap-to-talk mode (not hold-to-talk)
                if (!holdToTalk) {
                    try {
                        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
                        if (AudioCtx) {
                            const ctx = new AudioCtx();
                            if (ctx.state === 'suspended') {
                                ctx.resume().catch(() => {});
                            }
                            audioContextRef.current = ctx;
                            const source = ctx.createMediaStreamSource(stream);
                            const analyser = ctx.createAnalyser();
                            analyser.fftSize = 512;
                            source.connect(analyser);

                            const timeData = new Uint8Array(analyser.fftSize);
                            let spokeAtLeastOnce = false;
                            let lastSpeechAt = Date.now();

                            silenceTimerRef.current = window.setInterval(() => {
                                analyser.getByteTimeDomainData(timeData);
                                let sumSq = 0;
                                for (let i = 0; i < timeData.length; i += 1) {
                                    const normalized = (timeData[i] - 128) / 128;
                                    sumSq += normalized * normalized;
                                }
                                const rms = Math.sqrt(sumSq / timeData.length);
                                if (rms > 0.025) {
                                    spokeAtLeastOnce = true;
                                    lastSpeechAt = Date.now();
                                } else if (spokeAtLeastOnce && Date.now() - lastSpeechAt > 1800) {
                                    if (recorder.state !== 'inactive') {
                                        recorder.stop();
                                    }
                                }
                            }, 150);
                        }
                    } catch {
                        // Ignore AudioContext errors; user can tap mic to stop or wait maxTimer
                    }
                }

                maxTimerRef.current = window.setTimeout(() => {
                    if (recorder.state !== 'inactive') {
                        recorder.stop();
                    }
                }, holdToTalk ? 60000 : 15000);
            } catch {
                setListening(false);
                cleanupAudio();
                setError('Microphone permission denied or unavailable. Please allow mic access or type below.');
            }
        },
        [cleanupAudio, language, mediaSupported, speechSupported, startLegacyRecognition]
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
            cleanupAudio();
            recognitionRef.current?.stop();
            if (ttsSupported) {
                window.speechSynthesis.cancel();
            }
        };
    }, [cleanupAudio, ttsSupported]);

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
