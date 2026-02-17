export interface ArchitectureAnalysis {
  summary: string;
  frontendFramework: string;
  backendFramework: string;
  database: string;
  modules: string[];
  fileStructure: Record<string, string[]>;
}

export interface RepoInfo {
  frontendRepoUrl: string;
  backendRepoUrl: string;
  frontendLocalPath: string;
  backendLocalPath: string;
}

export interface ProjectWithFeatures {
  id: string;
  name: string;
  description: string;
  technologies: any;
  features: Array<{
    id: string;
    name: string;
    description: string;
    order: number;
  }>;
}

export interface IGenerationProvider {
  analyzeProject(project: ProjectWithFeatures): Promise<ArchitectureAnalysis>;
  createRepositories(projectName: string): Promise<RepoInfo>;
  scaffoldProject(
    repoInfo: RepoInfo,
    analysis: ArchitectureAnalysis,
    project: ProjectWithFeatures,
  ): Promise<void>;
  implementFeature(
    repoInfo: RepoInfo,
    feature: { name: string; description: string },
    analysis: ArchitectureAnalysis,
  ): Promise<void>;
}
