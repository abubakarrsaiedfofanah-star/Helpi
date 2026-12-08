import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';
export enum PublicIdentityMode { REAL_NAME='REAL_NAME', ANONYMOUS='ANONYMOUS', ALIAS='ALIAS' }
export enum CaseCategory { DISABILITY='DISABILITY',ELDERLY='ELDERLY',OTHER='OTHER',WIDOW='WIDOW',ORPHAN='ORPHAN',WAR_SURVIVOR='WAR_SURVIVOR',DISPLACED_PERSON='DISPLACED_PERSON',SINGLE_PARENT='SINGLE_PARENT',UNEMPLOYED='UNEMPLOYED',LOW_INCOME_FAMILY='LOW_INCOME_FAMILY',CAREGIVER='CAREGIVER',CHRONIC_ILLNESS='CHRONIC_ILLNESS',HOMELESS='HOMELESS',TRAFFICKING_SURVIVOR='TRAFFICKING_SURVIVOR' }
export class CreateCaseDto {
  @IsEnum(CaseCategory) category!: CaseCategory;
  @IsInt() @Min(1) goalMinor!: number;
  @IsString() @MaxLength(3) currency!: string;
  @IsString() @MaxLength(2) countryCode!: string;
  // Accepted only so older queued requests can sync; the service ignores them.
  @IsOptional() @IsString() @MaxLength(100) title?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsString() @MaxLength(80) city?: string;
  @IsOptional() @IsEnum(PublicIdentityMode) publicIdentityMode?: PublicIdentityMode;
  @IsOptional() @IsString() @MaxLength(40) publicDisplayName?: string;
}
