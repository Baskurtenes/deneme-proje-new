import { IsInt, IsNotEmpty } from 'class-validator';

export class PurchasePlanDto {
  @IsNotEmpty()
  @IsInt()
  planId!: number;
}
