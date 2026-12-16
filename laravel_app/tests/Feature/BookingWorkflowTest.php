<?php

namespace Tests\Feature;

use App\Models\Booking;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BookingWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_register_login_logout_and_token_flow(): void
    {
        $register = $this->postJson('/api/auth/register', [
            'name' => 'Test User',
            'email' => 'test@example.test',
            'password' => 'Password123',
            'password_confirmation' => 'Password123',
        ]);

        $register->assertCreated()->assertJsonStructure(['token', 'user']);

        $login = $this->postJson('/api/auth/login', [
            'email' => 'test@example.test',
            'password' => 'Password123',
        ]);

        $login->assertOk()->assertJsonStructure(['token', 'user']);

        $token = $login->json('token');
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'test@example.test');

        $this->withToken($token)
            ->postJson('/api/auth/logout')
            ->assertOk();
    }

    public function test_create_list_update_and_cancel_booking(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $create = $this->postJson('/api/bookings', [
            'guest_name' => 'Guest One',
            'guest_phone' => '966500000001',
            'service' => 'فنادق وعمائر',
            'room_type' => 'رباعية',
            'nights' => 3,
            'beds' => 2,
            'base_price' => 100,
            'booking_date_greg' => '2026-12-16',
            'booking_date_hijri' => '7 رجب 1448',
            'details' => ['source' => 'react'],
        ]);

        $create->assertCreated();
        $bookingId = $create->json('id');

        $this->getJson('/api/bookings')
            ->assertOk()
            ->assertJsonFragment(['id' => $bookingId]);

        $this->patchJson("/api/bookings/{$bookingId}", [
            'nights' => 4,
            'guest_name' => 'Guest Updated',
        ])->assertOk()->assertJsonPath('nights', 4);

        $this->deleteJson("/api/bookings/{$bookingId}", [
            'reason' => 'تغيير الخطة',
        ])->assertOk()->assertJsonPath('status', 'CANCELLED');
    }

    public function test_user_cannot_access_another_users_booking(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        $booking = Booking::create([
            'user_id' => $owner->id,
            'guest_name' => 'Private Guest',
            'guest_phone' => '966500000002',
            'service' => 'فنادق وعمائر',
            'room_type' => 'رباعية',
            'nights' => 2,
            'beds' => 1,
            'base_price' => 100,
            'bed_price' => 100,
            'final_price' => 200,
            'status' => 'BOOKED',
            'details' => [],
        ]);

        Sanctum::actingAs($other);

        $this->getJson("/api/bookings/{$booking->id}")
            ->assertForbidden();

        $this->patchJson("/api/bookings/{$booking->id}", [
            'nights' => 9,
        ])->assertForbidden();

        $this->deleteJson("/api/bookings/{$booking->id}")
            ->assertForbidden();
    }

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/bookings', ['Accept' => 'application/json'])
            ->assertUnauthorized();

        $this->postJson('/api/bookings', [
            'guest_name' => 'Guest',
        ])->assertUnauthorized();
    }

    public function test_admin_can_update_price_but_user_cannot(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $admin = User::factory()->create(['role' => 'super_admin']);
        $booking = Booking::create([
            'user_id' => $user->id,
            'guest_name' => 'Guest',
            'guest_phone' => '966500000003',
            'service' => 'فنادق وعمائر',
            'room_type' => 'رباعية',
            'nights' => 2,
            'beds' => 1,
            'base_price' => 100,
            'bed_price' => 100,
            'final_price' => 200,
            'status' => 'BOOKED',
        ]);

        Sanctum::actingAs($user);
        $this->postJson("/api/bookings/{$booking->id}/price", [
            'new_price' => 250,
        ])->assertForbidden();

        Sanctum::actingAs($admin);
        $this->postJson("/api/bookings/{$booking->id}/price", [
            'new_price' => 250,
            'reason' => 'تعديل إداري',
        ])->assertOk()->assertJsonPath('new_price', 250);
    }

    public function test_react_records_adapter_creates_real_booking(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $create = $this->postJson('/api/actions', [
            'action' => 'records.create',
            'args' => [
                'collection' => 'bookings',
                'value' => [
                    'firstName' => 'React Guest',
                    'phone' => '966500000004',
                    'service' => 'فنادق وعمائر',
                    'room' => 'غرفة رباعية',
                    'nights' => 3,
                    'beds' => 1,
                    'total' => 300,
                    'offerPrice' => 100,
                    'bookingStatus' => 'pending_review',
                ],
            ],
        ]);

        $create->assertCreated()->assertJsonPath('data.value.firstName', 'React Guest');

        $this->assertDatabaseHas('bookings', [
            'user_id' => $user->id,
            'guest_name' => 'React Guest',
            'nights' => 3,
            'final_price' => 300,
        ]);

        $list = $this->postJson('/api/actions', [
            'action' => 'records.list',
            'args' => ['collection' => 'bookings'],
        ]);

        $list->assertOk()->assertJsonFragment(['guest_name' => 'React Guest']);
    }

    public function test_admin_can_manage_programs_performers_logs_and_settings(): void
    {
        $admin = User::factory()->create(['role' => 'super_admin']);
        $user = User::factory()->create(['role' => 'user']);
        Sanctum::actingAs($admin);

        $program = $this->postJson('/api/programs', [
            'name' => 'زيارة المدينة',
            'description' => 'برنامج تجريبي',
            'status' => 'active',
        ]);
        $program->assertCreated()->assertJsonPath('name', 'زيارة المدينة');

        $performer = $this->postJson('/api/proxy-performers', [
            'name' => 'مؤدٍ تجريبي',
            'phone' => '966500000099',
            'nationality' => 'سعودي',
            'active' => true,
        ]);
        $performer->assertCreated()->assertJsonPath('name', 'مؤدٍ تجريبي');

        $log = $this->postJson('/api/permissions-log', [
            'action' => 'تم إنشاء برنامج',
            'department' => 'programs',
        ]);
        $log->assertCreated();

        $settings = $this->patchJson('/api/settings', [
            'settings' => [
                ['key' => 'site_name', 'value' => 'عمرة المقيم والزائر', 'type' => 'text'],
            ],
        ]);
        $settings->assertOk()->assertJsonFragment(['key' => 'site_name']);

        Sanctum::actingAs($user);
        $this->postJson('/api/programs', ['name' => 'غير مصرح'])
            ->assertForbidden();
        $this->postJson('/api/proxy-performers', ['name' => 'غير مصرح', 'phone' => '966500000098'])
            ->assertForbidden();
        $this->getJson('/api/permissions-log')->assertForbidden();
        $this->patchJson('/api/settings', [
            'settings' => [['key' => 'bad', 'value' => 'bad']],
        ])->assertForbidden();
    }

    public function test_proxy_request_isolated_between_users(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();

        Sanctum::actingAs($owner);
        $create = $this->postJson('/api/proxy-requests', [
            'service' => 'عمرة بالإنابة',
            'status' => 'awaiting_payment',
            'price' => 500,
            'details' => ['deceased' => 'اسم تجريبي'],
        ]);
        $create->assertCreated();
        $id = $create->json('id');

        Sanctum::actingAs($other);
        $this->getJson("/api/proxy-requests/{$id}")
            ->assertForbidden();
        $this->patchJson("/api/proxy-requests/{$id}", ['status' => 'accepted'])
            ->assertForbidden();
        $this->deleteJson("/api/proxy-requests/{$id}")
            ->assertForbidden();
    }
}
