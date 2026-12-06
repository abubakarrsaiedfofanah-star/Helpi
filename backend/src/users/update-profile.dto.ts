import { IsBoolean, IsIn, IsOptional, IsString, MaxLength, Matches, MinLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(80) name?: string;
  @IsOptional() @IsString() @Matches(/^[A-Za-z]{2}$/) countryCode?: string;
  @IsOptional() @IsBoolean() anonymousPublic?: boolean;
  @IsOptional() @IsString() @MaxLength(40) publicAlias?: string;
  @IsOptional() @IsBoolean() removeProfilePhoto?: boolean;
  @IsOptional() @IsString() @MaxLength(65536)
  @Matches(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/)
  profilePhotoBase64?: string;
  @IsOptional() @IsString() @IsIn(['image/jpeg', 'image/png', 'image/webp'])
  profilePhotoMimeType?: string;
}
