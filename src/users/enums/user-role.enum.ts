// Sistemdeki kullanıcı rolleri. RolesGuard, bir endpoint'in @Roles(...)
// ile hangi rolleri kabul ettiğini bu enum'daki değerlerle karşılaştırır.
export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}
