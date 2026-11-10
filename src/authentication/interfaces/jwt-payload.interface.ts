import { UserRole } from '../../users/enums/user-role.enum';

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}
