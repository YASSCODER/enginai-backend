import {
  Controller,
  Post,
  Get,
  Param,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { GenerationService } from './generation.service.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';

@Controller('projects/:projectId')
export class GenerationController {
  constructor(private readonly generationService: GenerationService) {}

  @Post('generate')
  @HttpCode(HttpStatus.ACCEPTED)
  startGeneration(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.generationService.startGeneration(userId, projectId);
  }

  @Get('generation-status')
  getGenerationStatus(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.generationService.getGenerationStatus(userId, projectId);
  }

  @Get('generation-logs')
  getGenerationLogs(
    @CurrentUser('id') userId: string,
    @Param('projectId') projectId: string,
  ) {
    return this.generationService.getGenerationLogs(userId, projectId);
  }
}
