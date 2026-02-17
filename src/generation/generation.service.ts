import { Injectable, Inject, Logger, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { GENERATION_PROVIDER } from './constants/generation.constants.js';
import type {
  IGenerationProvider,
  ArchitectureAnalysis,
  RepoInfo,
} from './interfaces/generation-provider.interface.js';
import { GenerationStepStatus } from '../../generated/prisma/enums.js';

@Injectable()
export class GenerationService {
  private readonly logger = new Logger(GenerationService.name);

  constructor(
    @Inject(GENERATION_PROVIDER)
    private readonly provider: IGenerationProvider,
    private readonly prisma: PrismaService,
  ) {}

  async startGeneration(userId: string, projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: { features: { orderBy: { order: 'asc' } } },
    });

    if (!project) {
      throw new BadRequestException('Project not found');
    }

    if (project.userId !== userId) {
      throw new BadRequestException('Access denied');
    }

    if (project.status !== 'PENDING') {
      throw new BadRequestException(
        `Project is already ${project.status.toLowerCase()}`,
      );
    }

    // Set status to GENERATING
    await this.prisma.project.update({
      where: { id: projectId },
      data: { status: 'GENERATING' },
    });

    // Fire and forget — run generation in background
    this.runGeneration(project).catch((error) => {
      this.logger.error(`Generation failed for project ${projectId}`, error);
    });

    return { message: 'Generation started', projectId };
  }

  async getGenerationStatus(userId: string, projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, status: true, userId: true, repoUrl: true },
    });

    if (!project || project.userId !== userId) {
      throw new BadRequestException('Project not found');
    }

    const logs = await this.prisma.generationLog.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    const currentStep = logs.find(
      (l) => l.status === GenerationStepStatus.RUNNING,
    );

    return {
      status: project.status,
      repoUrl: project.repoUrl,
      currentStep: currentStep?.step || null,
      logs,
    };
  }

  async getGenerationLogs(userId: string, projectId: string) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { userId: true },
    });

    if (!project || project.userId !== userId) {
      throw new BadRequestException('Project not found');
    }

    return this.prisma.generationLog.findMany({
      where: { projectId },
      orderBy: { createdAt: 'asc' },
    });
  }

  private async runGeneration(project: any) {
    const projectId = project.id;
    let analysis: ArchitectureAnalysis;
    let repoInfo: RepoInfo;

    try {
      // Step 1: Analyze
      await this.logStep(projectId, 'analyze', 'RUNNING');
      analysis = await this.provider.analyzeProject(project);
      await this.logStep(
        projectId,
        'analyze',
        'COMPLETED',
        JSON.stringify(analysis),
      );

      // Step 2: Create repositories
      await this.logStep(projectId, 'create_repos', 'RUNNING');
      repoInfo = await this.provider.createRepositories(project.name);
      await this.prisma.project.update({
        where: { id: projectId },
        data: {
          repoUrl: `${repoInfo.frontendRepoUrl} | ${repoInfo.backendRepoUrl}`,
        },
      });
      await this.logStep(
        projectId,
        'create_repos',
        'COMPLETED',
        JSON.stringify(repoInfo),
      );

      // Step 3: Scaffold
      await this.logStep(projectId, 'scaffold', 'RUNNING');
      await this.provider.scaffoldProject(repoInfo, analysis, project);
      await this.logStep(projectId, 'scaffold', 'COMPLETED');

      // Step 4: Implement features
      const features = project.features.sort(
        (a: any, b: any) => a.order - b.order,
      );
      for (const feature of features) {
        const stepName = `implement_feature:${feature.name}`;
        await this.logStep(projectId, stepName, 'RUNNING');
        await this.provider.implementFeature(repoInfo, feature, analysis);
        await this.logStep(projectId, stepName, 'COMPLETED');
      }

      // Complete
      await this.prisma.project.update({
        where: { id: projectId },
        data: { status: 'COMPLETED' },
      });
      await this.logStep(projectId, 'complete', 'COMPLETED');
      this.logger.log(`Generation completed for project ${projectId}`);
    } catch (error: any) {
      this.logger.error(
        `Generation failed at project ${projectId}`,
        error.stack,
      );
      await this.prisma.project.update({
        where: { id: projectId },
        data: { status: 'FAILED' },
      });
      await this.logStep(
        projectId,
        'error',
        'FAILED',
        undefined,
        error.message,
      );
    }
  }

  private async logStep(
    projectId: string,
    step: string,
    status: 'RUNNING' | 'COMPLETED' | 'FAILED',
    output?: string,
    error?: string,
  ) {
    await this.prisma.generationLog.create({
      data: {
        projectId,
        step,
        status,
        output: output || null,
        error: error || null,
      },
    });
  }
}
