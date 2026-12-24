import {
  IsBoolean,
  IsInt,
  Max,
  Min,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MAX_PROGRAM_LENGTH } from '../../../common/utils/program-length';

export class ModuleConfigDto {
  @IsString()
  @MaxLength(120)
  title: string;

  @IsString()
  @MaxLength(500)
  description: string;

  @IsString()
  @MaxLength(40)
  badge: string;

  @IsOptional()
  @IsUrl()
  moreInfoUrl?: string;

  @IsBoolean()
  isActive: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  welcomeText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4000)
  bodyText?: string;

  @IsOptional()
  @IsUrl()
  calendlyUrl?: string;
}

export class UpdateSplashConfigDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  appName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tagline?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  missionStatement?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PROGRAM_LENGTH)
  programLength?: number;

  @IsOptional()
  @IsUrl()
  heroImageUrl?: string;

  @IsOptional()
  @IsUrl()
  themeBackgroundUrl?: string;

  // Per-screen photo overrides — pass any subset of keys; admin's
  // partial-update pattern picks them up like the modules object.
  @IsOptional()
  @IsObject()
  screenBackgrounds?: {
    dashboard?: string;
    todayLesson?: string;
    checklist?: string;
    tracker?: string;
    summary?: string;
    resources?: string;
    rewards?: string;
    quickStart?: string;
    allInLanding?: string;
    programOverview?: string;
    nutrition?: string;
  };

  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => Object)
  modules?: {
    quickStart?: ModuleConfigDto;
    thirtyDay?: ModuleConfigDto;
    allIn?: ModuleConfigDto;
  };
}
