import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class ProjectIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);
    if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException({
        errorCode: 'INVALID_PROJECT_ID',
        message: 'Project id must be a positive integer',
      });
    }
    return id;
  }
}
