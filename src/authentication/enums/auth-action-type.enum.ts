// AuthActivity kayıtlarında hangi olayın olduğunu tutar.
// Login ve logout aynı türde olay olduğu için (kim, ne zaman), tek bir
// enum + tek bir tabloda (auth_activities) birleştirildi.
export enum AuthActionType {
  LOGIN = 'login',
  LOGOUT = 'logout',
}
