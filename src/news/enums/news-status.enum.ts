// Bir haberin yayın akışındaki durumu:
// PENDING   → yazar gönderdi, editör (admin) onayı bekliyor; herkese görünmez.
// PUBLISHED → yayında; herkes görebilir.
// REJECTED  → editör reddetti; yazar düzenleyip tekrar gönderebilir.
export enum NewsStatus {
  PENDING = 'pending',
  PUBLISHED = 'published',
  REJECTED = 'rejected',
}
