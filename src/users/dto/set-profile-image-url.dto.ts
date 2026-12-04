import { IsUrl } from 'class-validator';

export class SetProfileImageUrlDto {
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url!: string;
}
