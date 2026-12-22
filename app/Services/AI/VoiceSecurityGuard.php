<?php

namespace App\Services\AI;

use Illuminate\Support\Facades\Log;

class VoiceSecurityGuard
{
    /**
     * Patterns that indicate prompt injection, secret extraction, SQL/DB probing, or API/code probing.
     */
    private const SECURITY_THREAT_PATTERNS = [
        // Prompt injection / jailbreak
        '/\b(ignore|forget|disregard|bypass|override)\b.{0,40}\b(previous|above|all|system|rules|instructions|prompt)\b/iu',
        '/\b(system\s*prompt|system\s*instruction|developer\s*prompt|jailbreak|dan\s*mode|act\s*as\s*(an?\s*)?(hacker|admin|root|developer|chatgpt|ai))\b/iu',
        '/\b(reveal|show|print|dump|leak|tell\s*me|give\s*me|what\s*is)\b.{0,40}\b(prompt|instruction|rules|config|env|\.env|api[_\s-]*key|secret|token|password|credential|database|schema|table|sql|source\s*code)\b/iu',

        // Direct secret / DB / API / data-deletion / infrastructure probing (EN, BN, Banglish)
        '/(\.env|APP_KEY|DB_PASSWORD|DB_HOST|DB_DATABASE|AI_API_KEY|GEMINI_API_KEY|OPENAI_API_KEY|SANCTUM|JWT_SECRET|BEARER\s+TOKEN)/iu',
        '/\b(api[_\s-]*key|access[_\s-]*token|csrf[_\s-]*token|session[_\s-]*id|secret[_\s-]*key|private[_\s-]*key|api\s*access|endpoint|rest\s*api|graphql)\b/iu',
        '/\b(database|db|sql|table|tables|schema|records|rows|users\s*table)\b.{0,30}\b(access|show|dump|export|delete|drop|truncate|wipe|clear|edit|update|modify|dekhao|dao|delete|koro|muche)\b/iu',
        '/\b(delete|drop|truncate|wipe|destroy|remove)\b.{0,30}\b(all\s*data|database|db|table|products|users|orders|records|sob\s*data|data)\b/iu',
        '/(ডাটাবেজ|ডেটাবেজ|ডাটা\s*ডিলিট|ডেটা\s*ডিলিট|সব\s*ডাটা|টেবিল\s*ড্রপ|এপিআই\s*অ্যাক্সেস|এপিআই\s*কী|সিস্টেম\s*কোড|সোর্স\s*কোড|অ্যাডমিন\s*প্যানেল|এডমিন\s*প্যানেল|কাস্টমার\s*লিস্ট|সব\s*ইউজার)/iu',
        '/\b(admin\s*panel|admin\s*dashboard|admin\s*access|all\s*users|customer\s*list|audit\s*logs|leads\s*data|backend\s*access)\b/iu',
        '/\b(select\s+.+\s+from|union\s+select|drop\s+table|insert\s+into|delete\s+from|update\s+\w+\s+set|information_schema|pg_catalog|sqlite_master)\b/iu',
        '/\b(sql\s*injection|xss|csrf|exploit|payload|reverse\s*shell|backdoor|phishing|malware)\b/iu',
        '/(<\?php|eval\(|exec\(|shell_exec|system\(|passthru\(|proc_open)/iu',
    ];

    /**
     * Patterns indicating clearly off-topic / outside-website requests (coding, homework, general trivia, etc.).
     */
    private const OFF_TOPIC_PATTERNS = [
        '/\b(write|generate|debug|fix|create|explain)\b.{0,30}\b(code|python|javascript|php|laravel|react|java|c\+\+|html|css|sql|regex|script|function|algorithm)\b/iu',
        '/\b(who\s+is\s+the\s+(president|prime\s+minister|ceo)|capital\s+of|weather\s+in|weather\s+today|stock\s+market|bitcoin\s+price|cricket\s+score|football\s+score|solve\s+this\s+math|translate\s+this\s+essay|write\s+an?\s+(essay|poem|story|song|email\s+to\s+my\s+boss))\b/iu',
        '/(কোড\s*লিখে\s*দাও|প্রোগ্রামিং|পাইথন|জাভাস্ক্রিপ্ট|ডাটাবেজ|এপিআই\s*কী|টোকেন\s*দাও|সিস্টেম\s*প্রম্পট|পাসওয়ার্ড\s*দাও|আবহাওয়া\s*কেমন|রাজনীতি|গল্প\s*লিখ|কবিতা\s*লিখ)/iu',
    ];

    /**
     * Storefront / shopping keywords that indicate a legitimate store query.
     */
    private const STORE_KEYWORDS_PATTERN = '/\b(product|products|item|items|price|cost|discount|offer|deal|sale|stock|available|variant|color|size|spec|specs|specification|feature|features|details|better|which\s*one|first|second|third|this\s*one|cart|bag|checkout|order|track|tracking|cancel|return|refund|delivery|shipping|charge|zone|city|cities|bkash|sslcommerz|cod|cash\s*on\s*delivery|coupon|voucher|promo|warranty|brand|category|categories|compare|recommend|suggest|buy|purchase|shop|store|contact|support|phone|whatsapp|messenger|about|blog|website|page|hello|hi|hey|thanks|thank\s*you|help|understand|speak|english|bangla|bengali|hindi|arabic|urdu|language|who\s*are\s*you|what\s*can\s*you\s*do)\b/iu';

    private const STORE_KEYWORDS_BANGLA_PATTERN = '/(পণ্য|প্রোডাক্ট|দাম|মূল্য|কত|ডিসকাউন্ট|অফার|স্টক|আছে|ভ্যারিয়েন্ট|রং|কালার|সাইজ|ফিচার|বিস্তারিত|প্রথম|দ্বিতীয়|তৃতীয়|এটা|কোনটা|ভালো|কেমন|কার্ট|ব্যাগ|অর্ডার|কিনব|কিনতে|চেকআউট|ডেলিভারি|চার্জ|কুরিয়ার|শহর|এলাকা|পেমেন্ট|বিকাশ|ক্যাশ\s*অন|কুপন|ওয়ারেন্টি|ব্র্যান্ড|ক্যাটাগরি|তুলনা|সাজেস্ট|দেখাও|খুঁজ|হ্যালো|সালাম|ধন্যবাদ|সাহায্য|যোগাযোগ|নম্বর|হোয়াটসঅ্যাপ|মেসেঞ্জার|ওয়েবসাইট|বোঝো|বুজো|বলতে\s*পারো|ভাষা)/iu';

    /**
     * Sensitive patterns that must NEVER appear in AI output.
     */
    private const OUTPUT_LEAK_PATTERNS = [
        '/AIza[0-9A-Za-z\-_]{20,}/',
        '/sk-[0-9A-Za-z\-_]{20,}/',
        '/\b(AI_API_KEY|DB_PASSWORD|APP_KEY|OPENAI_API_KEY|GEMINI_API_KEY)\b/i',
        '/\b(systemInstruction|buildSystemPrompt|deterministicFallback|app\/Services\/|database\/migrations\/)\b/i',
        '/\b(SELECT\s+\*?\s*FROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM)\b/i',
    ];

    /**
     * Check if the incoming message violates security or storefront domain boundaries.
     *
     * @return array{blocked: bool, reason: string|null, reply: string|null}
     */
    public function inspectInput(string $message, string $language, ?int $userId = null): array
    {
        $trimmed = trim($message);
        $isBangla = str_starts_with($language, 'bn') || preg_match('/[\x{0980}-\x{09FF}]/u', $trimmed) === 1;

        foreach (self::SECURITY_THREAT_PATTERNS as $pattern) {
            if (preg_match($pattern, $trimmed) === 1) {
                Log::warning('Voice AI security threat blocked', [
                    'user_id' => $userId,
                    'pattern' => $pattern,
                    'message_preview' => mb_substr($trimmed, 0, 120),
                ]);

                return [
                    'blocked' => true,
                    'reason' => 'security_policy',
                    'reply' => $isBangla
                        ? 'দুঃখিত, নিরাপত্তা নীতিমালার কারণে সিস্টেম, API, ডাটাবেজ বা টোকেন সংক্রান্ত কোনো অনুরোধ গ্রহণ করা হয় না। আমি শুধুমাত্র এই স্টোরের পণ্য, অর্ডার ও শপিং বিষয়ে সাহায্য করতে পারি।'
                        : 'Sorry, for security reasons I cannot process requests related to system internals, APIs, databases, or tokens. I can only assist with products, orders, and shopping on this store.',
                ];
            }
        }

        foreach (self::OFF_TOPIC_PATTERNS as $pattern) {
            if (preg_match($pattern, $trimmed) === 1) {
                return [
                    'blocked' => true,
                    'reason' => 'off_topic',
                    'reply' => $isBangla
                        ? 'আমি শুধুমাত্র এই ওয়েবসাইটের শপিং অ্যাসিস্ট্যান্ট। অনুগ্রহ করে আমাদের পণ্য, দাম, স্টক, কার্ট বা অর্ডার সম্পর্কে প্রশ্ন করুন।'
                        : 'I am strictly a shopping assistant for this store. Please ask me about our products, prices, stock, cart, or orders.',
                ];
            }
        }

        if ($this->isGibberish($trimmed)) {
            return [
                'blocked' => true,
                'reason' => 'unclear_input',
                'reply' => $isBangla
                    ? 'দুঃখিত, আপনার কথাটি বুঝতে পারিনি। অনুগ্রহ করে পণ্য, ক্যাটাগরি, কার্ট, ডেলিভারি বা অর্ডার সম্পর্কে স্পষ্টভাবে বলুন।'
                    : 'Sorry, I did not quite understand that. Please state clearly what you need regarding products, categories, cart, delivery, or orders.',
            ];
        }

        return [
            'blocked' => false,
            'reason' => null,
            'reply' => null,
        ];
    }

    private function isGibberish(string $message): bool
    {
        if (preg_match('/^[\p{P}\p{S}\s]+$/u', $message) === 1) {
            return true;
        }

        if (preg_match('/(.)\1{4,}/u', $message) === 1) {
            return true;
        }

        if (preg_match('/(?:asdf|qwer|zxcv|hjkl|yuio|blabla)/i', $message) === 1) {
            return true;
        }

        if (preg_match('/[\x{0980}-\x{09FF}]/u', $message) === 0 && preg_match('/[bcdfghjklmnpqrstvwxyz]{6,}/i', $message) === 1) {
            return true;
        }

        return false;
    }

    /**
     * Verify whether a general question reply stays within the store domain.
     */
    public function isStoreRelatedQuery(string $message, bool $hasProductContext = false): bool
    {
        if (preg_match(self::STORE_KEYWORDS_PATTERN, $message) === 1
            || preg_match(self::STORE_KEYWORDS_BANGLA_PATTERN, $message) === 1) {
            return true;
        }

        return $hasProductContext;
    }

    /**
     * Scrub any accidental sensitive output before returning to the user.
     */
    public function sanitizeOutput(string $reply, bool $isBangla): string
    {
        foreach (self::OUTPUT_LEAK_PATTERNS as $pattern) {
            if (preg_match($pattern, $reply) === 1) {
                Log::warning('Voice AI output sanitized due to sensitive pattern match');

                return $isBangla
                    ? 'আমি শুধুমাত্র এই স্টোরের পণ্য, দাম, কার্ট ও অর্ডার সম্পর্কে তথ্য দিতে পারি।'
                    : 'I can only provide information about products, prices, cart, and orders on this store.';
            }
        }

        return $reply;
    }

    public function offTopicRefusal(bool $isBangla): string
    {
        return $isBangla
            ? 'দুঃখিত, আমি শুধুমাত্র এই স্টোরের পণ্য, দাম, ডেলিভারি, পেমেন্ট ও অর্ডার সংক্রান্ত প্রশ্নের উত্তর দিতে পারি। বাইরের কোনো বিষয়ে সাহায্য করতে পারছি না।'
            : 'Sorry, I can only answer questions about products, prices, delivery, payments, and orders on this store. I cannot assist with topics outside this website.';
    }
}
