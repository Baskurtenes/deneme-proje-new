import { IsInt, IsNotEmpty } from 'class-validator';

// Kullanıcının satın almak istediği plan.
export class PurchasePlanDto {
  @IsNotEmpty()
  @IsInt()
  planId!: number;
}
