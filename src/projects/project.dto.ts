import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';
import { IsDefined, IsIn, IsString, Length, MaxLength, ValidateIf } from 'class-validator';
import { ProjectStatus, PROJECT_STATUSES } from './projects.repository';

const trimName = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateProjectDto {
  @ApiProperty({ minLength: 3, maxLength: 100, description: 'Пробіли з країв обрізаються перед перевіркою.' })
  @Transform(trimName)
  @IsDefined()
  @IsString()
  @Length(3, 100)
  name!: string;

  @ApiPropertyOptional({ maxLength: 500, default: '' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ enum: [...PROJECT_STATUSES] })
  @IsDefined()
  @IsIn(PROJECT_STATUSES)
  status!: ProjectStatus;
}

export class UpdateProjectDto {
  @ApiPropertyOptional({ minLength: 3, maxLength: 100, description: 'Пробіли з країв обрізаються перед перевіркою.' })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimName)
  @IsString()
  @Length(3, 100)
  name?: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ enum: [...PROJECT_STATUSES] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PROJECT_STATUSES)
  status?: ProjectStatus;
}

export class ProjectResponseDto {
  @ApiProperty({ type: 'integer', minimum: 1 })
  @Expose()
  id!: number;

  @ApiProperty({ minLength: 3, maxLength: 100 })
  @Expose()
  name!: string;

  @ApiProperty({ maxLength: 500 })
  @Expose()
  description!: string;

  @ApiProperty({ enum: [...PROJECT_STATUSES] })
  @Expose()
  status!: ProjectStatus;

  @ApiProperty({ type: 'string', format: 'date-time' })
  @Expose()
  createdAt!: string;
}
