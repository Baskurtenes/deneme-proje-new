import { IsUrl } from 'class-validator';

export class SetCoverImageUrlDto {
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true })
  url!: string;
}
