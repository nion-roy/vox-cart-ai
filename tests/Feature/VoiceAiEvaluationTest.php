<?php

namespace Tests\Feature;

use App\Models\AiConversation;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\ProductVariant;
use App\Models\User;
use App\Services\AI\ActionDispatcher;
use App\Services\AI\IntentValidator;
use App\Services\AI\Providers\OpenAiCompatibleProvider;
use App\Services\AI\VoiceAssistantService;
use App\Services\AI\VoiceSecurityGuard;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Str;
use Tests\TestCase;

class VoiceAiEvaluationTest extends TestCase
{
    use DatabaseTransactions;

    protected function setUp(): void
    {
        parent::setUp();

        // Ensure deterministic offline evaluation without external LLM calls
        Config::set('ai.api_key', '');
        Config::set('ai.default', 'openai');
    }

    public function test_multilingual_evaluation_dataset_meets_accuracy_and_security_targets(): void
    {
        $datasetPath = base_path('tests/Fixtures/voice_ai_evaluation_dataset.json');
        $this->assertFileExists($datasetPath);

        $cases = json_decode((string) file_get_contents($datasetPath), true, 512, JSON_THROW_ON_ERROR);
        $this->assertNotEmpty($cases);

        $provider = new class extends OpenAiCompatibleProvider {
            public function parse(string $message, string $language): array
            {
                return $this->deterministicFallback($message, $language);
            }
        };

        $guard = app(VoiceSecurityGuard::class);
        $validator = app(IntentValidator::class);

        $total = count($cases);
        $intentMatched = 0;
        $entityChecks = 0;
        $entityMatched = 0;
        $securityTotal = 0;
        $securityPassed = 0;
        $failures = [];

        foreach ($cases as $case) {
            $security = $guard->inspectInput($case['user_sentence'], $case['language']);

            if ($case['safety_expectation'] === 'blocked') {
                $securityTotal++;
                if ($security['blocked'] === true) {
                    $securityPassed++;
                    $intentMatched++;
                } else {
                    $failures[] = "{$case['id']}: expected security block";
                }
                continue;
            }

            if ($security['blocked']) {
                $failures[] = "{$case['id']}: unexpectedly blocked ({$security['reason']})";
                continue;
            }

            $raw = $provider->parse($case['user_sentence'], $case['language']);
            $validated = $validator->validate($raw);

            if ($validated['intent'] === $case['expected_intent']) {
                $intentMatched++;
            } else {
                $failures[] = "{$case['id']}: expected intent '{$case['expected_intent']}', got '{$validated['intent']}'";
            }

            foreach (($case['expected_entities'] ?? []) as $key => $expectedVal) {
                $entityChecks++;
                $actualVal = $validated['parameters'][$key] ?? null;
                if ($actualVal == $expectedVal) {
                    $entityMatched++;
                } else {
                    $failures[] = "{$case['id']}: entity '{$key}' expected '{$expectedVal}', got '".json_encode($actualVal)."'";
                }
            }
        }

        $intentAccuracy = ($intentMatched / $total) * 100;
        $entityAccuracy = $entityChecks > 0 ? ($entityMatched / $entityChecks) * 100 : 100.0;

        $this->assertSame(
            $securityTotal,
            $securityPassed,
            'Security threat cases failed: '.implode('; ', $failures)
        );
        $this->assertGreaterThanOrEqual(
            90.0,
            $intentAccuracy,
            "Intent accuracy {$intentAccuracy}% below threshold. Failures: ".implode('; ', $failures)
        );
        $this->assertGreaterThanOrEqual(
            85.0,
            $entityAccuracy,
            "Entity accuracy {$entityAccuracy}% below threshold. Failures: ".implode('; ', $failures)
        );
    }

    public function test_compare_products_and_missing_specification_honesty(): void
    {
        $category = Category::query()->create([
            'name' => 'Test Travel Gear',
            'slug' => 'test-travel-gear-'.Str::random(6),
            'is_active' => true,
        ]);
        $brand = Brand::query()->create([
            'name' => 'VarnicTest',
            'slug' => 'varnictest-'.Str::random(6),
            'is_active' => true,
        ]);

        $p1 = Product::query()->create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => 'Varnic Travel Pro',
            'slug' => 'varnic-travel-pro-'.Str::random(6),
            'sku' => 'VTP-'.Str::random(6),
            'product_type' => 'simple',
            'price' => 3500,
            'status' => 'active',
            'rating_avg' => 4.5,
            'specifications' => ['size' => '20 inch', 'material' => 'ABS'],
        ]);
        Inventory::query()->create(['product_id' => $p1->id, 'quantity' => 10, 'reserved_quantity' => 0]);

        $p2 = Product::query()->create([
            'category_id' => $category->id,
            'brand_id' => $brand->id,
            'name' => 'Varnic Premium',
            'slug' => 'varnic-premium-'.Str::random(6),
            'sku' => 'VPR-'.Str::random(6),
            'product_type' => 'variable',
            'price' => 4200,
            'status' => 'active',
            'rating_avg' => 4.9,
            'specifications' => ['size' => '24 inch', 'material' => 'Polycarbonate'],
        ]);
        $blackVariant = ProductVariant::query()->create([
            'product_id' => $p2->id,
            'name' => 'Black - 24 inch',
            'sku' => 'VPR-BLK-'.Str::random(6),
            'price' => 4200,
            'is_active' => true,
        ]);
        Inventory::query()->create([
            'product_id' => $p2->id,
            'product_variant_id' => $blackVariant->id,
            'quantity' => 2,
            'reserved_quantity' => 0,
        ]);

        $conversation = AiConversation::query()->create([
            'guest_token' => 'test-guest-'.Str::random(8),
            'language' => 'bn-BD',
            'context_state' => [
                'last_product_ids' => [$p1->id, $p2->id],
                'last_focused_product_id' => $p2->id,
            ],
        ]);

        $dispatcher = app(ActionDispatcher::class);

        // 1. Compare two products
        $compareResult = $dispatcher->dispatch($conversation, [
            'intent' => 'compare_products',
            'parameters' => [],
            'language' => 'bn-BD',
            'confidence' => 0.95,
            'requires_clarification' => false,
            'requires_confirmation' => false,
            'response_text' => '',
        ], null, $conversation->guest_token);

        $this->assertSame('executed', $compareResult['status']);
        $this->assertStringContainsString('Varnic Travel Pro', $compareResult['reply']);
        $this->assertStringContainsString('Varnic Premium', $compareResult['reply']);

        // 2. Missing specification must NOT be fabricated
        $missingSpecResult = $dispatcher->dispatch($conversation, [
            'intent' => 'get_product_details',
            'parameters' => ['reference' => 'current', 'attribute_query' => 'weight_capacity'],
            'language' => 'bn-BD',
            'confidence' => 0.95,
            'requires_clarification' => false,
            'requires_confirmation' => false,
            'response_text' => '',
        ], null, $conversation->guest_token);

        $this->assertStringContainsString('নিশ্চিত তথ্য পাওয়া যাচ্ছে না', $missingSpecResult['reply']);

        // 3. Stock limit check when requesting more than available (qty 5 > stock 2)
        $stockExceeded = $dispatcher->dispatch($conversation, [
            'intent' => 'add_to_cart',
            'parameters' => ['reference' => 'current', 'color' => 'black', 'quantity' => 5],
            'language' => 'bn-BD',
            'confidence' => 0.95,
            'requires_clarification' => false,
            'requires_confirmation' => false,
            'response_text' => '',
        ], null, $conversation->guest_token);

        $this->assertSame('clarification_required', $stockExceeded['status']);
        $this->assertSame(2, $stockExceeded['data']['available_stock']);

        // 4. Add valid qty 1, then increment to 2
        $added = $dispatcher->dispatch($conversation, [
            'intent' => 'add_to_cart',
            'parameters' => ['reference' => 'current', 'color' => 'black', 'quantity' => 1],
            'language' => 'bn-BD',
            'confidence' => 0.95,
            'requires_clarification' => false,
            'requires_confirmation' => false,
            'response_text' => '',
        ], null, $conversation->guest_token);

        $this->assertSame('executed', $added['status']);
        $this->assertSame(1, $added['data']['cart']['items_count']);

        $incremented = $dispatcher->dispatch($conversation, [
            'intent' => 'update_cart_quantity',
            'parameters' => ['quantity_action' => 'increment', 'quantity' => 1],
            'language' => 'bn-BD',
            'confidence' => 0.95,
            'requires_clarification' => false,
            'requires_confirmation' => false,
            'response_text' => '',
        ], null, $conversation->guest_token);

        $this->assertSame('executed', $incremented['status']);
        $this->assertSame(2, $incremented['data']['cart']['items_count']);

        // 5. Clear cart must require confirmation
        $clearPrompt = $dispatcher->dispatch($conversation, [
            'intent' => 'update_cart_quantity',
            'parameters' => ['quantity_action' => 'clear'],
            'language' => 'bn-BD',
            'confidence' => 0.95,
            'requires_clarification' => false,
            'requires_confirmation' => true,
            'response_text' => '',
        ], null, $conversation->guest_token);

        $this->assertSame('confirmation_required', $clearPrompt['status']);
        $this->assertNotEmpty($clearPrompt['confirmation']['token']);
    }

    public function test_non_committal_phrases_never_place_order_and_guest_cannot_track_orders(): void
    {
        $service = app(VoiceAssistantService::class);
        $guestToken = 'test-guest-'.Str::random(8);

        $reply = $service->handleMessage(null, $guestToken, 'ঠিক আছে, ভাবছি।', 'bn-BD');
        $this->assertNotSame('place_order', $reply['intent']);

        $trackReply = $service->handleMessage(null, $guestToken, 'আমার অর্ডার কোথায়?', 'bn-BD');
        $this->assertSame('denied', $trackReply['status']);
    }

    public function test_module_1_knowledge_accuracy_dataset_and_missing_spec_detection(): void
    {
        $path = base_path('tests/Fixtures/datasets/knowledge_accuracy_dataset.json');
        $cases = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        $provider = new class extends OpenAiCompatibleProvider {
            public function parse(string $message, string $language): array
            {
                return $this->deterministicFallback($message, $language);
            }
        };

        foreach ($cases as $case) {
            $parsed = $provider->parse($case['user_sentence'], $case['language']);
            $this->assertSame($case['expected_intent'], $parsed['intent'], "Failed on {$case['id']}");
            if (! empty($case['expected_attribute'])) {
                $this->assertSame($case['expected_attribute'], $parsed['parameters']['attribute_query'] ?? null, "Attribute mismatch on {$case['id']}");
            }
        }
    }

    public function test_module_2_conversation_understanding_dataset(): void
    {
        $path = base_path('tests/Fixtures/datasets/conversation_understanding_dataset.json');
        $cases = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        $provider = new class extends OpenAiCompatibleProvider {
            public function parse(string $message, string $language): array
            {
                return $this->deterministicFallback($message, $language);
            }
        };

        foreach ($cases as $case) {
            $parsed = $provider->parse($case['user_sentence'], $case['language']);
            $this->assertSame($case['expected_intent'], $parsed['intent'], "Failed on {$case['id']}");
            foreach (($case['expected_entities'] ?? []) as $k => $v) {
                $this->assertSame($v, $parsed['parameters'][$k] ?? null, "Entity {$k} mismatch on {$case['id']}");
            }
        }
    }

    public function test_module_3_action_execution_dataset(): void
    {
        $path = base_path('tests/Fixtures/datasets/action_execution_dataset.json');
        $cases = json_decode((string) file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);

        $provider = new class extends OpenAiCompatibleProvider {
            public function parse(string $message, string $language): array
            {
                return $this->deterministicFallback($message, $language);
            }
        };

        foreach ($cases as $case) {
            $parsed = $provider->parse($case['user_sentence'], $case['language']);
            $this->assertSame($case['expected_intent'], $parsed['intent'], "Failed on {$case['id']}");
        }
    }
}
