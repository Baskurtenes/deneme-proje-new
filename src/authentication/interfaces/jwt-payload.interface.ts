import { UserRole } from '../../users/enums/user-role.enum';

// JWT'nin payload kısmında (herkesin okuyabildiği, şifreli olmayan kısım)
// hangi bilgilerin bulunduğunu tanımlıyor. authentication.service.ts login
// sırasında bu şekle uygun bir obje üretip imzalıyor (signAsync).
export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}
