import { ArrayMaxSize, IsArray, IsOptional, IsString, MaxLength } from 'class-validator';

export class GenerateGuideDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @ArrayMaxSize(40)
  interests?: string[];

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  interestsDetail?: string;
}
