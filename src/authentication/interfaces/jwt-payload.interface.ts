import type { Request } from 'express';

import { UserRole } from '../../users/enums/user-role.enum';

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export type RequestWithUser = Request & { user?: JwtPayload };
