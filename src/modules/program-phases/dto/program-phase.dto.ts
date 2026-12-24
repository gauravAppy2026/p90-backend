import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_PROGRAM_LENGTH } from '../../../common/utils/program-length';

export class CreateProgramPhaseDto {
  @IsString()
  @MaxLength(60)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subtitle?: string;

  @IsInt()
  @Min(1)
  @Max(MAX_PROGRAM_LENGTH)
  dayStart: number;

  @IsInt()
  @Min(1)
  @Max(MAX_PROGRAM_LENGTH)
  dayEnd: number;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  order?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProgramPhaseDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  subtitle?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PROGRAM_LENGTH)
  dayStart?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_PROGRAM_LENGTH)
  dayEnd?: number;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @IsOptional()
  @IsInt()
  order?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
