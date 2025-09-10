import type { 
  MCPOperationResult, 
  MCPError,
  MCPToolResult 
} from '../types';

// GitHub-specific types
export interface GitHubRepository {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  languages_url: string;
  created_at: string;
  updated_at: string;
  pushed_at: string;
  size: number;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  private: boolean;
}

export interface GitHubLanguageStats {
  [language: string]: number;
}

export interface GitHubUser {
  login: string;
  name: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  email: string | null;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
}

export interface GitHubCommitActivity {
  total: number;
  weeks: Array<{
    w: number; // Week timestamp
    a: number; // Additions
    d: number; // Deletions
    c: number; // Commits
  }>;
}

export interface GitHubAccountContext {
  user: GitHubUser;
  repositories: GitHubRepository[];
  languageStats: GitHubLanguageStats;
  totalCommits: number;
  contributionPattern: {
    averageCommitsPerWeek: number;
    mostActiveMonth: string;
    consistencyScore: number; // 0-1, based on regular activity
    recentActivity: boolean; // Activity in last 3 months
  };
  skillEvolution: {
    primaryLanguages: string[];
    emergingLanguages: string[];
    technologyDiversity: number; // Number of different technologies used
  };
  projectInsights: {
    totalProjects: number;
    activeProjects: number; // Updated in last 6 months
    averageProjectSize: number;
    collaborationLevel: number; // Based on forks and contributors
    topicDiversity: string[];
  };
}

export interface GitHubMCPConfig {
  url: string;
  personalAccessToken: string;
  rateLimit: {
    enabled: boolean;
    requestsPerHour: number;
  };
  cache: {
    enabled: boolean;
    ttlMinutes: number;
  };
}

class GitHubMCPService {
  private config: GitHubMCPConfig;
  private cache: Map<string, { data: any; expires: number }> = new Map();

  constructor(config: GitHubMCPConfig) {
    this.config = {
      ...config,
      rateLimit: {
        enabled: true,
        requestsPerHour: 5000,
        ...config.rateLimit
      },
      cache: {
        enabled: true,
        ttlMinutes: 15,
        ...config.cache
      }
    };
  }

  /**
   * Get comprehensive GitHub account context
   */
  async getAccountContext(username: string): Promise<MCPOperationResult<GitHubAccountContext>> {
    try {
      const cacheKey = `account_context_${username}`;
      const cached = this.getFromCache(cacheKey);
      if (cached) {
        return { success: true, data: cached };
      }

      // Fetch user profile
      const userResult = await this.fetchGitHubUser(username);
      if (!userResult.success || !userResult.data) {
        return {
          success: false,
          error: userResult.error || {
            code: 'USER_FETCH_ERROR',
            message: 'Failed to fetch GitHub user',
            timestamp: new Date()
          }
        };
      }

      // Fetch repositories
      const reposResult = await this.fetchUserRepositories(username);
      if (!reposResult.success || !reposResult.data) {
        return {
          success: false,
          error: reposResult.error || {
            code: 'REPOS_FETCH_ERROR',
            message: 'Failed to fetch GitHub repositories',
            timestamp: new Date()
          }
        };
      }

      // Analyze repositories
      const languageStats = await this.aggregateLanguageStats(reposResult.data);
      const skillEvolution = this.analyzeSkillEvolution(reposResult.data, languageStats);
      const projectInsights = this.analyzeProjectInsights(reposResult.data);
      const contributionPattern = await this.analyzeContributionPattern(username, reposResult.data);

      const accountContext: GitHubAccountContext = {
        user: userResult.data,
        repositories: reposResult.data,
        languageStats,
        totalCommits: contributionPattern.totalCommits,
        contributionPattern: {
          averageCommitsPerWeek: contributionPattern.averageCommitsPerWeek,
          mostActiveMonth: contributionPattern.mostActiveMonth,
          consistencyScore: contributionPattern.consistencyScore,
          recentActivity: contributionPattern.recentActivity
        },
        skillEvolution,
        projectInsights
      };

      this.setCache(cacheKey, accountContext);
      return { success: true, data: accountContext };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'GITHUB_ACCOUNT_ANALYSIS_ERROR',
          message: error instanceof Error ? error.message : 'Failed to analyze GitHub account',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Format GitHub account context for AI prompts
   */
  formatAccountContextForPrompt(context: GitHubAccountContext): string {
    const { user, repositories, languageStats, contributionPattern, skillEvolution, projectInsights } = context;

    const topLanguages = Object.entries(languageStats)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([lang, bytes]) => `${lang} (${this.formatBytes(bytes)})`)
      .join(', ');

    return `
### GitHub Account Analysis for ${user.login}

**Developer Profile:**
- Name: ${user.name || user.login}
- Bio: ${user.bio || 'Not specified'}
- Company: ${user.company || 'Not specified'}
- Location: ${user.location || 'Not specified'}
- GitHub Since: ${new Date(user.created_at).getFullYear()}
- Public Repositories: ${user.public_repos}
- Network: ${user.followers} followers, ${user.following} following

**Code Activity & Consistency:**
- Total Estimated Commits: ${context.totalCommits.toLocaleString()}
- Average Commits/Week: ${contributionPattern.averageCommitsPerWeek.toFixed(1)}
- Most Active Period: ${contributionPattern.mostActiveMonth}
- Consistency Score: ${(contributionPattern.consistencyScore * 100).toFixed(0)}% (${contributionPattern.consistencyScore > 0.7 ? 'Highly consistent' : contributionPattern.consistencyScore > 0.4 ? 'Moderately consistent' : 'Sporadic'})
- Recent Activity: ${contributionPattern.recentActivity ? 'Active in last 3 months' : 'Less recent activity'}

**Technical Stack & Evolution:**
- Primary Languages: ${skillEvolution.primaryLanguages.join(', ')}
- Emerging Technologies: ${skillEvolution.emergingLanguages.join(', ') || 'None identified'}
- Top Languages by Usage: ${topLanguages}
- Technology Diversity: ${skillEvolution.technologyDiversity} different technologies

**Project Portfolio:**
- Total Projects: ${projectInsights.totalProjects}
- Recently Active: ${projectInsights.activeProjects} projects (updated in last 6 months)
- Average Project Size: ${this.formatBytes(projectInsights.averageProjectSize)}
- Collaboration Level: ${projectInsights.collaborationLevel > 2 ? 'High' : projectInsights.collaborationLevel > 0.5 ? 'Medium' : 'Low'} (based on forks/stars)
- Project Topics: ${projectInsights.topicDiversity.slice(0, 8).join(', ') || 'No topics specified'}

**Key Repositories:**
${repositories
  .sort((a, b) => (b.stargazers_count + b.forks_count) - (a.stargazers_count + a.forks_count))
  .slice(0, 5)
  .map(repo => `- **${repo.name}**: ${repo.description || 'No description'} (${repo.language || 'N/A'}) - ${repo.stargazers_count}⭐ ${repo.forks_count}🍴`)
  .join('\n')}

Use this comprehensive GitHub analysis to provide targeted career advice based on the developer's actual coding experience, consistency, and technology expertise.
`;
  }

  /**
   * Search for career-relevant insights from GitHub activity
   */
  async searchCareerInsights(
    context: GitHubAccountContext,
    targetRole: string,
    industry?: string
  ): Promise<MCPToolResult[]> {
    const insights: MCPToolResult[] = [];

    // Technical skill alignment
    const skillAlignment = this.analyzeSkillAlignment(context, targetRole);
    if (skillAlignment) {
      insights.push({
        content: skillAlignment,
        metadata: { source: 'GitHub Account Analysis', type: 'skill_alignment' },
        source: 'GitHub Skill Analysis'
      });
    }

    // Project portfolio insights
    const portfolioInsights = this.generatePortfolioInsights(context, targetRole, industry);
    if (portfolioInsights) {
      insights.push({
        content: portfolioInsights,
        metadata: { source: 'GitHub Account Analysis', type: 'portfolio_insights' },
        source: 'GitHub Portfolio Analysis'
      });
    }

    // Activity and consistency insights
    const activityInsights = this.generateActivityInsights(context);
    if (activityInsights) {
      insights.push({
        content: activityInsights,
        metadata: { source: 'GitHub Account Analysis', type: 'activity_insights' },
        source: 'GitHub Activity Analysis'
      });
    }

    return insights;
  }

  /**
   * Fetch GitHub user profile
   */
  private async fetchGitHubUser(username: string): Promise<MCPOperationResult<GitHubUser>> {
    try {
      const response = await fetch(`https://api.github.com/users/${username}`, {
        headers: {
          'Authorization': `Bearer ${this.config.personalAccessToken}`,
          'Accept': 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28'
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          return {
            success: false,
            error: {
              code: 'USER_NOT_FOUND',
              message: `GitHub user '${username}' not found`,
              timestamp: new Date()
            }
          };
        }
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }

      const user: GitHubUser = await response.json();
      return { success: true, data: user };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'FETCH_USER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch GitHub user',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Fetch user repositories with pagination
   */
  private async fetchUserRepositories(username: string, maxRepos: number = 100): Promise<MCPOperationResult<GitHubRepository[]>> {
    try {
      const repositories: GitHubRepository[] = [];
      let page = 1;
      const perPage = Math.min(100, maxRepos);

      while (repositories.length < maxRepos) {
        const response = await fetch(
          `https://api.github.com/users/${username}/repos?sort=updated&direction=desc&page=${page}&per_page=${perPage}`,
          {
            headers: {
              'Authorization': `Bearer ${this.config.personalAccessToken}`,
              'Accept': 'application/vnd.github+json',
              'X-GitHub-Api-Version': '2022-11-28'
            }
          }
        );

        if (!response.ok) {
          throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
        }

        const pageRepos: GitHubRepository[] = await response.json();
        if (pageRepos.length === 0) break;

        repositories.push(...pageRepos.slice(0, maxRepos - repositories.length));
        page++;

        // Rate limiting
        if (this.config.rateLimit.enabled) {
          await new Promise(resolve => setTimeout(resolve, 100)); // 100ms delay between requests
        }
      }

      return { success: true, data: repositories };

    } catch (error) {
      return {
        success: false,
        error: {
          code: 'FETCH_REPOS_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch repositories',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Aggregate language statistics across repositories
   */
  private async aggregateLanguageStats(repositories: GitHubRepository[]): Promise<GitHubLanguageStats> {
    const stats: GitHubLanguageStats = {};

    // Use repository language as primary indicator (faster than fetching detailed stats)
    repositories.forEach(repo => {
      if (repo.language) {
        stats[repo.language] = (stats[repo.language] || 0) + repo.size;
      }
    });

    return stats;
  }

  /**
   * Analyze skill evolution and diversity
   */
  private analyzeSkillEvolution(repositories: GitHubRepository[], languageStats: GitHubLanguageStats) {
    const languages = Object.keys(languageStats);
    const sortedLanguages = Object.entries(languageStats)
      .sort(([,a], [,b]) => b - a)
      .map(([lang]) => lang);

    // Primary languages (top 60% of usage)
    const totalBytes = Object.values(languageStats).reduce((sum, bytes) => sum + bytes, 0);
    const primaryLanguages: string[] = [];
    let accumulatedBytes = 0;
    
    for (const [lang, bytes] of Object.entries(languageStats).sort(([,a], [,b]) => b - a)) {
      primaryLanguages.push(lang);
      accumulatedBytes += bytes;
      if (accumulatedBytes >= totalBytes * 0.6 || primaryLanguages.length >= 5) break;
    }

    // Emerging languages (used in recent repos but not primary)
    const recentRepos = repositories
      .filter(repo => {
        const monthsOld = (Date.now() - new Date(repo.updated_at).getTime()) / (1000 * 60 * 60 * 24 * 30);
        return monthsOld <= 6;
      });
    
    const recentLanguages = new Set(
      recentRepos
        .map(repo => repo.language)
        .filter(lang => lang && !primaryLanguages.includes(lang))
    );

    return {
      primaryLanguages: primaryLanguages.slice(0, 5),
      emergingLanguages: Array.from(recentLanguages).slice(0, 3),
      technologyDiversity: languages.length
    };
  }

  /**
   * Analyze project insights
   */
  private analyzeProjectInsights(repositories: GitHubRepository[]) {
    const sixMonthsAgo = Date.now() - (6 * 30 * 24 * 60 * 60 * 1000);
    const activeProjects = repositories.filter(repo => 
      new Date(repo.updated_at).getTime() > sixMonthsAgo
    ).length;

    const totalSize = repositories.reduce((sum, repo) => sum + repo.size, 0);
    const averageProjectSize = repositories.length > 0 ? totalSize / repositories.length : 0;

    const totalEngagement = repositories.reduce((sum, repo) => sum + repo.stargazers_count + repo.forks_count, 0);
    const collaborationLevel = repositories.length > 0 ? totalEngagement / repositories.length : 0;

    const allTopics = repositories.flatMap(repo => repo.topics || []);
    const topicCounts = allTopics.reduce((acc, topic) => {
      acc[topic] = (acc[topic] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topicDiversity = Object.entries(topicCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 10)
      .map(([topic]) => topic);

    return {
      totalProjects: repositories.length,
      activeProjects,
      averageProjectSize,
      collaborationLevel,
      topicDiversity
    };
  }

  /**
   * Analyze contribution pattern (simplified version - would need commit API for full analysis)
   */
  private async analyzeContributionPattern(username: string, repositories: GitHubRepository[]) {
    // Simplified analysis based on repository update patterns
    const repoUpdates = repositories
      .filter(repo => repo.pushed_at)
      .map(repo => new Date(repo.pushed_at));

    const totalCommits = repositories.length * 10; // Rough estimate
    const weeksOfActivity = Math.max(1, (Date.now() - Math.min(...repoUpdates.map(d => d.getTime()))) / (7 * 24 * 60 * 60 * 1000));
    const averageCommitsPerWeek = totalCommits / weeksOfActivity;

    // Find most active month based on repository creation/updates
    const monthCounts: Record<string, number> = {};
    repositories.forEach(repo => {
      const month = new Date(repo.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
      monthCounts[month] = (monthCounts[month] || 0) + 1;
    });

    const mostActiveMonth = Object.entries(monthCounts)
      .sort(([,a], [,b]) => b - a)[0]?.[0] || 'Unknown';

    // Consistency score based on regular activity
    const threeMonthsAgo = Date.now() - (3 * 30 * 24 * 60 * 60 * 1000);
    const recentActivity = repositories.some(repo => 
      new Date(repo.pushed_at || repo.updated_at).getTime() > threeMonthsAgo
    );

    const consistencyScore = Math.min(1, averageCommitsPerWeek / 5) * (recentActivity ? 1 : 0.5);

    return {
      totalCommits,
      averageCommitsPerWeek: Math.max(0.1, averageCommitsPerWeek),
      mostActiveMonth,
      consistencyScore: Math.max(0.1, consistencyScore),
      recentActivity
    };
  }

  /**
   * Analyze skill alignment with target role
   */
  private analyzeSkillAlignment(context: GitHubAccountContext, targetRole: string): string {
    const { skillEvolution, languageStats } = context;
    const roleKeywords = targetRole.toLowerCase();

    // Check for role-relevant languages
    const relevantLanguages: string[] = [];
    const languageRelevance: Record<string, string[]> = {
      'frontend': ['javascript', 'typescript', 'css', 'html', 'react', 'vue', 'angular'],
      'backend': ['java', 'python', 'go', 'rust', 'c#', 'node.js', 'php'],
      'mobile': ['swift', 'kotlin', 'dart', 'objective-c', 'javascript'],
      'data': ['python', 'r', 'julia', 'sql', 'scala'],
      'devops': ['shell', 'dockerfile', 'yaml', 'terraform', 'python']
    };

    Object.entries(languageRelevance).forEach(([category, languages]) => {
      if (roleKeywords.includes(category)) {
        const matchingLanguages = skillEvolution.primaryLanguages.filter(lang =>
          languages.some(relevant => lang.toLowerCase().includes(relevant))
        );
        relevantLanguages.push(...matchingLanguages);
      }
    });

    const skillMatch = relevantLanguages.length > 0 ? 'Strong' : 'Moderate';
    const primarySkills = skillEvolution.primaryLanguages.slice(0, 3).join(', ');

    return `**GitHub Skill Alignment Analysis:**
- **Match Level**: ${skillMatch} alignment with ${targetRole}
- **Primary Technologies**: ${primarySkills}
- **Role-Relevant Skills**: ${relevantLanguages.join(', ') || 'General programming skills applicable'}
- **Technology Breadth**: ${skillEvolution.technologyDiversity} different technologies (${skillEvolution.technologyDiversity > 10 ? 'Very diverse' : skillEvolution.technologyDiversity > 5 ? 'Good diversity' : 'Focused specialization'})
- **Learning Trajectory**: ${skillEvolution.emergingLanguages.length > 0 ? `Actively exploring ${skillEvolution.emergingLanguages.join(', ')}` : 'Focused on current stack'}`;
  }

  /**
   * Generate portfolio insights
   */
  private generatePortfolioInsights(context: GitHubAccountContext, targetRole: string, industry?: string): string {
    const { projectInsights, repositories } = context;
    
    const topProjects = repositories
      .filter(repo => !repo.private)
      .sort((a, b) => (b.stargazers_count + b.forks_count) - (a.stargazers_count + a.forks_count))
      .slice(0, 3);

    return `**GitHub Portfolio Insights:**
- **Project Volume**: ${projectInsights.totalProjects} total repositories (${projectInsights.activeProjects} recently active)
- **Collaboration Indicator**: ${projectInsights.collaborationLevel > 2 ? 'High community engagement' : 'Individual contributor focus'}
- **Project Scale**: ${projectInsights.averageProjectSize > 1000 ? 'Large-scale projects' : 'Focused/modular projects'}
- **Domain Focus**: ${projectInsights.topicDiversity.length > 0 ? projectInsights.topicDiversity.slice(0, 5).join(', ') : 'Diverse project types'}
- **Standout Projects**: ${topProjects.map(repo => `${repo.name} (${repo.stargazers_count}⭐)`).join(', ') || 'Building portfolio'}
- **Portfolio Strength**: ${topProjects.length > 0 && topProjects[0].stargazers_count > 5 ? 'Strong community recognition' : 'Solid development experience'}`;
  }

  /**
   * Generate activity insights
   */
  private generateActivityInsights(context: GitHubAccountContext): string {
    const { contributionPattern, user } = context;
    const accountAge = (Date.now() - new Date(user.created_at).getTime()) / (365 * 24 * 60 * 60 * 1000);

    return `**GitHub Activity Analysis:**
- **Account Maturity**: ${accountAge.toFixed(1)} years on GitHub
- **Development Consistency**: ${(contributionPattern.consistencyScore * 100).toFixed(0)}% consistency score
- **Activity Level**: ${contributionPattern.averageCommitsPerWeek.toFixed(1)} commits/week average
- **Recent Engagement**: ${contributionPattern.recentActivity ? '✓ Active in recent months' : '⚠ Less recent activity'}
- **Peak Productivity**: ${contributionPattern.mostActiveMonth}
- **Professional Indicator**: ${context.totalCommits > 100 ? 'Substantial coding experience' : 'Growing development experience'}`;
  }

  /**
   * Cache management
   */
  private getFromCache(key: string): any | null {
    if (!this.config.cache.enabled) return null;
    
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    if (Date.now() > cached.expires) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.data;
  }

  private setCache(key: string, data: any): void {
    if (!this.config.cache.enabled) return;
    
    const expires = Date.now() + (this.config.cache.ttlMinutes * 60 * 1000);
    this.cache.set(key, { data, expires });
  }

  /**
   * Utility functions
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }
}

// Create default GitHub MCP service instance
const defaultConfig: GitHubMCPConfig = {
  url: 'https://api.githubcopilot.com/mcp/',
  personalAccessToken: '', // Will be configured dynamically
  rateLimit: {
    enabled: true,
    requestsPerHour: 5000
  },
  cache: {
    enabled: true,
    ttlMinutes: 15
  }
};

export const githubMCPService = new GitHubMCPService(defaultConfig);

// Export helper functions
export const getGitHubAccountContext = (username: string) =>
  githubMCPService.getAccountContext(username);

export const formatGitHubContextForPrompt = (context: GitHubAccountContext) =>
  githubMCPService.formatAccountContextForPrompt(context);

export const searchGitHubCareerInsights = (
  context: GitHubAccountContext,
  targetRole: string,
  industry?: string
) => githubMCPService.searchCareerInsights(context, targetRole, industry);

// Configure GitHub MCP service with personal access token
export const configureGitHubMCP = (personalAccessToken: string) => {
  const newConfig = { ...defaultConfig, personalAccessToken };
  return new GitHubMCPService(newConfig);
};

export default GitHubMCPService;