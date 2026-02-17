import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn } from 'child_process';
import type {
  IGenerationProvider,
  ArchitectureAnalysis,
  RepoInfo,
  ProjectWithFeatures,
} from '../interfaces/generation-provider.interface.js';
import { PromptBuilder } from '../helpers/prompt-builder.js';
import { GithubRepoHelper } from '../helpers/github-repo.helper.js';

@Injectable()
export class CliGenerationProvider implements IGenerationProvider {
  private readonly logger = new Logger(CliGenerationProvider.name);
  private readonly claudePath: string;

  constructor(
    private configService: ConfigService,
    private promptBuilder: PromptBuilder,
    private githubRepoHelper: GithubRepoHelper,
  ) {
    this.claudePath = this.configService.get<string>('claude.cliPath')!;
  }

  async analyzeProject(
    project: ProjectWithFeatures,
  ): Promise<ArchitectureAnalysis> {
    const prompt = this.promptBuilder.buildAnalysisPrompt(project);
    const result = await this.executeClaudeCli(prompt, process.cwd());

    try {
      // Try to extract JSON from the response
      const jsonMatch = result.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in Claude response');
      }
      return JSON.parse(jsonMatch[0]) as ArchitectureAnalysis;
    } catch (error) {
      this.logger.error('Failed to parse architecture analysis', error);
      // Return a sensible default based on the project technologies
      return {
        summary: `Architecture for ${project.name}: ${project.description}`,
        frontendFramework:
          (project.technologies as any)?.frontend || 'React',
        backendFramework:
          (project.technologies as any)?.backend || 'Express',
        database:
          (project.technologies as any)?.database || 'PostgreSQL',
        modules: project.features.map((f) => f.name),
        fileStructure: {
          frontend: ['src/', 'public/', 'package.json'],
          backend: ['src/', 'package.json'],
        },
      };
    }
  }

  async createRepositories(projectName: string): Promise<RepoInfo> {
    return this.githubRepoHelper.createRepositories(projectName);
  }

  async scaffoldProject(
    repoInfo: RepoInfo,
    analysis: ArchitectureAnalysis,
    project: ProjectWithFeatures,
  ): Promise<void> {
    // Scaffold frontend
    const frontendPrompt = this.promptBuilder.buildScaffoldPrompt(
      analysis,
      project,
      'frontend',
    );
    await this.executeClaudeCli(frontendPrompt, repoInfo.frontendLocalPath);

    // Scaffold backend
    const backendPrompt = this.promptBuilder.buildScaffoldPrompt(
      analysis,
      project,
      'backend',
    );
    await this.executeClaudeCli(backendPrompt, repoInfo.backendLocalPath);
  }

  async implementFeature(
    repoInfo: RepoInfo,
    feature: { name: string; description: string },
    analysis: ArchitectureAnalysis,
  ): Promise<void> {
    // Implement in backend
    const backendPrompt = this.promptBuilder.buildFeaturePrompt(
      feature,
      analysis,
      'backend',
    );
    await this.executeClaudeCli(backendPrompt, repoInfo.backendLocalPath);

    // Implement in frontend
    const frontendPrompt = this.promptBuilder.buildFeaturePrompt(
      feature,
      analysis,
      'frontend',
    );
    await this.executeClaudeCli(frontendPrompt, repoInfo.frontendLocalPath);
  }

  private executeClaudeCli(prompt: string, cwd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      this.logger.log(`Executing Claude CLI in ${cwd}`);

      const args = [
        '-p',
        prompt,
        '--output-format',
        'text',
        '--allowedTools',
        'Read,Edit,Write,Bash,Glob,Grep',
      ];

      const proc = spawn(this.claudePath, args, {
        cwd,
        env: { ...process.env, CLAUDECODE: '1' },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      proc.stdout.on('data', (data: Buffer) => {
        stdout += data.toString();
      });

      proc.stderr.on('data', (data: Buffer) => {
        stderr += data.toString();
      });

      proc.on('close', (code: number | null) => {
        if (code === 0) {
          this.logger.log('Claude CLI completed successfully');
          resolve(stdout);
        } else {
          this.logger.error(`Claude CLI exited with code ${code}: ${stderr}`);
          reject(
            new Error(`Claude CLI failed with code ${code}: ${stderr}`),
          );
        }
      });

      proc.on('error', (error: Error) => {
        this.logger.error('Claude CLI process error', error);
        reject(error);
      });
    });
  }
}
