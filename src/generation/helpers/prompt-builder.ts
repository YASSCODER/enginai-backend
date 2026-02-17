import { Injectable } from '@nestjs/common';
import type {
  ProjectWithFeatures,
  ArchitectureAnalysis,
} from '../interfaces/generation-provider.interface.js';

@Injectable()
export class PromptBuilder {
  buildAnalysisPrompt(project: ProjectWithFeatures): string {
    const featureList = project.features
      .map((f, i) => `  ${i + 1}. ${f.name}: ${f.description}`)
      .join('\n');

    return `You are a senior software architect. Analyze the following project and produce a JSON architecture analysis.

Project Name: ${project.name}
Description: ${project.description}
Technologies: ${JSON.stringify(project.technologies)}

Features:
${featureList}

Respond with ONLY a valid JSON object (no markdown, no code fences) with this structure:
{
  "summary": "Brief architectural summary",
  "frontendFramework": "The frontend framework to use",
  "backendFramework": "The backend framework to use",
  "database": "The database to use",
  "modules": ["list", "of", "backend", "modules"],
  "fileStructure": {
    "frontend": ["list of key directories/files"],
    "backend": ["list of key directories/files"]
  }
}`;
  }

  buildScaffoldPrompt(
    analysis: ArchitectureAnalysis,
    project: ProjectWithFeatures,
    repoType: 'frontend' | 'backend',
  ): string {
    const framework =
      repoType === 'frontend'
        ? analysis.frontendFramework
        : analysis.backendFramework;
    const files = analysis.fileStructure[repoType] || [];

    return `You are a senior software engineer. Scaffold a ${repoType} project.

Project: ${project.name}
Description: ${project.description}
Framework: ${framework}
${repoType === 'backend' ? `Database: ${analysis.database}` : ''}

Architecture Summary: ${analysis.summary}
Modules: ${analysis.modules.join(', ')}
Key files/directories to create: ${files.join(', ')}

Instructions:
1. Initialize the project with the appropriate CLI tool or manually
2. Install all necessary dependencies
3. Create the project structure with proper configuration
4. Set up basic boilerplate code
5. Ensure the project compiles/builds without errors
6. After setup, run: git add . && git commit -m "chore: initial scaffold" && git push -u origin main

Do NOT create a README — one will be added later.`;
  }

  buildFeaturePrompt(
    feature: { name: string; description: string },
    analysis: ArchitectureAnalysis,
    repoType: 'frontend' | 'backend',
  ): string {
    return `You are a senior software engineer implementing a feature in a ${repoType} project.

Feature: ${feature.name}
Description: ${feature.description}

Architecture Context:
- Frontend: ${analysis.frontendFramework}
- Backend: ${analysis.backendFramework}
- Database: ${analysis.database}
- Modules: ${analysis.modules.join(', ')}

Instructions:
1. Implement the "${feature.name}" feature following existing project patterns
2. Include proper error handling and input validation
3. Follow security best practices (no SQL injection, XSS prevention, etc.)
4. After implementation, review the code for:
   - Security vulnerabilities
   - Missing input validation
   - Missing error handling
   - Access control issues
5. Fix any issues found during review
6. After completion, run: git add . && git commit -m "feat: ${feature.name}" && git push`;
  }
}
