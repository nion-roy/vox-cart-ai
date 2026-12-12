<?php

namespace Database\Seeders;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function (): void {
            $roles = [
                ['name' => 'Super Admin', 'slug' => 'super-admin', 'description' => 'Full platform access'],
                ['name' => 'Admin', 'slug' => 'admin', 'description' => 'Store administration'],
                ['name' => 'Manager', 'slug' => 'manager', 'description' => 'Catalog and order operations'],
                ['name' => 'Customer', 'slug' => 'customer', 'description' => 'Storefront customer'],
            ];

            foreach ($roles as $roleData) {
                Role::query()->updateOrCreate(['slug' => $roleData['slug']], $roleData);
            }

            $permissions = [
                ['name' => 'Manage Products', 'slug' => 'products.manage', 'group' => 'catalog'],
                ['name' => 'Manage Categories', 'slug' => 'categories.manage', 'group' => 'catalog'],
                ['name' => 'Manage Brands', 'slug' => 'brands.manage', 'group' => 'catalog'],
                ['name' => 'Manage Inventory', 'slug' => 'inventory.manage', 'group' => 'inventory'],
                ['name' => 'Manage Orders', 'slug' => 'orders.manage', 'group' => 'orders'],
                ['name' => 'Manage Payments', 'slug' => 'payments.manage', 'group' => 'payments'],
                ['name' => 'Manage Coupons', 'slug' => 'coupons.manage', 'group' => 'marketing'],
                ['name' => 'Manage Customers', 'slug' => 'customers.manage', 'group' => 'customers'],
                ['name' => 'Manage AI Assistant', 'slug' => 'ai.manage', 'group' => 'ai'],
                ['name' => 'Manage Settings', 'slug' => 'settings.manage', 'group' => 'system'],
            ];

            $permissionIds = [];
            foreach ($permissions as $perm) {
                $record = Permission::query()->updateOrCreate(['slug' => $perm['slug']], $perm);
                $permissionIds[] = $record->id;
            }

            $adminRole = Role::query()->where('slug', 'admin')->first();
            $adminRole?->permissions()->sync($permissionIds);

            $superAdminRole = Role::query()->where('slug', 'super-admin')->first();
            $superAdmin = User::query()->firstOrCreate(
                ['email' => 'admin@voxcart.ai'],
                [
                    'name' => 'VoxCart Admin',
                    'phone' => '+8801700000000',
                    'preferred_language' => 'en',
                    'status' => 'active',
                    'password' => Hash::make('Admin@123456'),
                    'email_verified_at' => now(),
                ]
            );
            if ($superAdminRole) {
                $superAdmin->roles()->syncWithoutDetaching([$superAdminRole->id]);
            }
        });
    }
}
