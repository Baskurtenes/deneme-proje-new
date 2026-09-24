import { IsEnum, IsInt, IsNotEmpty } from 'class-validator';

import { ActionType } from '../enums/action-type.enum';

// UserActionsService.create() metodunun parametre şeklini tanımlıyor.
// Bu bir HTTP endpoint'inden gelmiyor (manuel POST kaldırıldı) — sadece
// news.controller.ts gibi yerlerin, servisi çağırırken kullandığı bir tip.
export class CreateUserActionDto {
  @IsEnum(ActionType)
  actionType!: ActionType;

  // Hangi habere ait olduğu.
  @IsNotEmpty()
  @IsInt()
  newsId!: number;
}
