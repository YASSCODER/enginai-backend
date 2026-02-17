import { Injectable, Logger } from '@nestjs/common';
import type {
  IGenerationProvider,
  ArchitectureAnalysis,
  RepoInfo,
  ProjectWithFeatures,
} from '../interfaces/generation-provider.interface.js';

/**
 * Production provider using the Anthropic Agent SDK.
 *
 * Prerequisites:
 * 1. npm install @anthropic-ai/claude-agent-sdk
 * 2. Set ANTHROPIC_API_KEY in environment
 * 3. Set GENERATION_PROVIDER=agent-sdk in environment
 *
 * This is a stub that will be implemented when API access is available.
 */
@Injectable()
export class AgentSdkGenerationProvider implements IGenerationProvider {
  private readonly logger = new Logger(AgentSdkGenerationProvider.name);

  async analyzeProject(
    _project: ProjectWithFeatures,
  ): Promise<ArchitectureAnalysis> {
    this.logger.warn(
      'Agent SDK provider not yet implemented. Install @anthropic-ai/claude-agent-sdk and set ANTHROPIC_API_KEY.',
    );
    throw new Error(
      'Agent SDK generation provider is not yet implemented. ' +
        'Please set GENERATION_PROVIDER=cli to use the CLI provider, ' +
        'or implement this provider with your Anthropic API key.',
    );
  }

  async createRepositories(_projectName: string): Promise<RepoInfo> {
    throw new Error('Agent SDK generation provider is not yet implemented.');
  }

  async scaffoldProject(
    _repoInfo: RepoInfo,
    _analysis: ArchitectureAnalysis,
    _project: ProjectWithFeatures,
  ): Promise<void> {
    throw new Error('Agent SDK generation provider is not yet implemented.');
  }

  async implementFeature(
    _repoInfo: RepoInfo,
    _feature: { name: string; description: string },
    _analysis: ArchitectureAnalysis,
  ): Promise<void> {
    throw new Error('Agent SDK generation provider is not yet implemented.');
  }
}
