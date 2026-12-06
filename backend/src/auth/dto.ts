import { IsEmail, IsOptional, IsString, IsBoolean, IsEnum, IsIn, MaxLength, MinLength, Matches } from 'class-validator';
import { CaseCategory } from '../cases/dto';
export class RegisterDto { @IsEmail() email!:string; @IsString() @MinLength(12) @MaxLength(128) password!:string; @IsString() @MinLength(2) @MaxLength(80) name!:string; @IsString() @MinLength(2) @MaxLength(2) countryCode!:string; @IsOptional() @IsEnum(CaseCategory) supportGroup?:CaseCategory; @IsOptional() @IsBoolean() anonymousPublic?:boolean; @IsOptional() @IsString() @MaxLength(40) publicAlias?:string; @IsOptional() @IsString() @MaxLength(65536) @Matches(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/) profilePhotoBase64?:string; @IsOptional() @IsIn(['image/jpeg','image/png','image/webp']) profilePhotoMimeType?:string; }
export class BootstrapAdminDto { @IsEmail() email!:string; @IsString() @MinLength(12) @MaxLength(128) password!:string; @IsString() @MinLength(2) @MaxLength(80) name!:string; @IsString() @Matches(/^\d{6}$/) authenticatorCode!:string; }
export class LoginDto { @IsEmail() email!:string; @IsString() @MinLength(1) @MaxLength(128) password!:string; @IsOptional() @IsString() @MaxLength(8) mfaCode?:string; }
export class RefreshDto { @IsString() @MinLength(20) refreshToken!:string; }
export class VerifyEmailDto { @IsString() @MinLength(20) token!:string; }
export class ResetRequestDto { @IsEmail() email!:string; }
export class ResetPasswordDto { @IsString() @MinLength(20) token!:string; @IsString() @MinLength(12) @MaxLength(128) newPassword!:string; }
export class MfaCodeDto { @IsString() @MinLength(6) @MaxLength(8) code!:string; }
