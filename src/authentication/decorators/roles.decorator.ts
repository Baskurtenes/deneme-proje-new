import { SetMetadata } from '@nestjs/common';
import { UserRole } from '../../users/enums/user-role.enum';

// RolesGuard'ın arayacağı etiket ismi (public.decorator.ts'teki IS_PUBLIC_KEY
// ile aynı mantık, sadece burada anahtar 'roles').
export const ROLES_KEY = 'roles';

// Örnek kullanım: @Roles(UserRole.ADMIN) diye bir endpoint'in üzerine
// konunca, o endpoint'e "roles: [ADMIN]" diye bir not bırakılır.
// RolesGuard bu notu okuyup, giriş yapan kullanıcının rolü listede var mı diye bakar.
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
