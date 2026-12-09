import { Body, ClassSerializerInterceptor, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, SerializeOptions, UseInterceptors } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CreateProjectDto, ListProjectsQueryDto, ProjectPageDto, ProjectResponseDto, UpdateProjectDto } from './project.dto';
import { ProjectIdPipe } from './project-id.pipe';
import { ProjectsService } from './projects.service';

@Controller('projects')
@ApiTags('Projects')
@UseInterceptors(ClassSerializerInterceptor)
@SerializeOptions({ type: ProjectResponseDto, excludeExtraneousValues: true })
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Post()
  @ApiOperation({ operationId: 'createProject', summary: 'Створити проєкт' })
  create(@Body() body: CreateProjectDto): Promise<ProjectResponseDto> {
    return this.projects.create(body);
  }

  @Get()
  @ApiOperation({ operationId: 'listProjects', summary: 'Отримати список проєктів' })
  @SerializeOptions({ type: ProjectPageDto, excludeExtraneousValues: true })
  findAll(@Query() query: ListProjectsQueryDto): Promise<ProjectPageDto> {
    return this.projects.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ operationId: 'getProject', summary: 'Отримати проєкт за ідентифікатором' })
  findOne(@Param('id', ProjectIdPipe) id: number): Promise<ProjectResponseDto> {
    return this.projects.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ operationId: 'updateProject', summary: 'Частково оновити проєкт' })
  update(@Param('id', ProjectIdPipe) id: number, @Body() body: UpdateProjectDto): Promise<ProjectResponseDto> {
    return this.projects.update(id, body);
  }

  @Delete(':id')
  @ApiOperation({ operationId: 'deleteProject', summary: 'Видалити проєкт' })
  @HttpCode(204)
  remove(@Param('id', ProjectIdPipe) id: number) {
    return this.projects.remove(id);
  }
}
