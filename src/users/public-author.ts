import { User } from './entities/users.entity';

export interface PublicAuthor {
  id: number;
  firstName: string;
  lastName: string;
  profileImageUrl: string | null;
}

export function toPublicAuthor(user: User): PublicAuthor {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    profileImageUrl: user.profileImageUrl ?? null,
  };
}
