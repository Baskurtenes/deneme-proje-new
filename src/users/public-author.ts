import { User } from './entities/users.entity';

// Bir kullanıcının başkalarına (misafirler dahil) gösterilebilecek alanları.
// Haber yazarı ve yorum sahibi bu şekle çevrilerek döner; e-posta ve rol gibi
// özel bilgiler hiçbir zaman herkese açık cevaplara girmez.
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
