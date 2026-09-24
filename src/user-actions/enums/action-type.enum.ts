// Haberlerle ilgili kullanıcı aktivitelerinin türü. Login/logout burada
// DEĞİL — onlar authentication modülündeki AuthActivity/AuthActionType'ta
// ayrı tutuluyor, çünkü bu ikisi farklı konular.
export enum ActionType {
  WRITE = 'write',
  APPLAUSE = 'applause',
  READ = 'read',
}
