import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';
import { IsDefined, IsIn, IsInt, IsString, Length, Max, MaxLength, Min, ValidateIf } from 'class-validator';
import { ProjectListQuery, ProjectPage, ProjectStatus, PROJECT_SORT_FIELDS, PROJECT_SORT_ORDERS, PROJECT_STATUSES } from './projects.repository';

const trimName = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

const decimalInteger = ({ value }: { value: unknown }) =>
  typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value;

const MAX_PAGE = 2_147_483_647;

export class CreateProjectDto {
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 2_147_483_647, description: 'ID наявного користувача, який стане власником проєкту.' })
  @IsDefined()
  @IsInt()
  @Min(1)
  @Max(2_147_483_647)
  ownerId!: number;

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

export class ListProjectsQueryDto implements ProjectListQuery {
  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: MAX_PAGE, default: 1 })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(decimalInteger)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE)
  page?: number;

  @ApiPropertyOptional({ type: 'integer', minimum: 1, maximum: 100, default: 10 })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(decimalInteger)
  @IsInt()
  @Min(1)
  @Max(100)
  size?: number;

  @ApiPropertyOptional({ enum: [...PROJECT_STATUSES] })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PROJECT_STATUSES)
  status?: ProjectStatus;

  @ApiPropertyOptional({ minLength: 1, maxLength: 100, description: 'Фрагмент назви без урахування регістру.' })
  @ValidateIf((_object, value) => value !== undefined)
  @Transform(trimName)
  @IsString()
  @Length(1, 100)
  q?: string;

  @ApiPropertyOptional({ enum: [...PROJECT_SORT_FIELDS], default: 'id' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PROJECT_SORT_FIELDS)
  sort?: ProjectListQuery['sort'];

  @ApiPropertyOptional({ enum: [...PROJECT_SORT_ORDERS], default: 'asc' })
  @ValidateIf((_object, value) => value !== undefined)
  @IsIn(PROJECT_SORT_ORDERS)
  order?: ProjectListQuery['order'];
}

class ProjectPageMetaDto {
  @Expose()
  @ApiProperty({ type: 'integer', minimum: 1 })
  page!: number;

  @Expose()
  @ApiProperty({ type: 'integer', minimum: 1, maximum: 100 })
  size!: number;

  @Expose()
  @ApiProperty({ type: 'integer', minimum: 0 })
  total!: number;

  @Expose()
  @ApiProperty({ type: 'integer', minimum: 0 })
  totalPages!: number;
}

export class ProjectPageDto implements ProjectPage {
  @Expose()
  @Type(() => ProjectResponseDto)
  @ApiProperty({ type: [ProjectResponseDto] })
  data!: ProjectResponseDto[];

  @Expose()
  @Type(() => ProjectPageMetaDto)
  @ApiProperty({ type: ProjectPageMetaDto })
  meta!: ProjectPageMetaDto;
}
