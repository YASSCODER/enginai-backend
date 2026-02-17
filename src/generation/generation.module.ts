import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { GenerationController } from './generation.controller.js';
import { GenerationService } from './generation.service.js';
import { CliGenerationProvider } from './providers/cli-generation.provider.js';
import { AgentSdkGenerationProvider } from './providers/agent-sdk-generation.provider.js';
import { GENERATION_PROVIDER } from './constants/generation.constants.js';
import { PromptBuilder } from './helpers/prompt-builder.js';
import { GithubRepoHelper } from './helpers/github-repo.helper.js';

@Module({
  imports: [ConfigModule],
  controllers: [GenerationController],
  providers: [
    GenerationService,
    PromptBuilder,
    GithubRepoHelper,
    CliGenerationProvider,
    AgentSdkGenerationProvider,
    {
      provide: GENERATION_PROVIDER,
      useFactory: (configService: ConfigService, cli: CliGenerationProvider, sdk: AgentSdkGenerationProvider) => {
        const provider = configService.get<string>('generation.provider');
        return provider === 'agent-sdk' ? sdk : cli;
      },
      inject: [ConfigService, CliGenerationProvider, AgentSdkGenerationProvider],
    },
  ],
  exports: [GenerationService],
})
export class GenerationModule {}
