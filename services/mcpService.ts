// Note: MCP SDK is server-side only, so we'll simulate it for browser compatibility
import type { 
  MCPKnowledgeBase, 
  MCPToolCall, 
  MCPToolResult, 
  MCPConfig,
  MCPServerConfiguration,
  MCPConnectionStatus,
  MCPServerHealth,
  MCPError,
  MCPOperationResult,
  MCPFeedbackSearchQuery,
  MCPFeedbackSearchResult,
  MCPFeedbackEnhancement,
  GitHubAccountContext,
  GitHubMCPConfig
} from '../types';

// Import GitHub MCP service
import { 
  githubMCPService, 
  getGitHubAccountContext as getGithubContext, 
  formatGitHubContextForPrompt as formatGithubContext,
  searchGitHubCareerInsights,
  configureGitHubMCP,
  type GitHubAccountContext as GitHubContext
} from './githubMCPService';

// Browser-compatible MCP client simulator
class BrowserMCPClient {
  async connect(): Promise<void> {
    // Browser compatibility: Return immediately
    return Promise.resolve();
  }

  async callTool(name: string, args: Record<string, any>): Promise<{ content: string }> {
    // Browser compatibility: Return mock response
    console.warn('MCP is not available in browser environment. Returning mock data.');
    return { content: `Mock response for ${name} with args: ${JSON.stringify(args)}` };
  }

  async close(): Promise<void> {
    return Promise.resolve();
  }
}

class MCPService {
  private clients: Map<string, BrowserMCPClient> = new Map();
  private config: MCPConfig;
  private servers: Map<string, MCPServerConfiguration> = new Map();
  private connectionStatuses: Map<string, MCPConnectionStatus> = new Map();
  private healthData: Map<string, MCPServerHealth> = new Map();
  private githubConfig: GitHubMCPConfig | null = null;
  private githubService: any = null;

  constructor(config: MCPConfig) {
    this.config = config;
  }

  /**
   * Initialize MCP connections to knowledge bases
   */
  async initialize(): Promise<void> {
    for (const kb of this.config.knowledgeBases) {
      if (kb.isActive) {
        try {
          await this.connectToKnowledgeBase(kb);
        } catch (error) {
          console.error(`Failed to connect to knowledge base ${kb.name}:`, error);
        }
      }
    }
  }

  /**
   * Connect to a specific knowledge base
   */
  private async connectToKnowledgeBase(kb: MCPKnowledgeBase): Promise<void> {
    // Browser compatibility: Use mock client
    const client = new BrowserMCPClient();
    await client.connect();
    this.clients.set(kb.id, client);
  }

  /**
   * Search for industry-specific information
   */
  async searchIndustryData(query: string, industryType: string): Promise<MCPToolResult[]> {
    const results: MCPToolResult[] = [];
    
    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb || kb.type !== 'industry') continue;

      try {
        const toolCall: MCPToolCall = {
          name: 'search_knowledge',
          arguments: {
            query: `${query} ${industryType}`,
            context: 'career_coaching',
            max_results: 5
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          results.push({
            content: Array.isArray(response.content) 
              ? response.content.map(c => c.text || c.toString()).join('\n')
              : response.content.toString(),
            metadata: { source: kb.name, type: 'industry_data' },
            source: kb.name
          });
        }
      } catch (error) {
        console.error(`Error searching ${kb.name}:`, error);
      }
    }

    return results;
  }

  /**
   * Get role-specific insights
   */
  async getRoleInsights(jobTitle: string, jobDescription: string): Promise<MCPToolResult[]> {
    const results: MCPToolResult[] = [];
    
    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb || kb.type !== 'role') continue;

      try {
        const toolCall: MCPToolCall = {
          name: 'analyze_role',
          arguments: {
            job_title: jobTitle,
            job_description: jobDescription,
            analysis_type: 'skills_keywords_trends'
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          results.push({
            content: Array.isArray(response.content) 
              ? response.content.map(c => c.text || c.toString()).join('\n')
              : response.content.toString(),
            metadata: { source: kb.name, type: 'role_insights' },
            source: kb.name
          });
        }
      } catch (error) {
        console.error(`Error getting role insights from ${kb.name}:`, error);
      }
    }

    return results;
  }

  /**
   * Get company-specific information
   */
  async getCompanyContext(companyName: string): Promise<MCPToolResult[]> {
    const results: MCPToolResult[] = [];
    
    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb || kb.type !== 'company') continue;

      try {
        const toolCall: MCPToolCall = {
          name: 'get_company_info',
          arguments: {
            company_name: companyName,
            info_types: ['culture', 'values', 'recent_news', 'job_requirements']
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          results.push({
            content: Array.isArray(response.content) 
              ? response.content.map(c => c.text || c.toString()).join('\n')
              : response.content.toString(),
            metadata: { source: kb.name, type: 'company_context' },
            source: kb.name
          });
        }
      } catch (error) {
        console.error(`Error getting company context from ${kb.name}:`, error);
      }
    }

    return results;
  }

  /**
   * Search for feedback-specific enhancements from knowledge bases
   */
  async searchFeedbackEnhancements(
    query: MCPFeedbackSearchQuery
  ): Promise<MCPFeedbackSearchResult> {
    const startTime = Date.now();
    const searchedKnowledgeBases: string[] = [];
    const enhancements: MCPFeedbackEnhancement[] = [];

    // Search industry knowledge bases
    const industryEnhancements = await this.searchIndustryFeedbackEnhancements(query);
    enhancements.push(...industryEnhancements);
    searchedKnowledgeBases.push(...this.config.knowledgeBases
      .filter(kb => kb.type === 'industry' && kb.isActive)
      .map(kb => kb.name)
    );

    // Search role-specific knowledge bases
    const roleEnhancements = await this.searchRoleFeedbackEnhancements(query);
    enhancements.push(...roleEnhancements);
    searchedKnowledgeBases.push(...this.config.knowledgeBases
      .filter(kb => kb.type === 'role' && kb.isActive)
      .map(kb => kb.name)
    );

    // Search company knowledge bases if company name is available
    if (query.companyName) {
      const companyEnhancements = await this.searchCompanyFeedbackEnhancements(query);
      enhancements.push(...companyEnhancements);
      searchedKnowledgeBases.push(...this.config.knowledgeBases
        .filter(kb => kb.type === 'company' && kb.isActive)
        .map(kb => kb.name)
      );
    }

    // Sort by relevance score
    const sortedEnhancements = enhancements.sort(
      (a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0)
    );

    return {
      enhancements: sortedEnhancements,
      searchMetadata: {
        query: query.feedbackText,
        searchedKnowledgeBases: [...new Set(searchedKnowledgeBases)],
        timestamp: new Date(),
        totalResults: enhancements.length
      }
    };
  }

  /**
   * Search industry knowledge bases for feedback enhancements
   */
  private async searchIndustryFeedbackEnhancements(
    query: MCPFeedbackSearchQuery
  ): Promise<MCPFeedbackEnhancement[]> {
    const enhancements: MCPFeedbackEnhancement[] = [];
    
    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb || kb.type !== 'industry') continue;

      try {
        const searchQuery = `${query.feedbackText} industry best practices career advice ${query.industryContext || ''}`;
        const toolCall: MCPToolCall = {
          name: 'search_feedback_enhancement',
          arguments: {
            feedback_text: query.feedbackText,
            context: query.industryContext,
            search_type: 'industry_practices',
            max_results: 3
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          const content = Array.isArray(response.content) 
            ? response.content.map(c => c.text || c.toString()).join('\n')
            : response.content.toString();

          enhancements.push({
            id: `industry-${kb.id}-${Date.now()}`,
            source: kb.name,
            type: 'industry',
            title: `Industry Best Practices`,
            content,
            relevanceScore: this.calculateFeedbackRelevance(content, query.feedbackText),
            selected: false
          });
        }
      } catch (error) {
        console.error(`Error searching industry feedback enhancements in ${kb.name}:`, error);
      }
    }

    return enhancements;
  }

  /**
   * Search role knowledge bases for feedback enhancements
   */
  private async searchRoleFeedbackEnhancements(
    query: MCPFeedbackSearchQuery
  ): Promise<MCPFeedbackEnhancement[]> {
    const enhancements: MCPFeedbackEnhancement[] = [];
    
    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb || kb.type !== 'role') continue;

      try {
        const toolCall: MCPToolCall = {
          name: 'enhance_role_feedback',
          arguments: {
            feedback_text: query.feedbackText,
            target_role: query.jobTarget,
            enhancement_type: 'specific_advice',
            max_results: 3
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          const content = Array.isArray(response.content) 
            ? response.content.map(c => c.text || c.toString()).join('\n')
            : response.content.toString();

          enhancements.push({
            id: `role-${kb.id}-${Date.now()}`,
            source: kb.name,
            type: 'role',
            title: `Role-Specific Guidance`,
            content,
            relevanceScore: this.calculateFeedbackRelevance(content, query.feedbackText),
            selected: false
          });
        }
      } catch (error) {
        console.error(`Error searching role feedback enhancements in ${kb.name}:`, error);
      }
    }

    return enhancements;
  }

  /**
   * Search company knowledge bases for feedback enhancements
   */
  private async searchCompanyFeedbackEnhancements(
    query: MCPFeedbackSearchQuery
  ): Promise<MCPFeedbackEnhancement[]> {
    const enhancements: MCPFeedbackEnhancement[] = [];
    
    if (!query.companyName) return enhancements;

    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb || kb.type !== 'company') continue;

      try {
        const toolCall: MCPToolCall = {
          name: 'get_company_feedback_context',
          arguments: {
            company_name: query.companyName,
            feedback_context: query.feedbackText,
            info_types: ['culture_alignment', 'value_proposition', 'hiring_priorities']
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          const content = Array.isArray(response.content) 
            ? response.content.map(c => c.text || c.toString()).join('\n')
            : response.content.toString();

          enhancements.push({
            id: `company-${kb.id}-${Date.now()}`,
            source: kb.name,
            type: 'company',
            title: `Company-Specific Context`,
            content,
            relevanceScore: this.calculateFeedbackRelevance(content, query.feedbackText),
            selected: false
          });
        }
      } catch (error) {
        console.error(`Error searching company feedback enhancements in ${kb.name}:`, error);
      }
    }

    return enhancements;
  }

  /**
   * Calculate relevance score for feedback enhancement
   */
  private calculateFeedbackRelevance(content: string, feedbackText: string): number {
    const feedbackWords = feedbackText.toLowerCase().split(/\s+/).filter(word => word.length > 3);
    const contentLower = content.toLowerCase();
    
    const matchingWords = feedbackWords.filter(word => contentLower.includes(word));
    const baseScore = matchingWords.length / feedbackWords.length;
    
    // Boost score for content that contains action words or specific advice
    const actionWords = ['improve', 'enhance', 'demonstrate', 'highlight', 'showcase', 'quantify', 'specific', 'example'];
    const actionMatches = actionWords.filter(word => contentLower.includes(word));
    const actionBoost = actionMatches.length * 0.1;
    
    return Math.min(1.0, baseScore + actionBoost);
  }

  /**
   * Format selected feedback enhancements for AI prompts
   */
  formatFeedbackEnhancementsForPrompt(
    selectedEnhancements: MCPFeedbackEnhancement[],
    feedbackText: string
  ): string {
    if (selectedEnhancements.length === 0) return '';

    const groupedEnhancements = selectedEnhancements.reduce((acc, enhancement) => {
      if (!acc[enhancement.type]) {
        acc[enhancement.type] = [];
      }
      acc[enhancement.type].push(enhancement);
      return acc;
    }, {} as Record<string, MCPFeedbackEnhancement[]>);

    let formattedContent = `\n### Knowledge-Enhanced Insights for: "${feedbackText}"\n\n`;

    Object.entries(groupedEnhancements).forEach(([type, enhancements]) => {
      const typeLabels = {
        industry: '🏭 Industry Best Practices',
        role: '👔 Role-Specific Guidance', 
        company: '🏢 Company Context'
      };
      
      formattedContent += `#### ${typeLabels[type as keyof typeof typeLabels] || type}:\n`;
      
      enhancements.forEach((enhancement, index) => {
        formattedContent += `${index + 1}. **${enhancement.title}** (from ${enhancement.source})\n`;
        formattedContent += `   ${enhancement.content.substring(0, 300)}${enhancement.content.length > 300 ? '...' : ''}\n\n`;
      });
    });

    formattedContent += `Use these knowledge-enhanced insights to provide more specific, actionable, and contextually relevant advice for this feedback item.\n\n`;

    return formattedContent;
  }

  /**
   * Get resume optimization suggestions from knowledge bases
   */
  async getResumeOptimization(
    resumeContent: string, 
    targetRole: string, 
    industry: string
  ): Promise<MCPToolResult[]> {
    const results: MCPToolResult[] = [];
    
    for (const [kbId, client] of this.clients.entries()) {
      const kb = this.config.knowledgeBases.find(k => k.id === kbId);
      if (!kb) continue;

      try {
        const toolCall: MCPToolCall = {
          name: 'optimize_resume',
          arguments: {
            resume_content: resumeContent,
            target_role: targetRole,
            industry: industry,
            optimization_focus: ['keywords', 'formatting', 'impact_statements']
          }
        };

        const response = await client.callTool(toolCall.name, toolCall.arguments);
        
        if (response.content) {
          results.push({
            content: Array.isArray(response.content) 
              ? response.content.map(c => c.text || c.toString()).join('\n')
              : response.content.toString(),
            metadata: { source: kb.name, type: 'resume_optimization' },
            source: kb.name
          });
        }
      } catch (error) {
        console.error(`Error getting resume optimization from ${kb.name}:`, error);
      }
    }

    return results;
  }

  /**
   * Aggregate and format knowledge base results for AI prompts
   */
  formatKnowledgeForPrompt(results: MCPToolResult[], context: string): string {
    if (results.length === 0) return '';

    const formattedResults = results.map(result => 
      `### Knowledge from ${result.source}:\n${result.content}`
    ).join('\n\n');

    return `
## External Knowledge Base Insights (${context}):

${formattedResults}

Use this external knowledge to enhance your analysis and recommendations. Integrate these insights naturally into your dual-persona responses.
`;
  }

  /**
   * Clean up MCP connections
   */
  async disconnect(): Promise<void> {
    for (const [kbId, client] of this.clients.entries()) {
      try {
        await client.close();
      } catch (error) {
        console.error(`Error disconnecting from ${kbId}:`, error);
      }
    }
    this.clients.clear();
  }

  /**
   * Convert MCPServerConfiguration to MCPKnowledgeBase format
   */
  private serverToKnowledgeBase(server: MCPServerConfiguration): MCPKnowledgeBase {
    return {
      id: server.id,
      name: server.name,
      description: server.description,
      url: server.url,
      isActive: server.isActive,
      type: server.type
    };
  }

  /**
   * Get available knowledge bases (both static config and dynamic servers)
   */
  getAvailableKnowledgeBases(): MCPKnowledgeBase[] {
    // Get static configuration knowledge bases
    const staticKnowledgeBases = this.config.knowledgeBases.filter(kb => kb.isActive);
    
    // Get dynamic servers converted to knowledge base format
    const dynamicKnowledgeBases = Array.from(this.servers.values())
      .filter(server => server.isActive)
      .map(server => this.serverToKnowledgeBase(server));
    
    // Combine and deduplicate by ID (dynamic servers override static ones)
    const allKnowledgeBases = [...staticKnowledgeBases];
    
    dynamicKnowledgeBases.forEach(dynamicKb => {
      const existingIndex = allKnowledgeBases.findIndex(kb => kb.id === dynamicKb.id);
      if (existingIndex >= 0) {
        // Replace existing with dynamic version
        allKnowledgeBases[existingIndex] = dynamicKb;
      } else {
        // Add new dynamic knowledge base
        allKnowledgeBases.push(dynamicKb);
      }
    });
    
    return allKnowledgeBases;
  }

  /**
   * Check if MCP is enabled (either through env vars or dynamic servers)
   */
  isEnabled(): boolean {
    // Check environment variables
    const envEnabled = process.env.VITE_MCP_ENABLED === 'true';
    const hasEnvServers = !!(process.env.VITE_MCP_INDUSTRY_SERVER || process.env.VITE_MCP_ROLE_SERVER || process.env.VITE_MCP_COMPANY_SERVER);
    
    // Check dynamic servers
    const hasDynamicServers = this.servers.size > 0;
    const hasActiveServers = Array.from(this.servers.values()).some(server => server.isActive);
    
    return (envEnabled && hasEnvServers) || (hasDynamicServers && hasActiveServers);
  }

  /**
   * Update knowledge base configuration
   */
  updateConfig(newConfig: MCPConfig): void {
    this.config = newConfig;
  }

  /**
   * Dynamic Server Management Methods
   */

  /**
   * Add a new server configuration
   */
  async addServer(serverConfig: MCPServerConfiguration): Promise<MCPOperationResult<void>> {
    try {
      this.servers.set(serverConfig.id, serverConfig);
      
      // Initialize connection status
      this.connectionStatuses.set(serverConfig.id, {
        id: serverConfig.id,
        status: 'disconnected'
      });

      // If server is active, attempt to connect
      if (serverConfig.isActive) {
        await this.connectToServer(serverConfig.id);
      }

      // Dispatch configuration change event
      this.dispatchConfigurationChangeEvent('server_added', serverConfig.id);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'ADD_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to add server',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Update an existing server configuration
   */
  async updateServer(serverId: string, updates: Partial<MCPServerConfiguration>): Promise<MCPOperationResult<void>> {
    try {
      const existingServer = this.servers.get(serverId);
      if (!existingServer) {
        return {
          success: false,
          error: {
            code: 'SERVER_NOT_FOUND',
            message: `Server with ID ${serverId} not found`,
            timestamp: new Date()
          }
        };
      }

      const updatedServer = { ...existingServer, ...updates, updatedAt: new Date() };
      this.servers.set(serverId, updatedServer);

      // Handle activation/deactivation
      const wasActive = existingServer.isActive;
      const isNowActive = updatedServer.isActive;

      if (!wasActive && isNowActive) {
        await this.connectToServer(serverId);
      } else if (wasActive && !isNowActive) {
        await this.disconnectFromServer(serverId);
      }

      // Dispatch configuration change event
      this.dispatchConfigurationChangeEvent('server_updated', serverId);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'UPDATE_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to update server',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Remove a server configuration
   */
  async removeServer(serverId: string): Promise<MCPOperationResult<void>> {
    try {
      const server = this.servers.get(serverId);
      if (!server) {
        return {
          success: false,
          error: {
            code: 'SERVER_NOT_FOUND',
            message: `Server with ID ${serverId} not found`,
            timestamp: new Date()
          }
        };
      }

      // Disconnect if connected
      if (server.isActive) {
        await this.disconnectFromServer(serverId);
      }

      // Remove from all maps
      this.servers.delete(serverId);
      this.connectionStatuses.delete(serverId);
      this.healthData.delete(serverId);

      // Dispatch configuration change event
      this.dispatchConfigurationChangeEvent('server_removed', serverId);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'REMOVE_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to remove server',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Connect to a specific server
   */
  async connectToServer(serverId: string): Promise<MCPOperationResult<MCPServerHealth>> {
    try {
      const server = this.servers.get(serverId);
      if (!server) {
        return {
          success: false,
          error: {
            code: 'SERVER_NOT_FOUND',
            message: `Server with ID ${serverId} not found`,
            timestamp: new Date()
          }
        };
      }

      // Update status to connecting
      this.connectionStatuses.set(serverId, {
        id: serverId,
        status: 'connecting'
      });

      const startTime = Date.now();

      // Simulate connection attempt - replace with actual MCP connection logic
      const mockDelay = Math.random() * 2000 + 500;
      await new Promise(resolve => setTimeout(resolve, mockDelay));

      const responseTime = Date.now() - startTime;
      const isSuccess = Math.random() > 0.15; // 85% success rate

      if (isSuccess) {
        const health: MCPServerHealth = {
          isHealthy: true,
          responseTime,
          lastChecked: new Date(),
          version: '1.0.0',
          capabilities: ['search_knowledge', 'analyze_role', 'get_company_info']
        };

        this.healthData.set(serverId, health);
        this.connectionStatuses.set(serverId, {
          id: serverId,
          status: 'connected',
          lastConnected: new Date(),
          latency: responseTime
        });

        // Create and store client connection
        const client = new BrowserMCPClient();
        await client.connect();
        this.clients.set(serverId, client);

        return { success: true, data: health };
      } else {
        const errorMsg = 'Connection timeout or server unreachable';
        this.connectionStatuses.set(serverId, {
          id: serverId,
          status: 'error',
          error: errorMsg
        });

        return {
          success: false,
          error: {
            code: 'CONNECTION_FAILED',
            message: errorMsg,
            timestamp: new Date()
          }
        };
      }
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown connection error';
      
      this.connectionStatuses.set(serverId, {
        id: serverId,
        status: 'error',
        error: errorMsg
      });

      return {
        success: false,
        error: {
          code: 'CONNECTION_ERROR',
          message: errorMsg,
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Disconnect from a server
   */
  async disconnectFromServer(serverId: string): Promise<MCPOperationResult<void>> {
    try {
      const client = this.clients.get(serverId);
      if (client) {
        await client.close();
        this.clients.delete(serverId);
      }

      this.connectionStatuses.set(serverId, {
        id: serverId,
        status: 'disconnected'
      });

      this.healthData.delete(serverId);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'DISCONNECT_ERROR',
          message: error instanceof Error ? error.message : 'Failed to disconnect from server',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Test connection to a server without connecting
   */
  async testServerConnection(serverId: string): Promise<MCPOperationResult<MCPServerHealth>> {
    try {
      const server = this.servers.get(serverId);
      if (!server) {
        return {
          success: false,
          error: {
            code: 'SERVER_NOT_FOUND',
            message: `Server with ID ${serverId} not found`,
            timestamp: new Date()
          }
        };
      }

      const startTime = Date.now();

      // Simulate connection test
      const mockDelay = Math.random() * 1500 + 200;
      await new Promise(resolve => setTimeout(resolve, mockDelay));

      const responseTime = Date.now() - startTime;
      const isHealthy = Math.random() > 0.1; // 90% health check success rate

      const health: MCPServerHealth = {
        isHealthy,
        responseTime,
        lastChecked: new Date(),
        version: isHealthy ? '1.0.0' : undefined,
        capabilities: isHealthy ? ['search_knowledge', 'analyze_role'] : undefined
      };

      if (isHealthy) {
        this.healthData.set(serverId, health);
        return { success: true, data: health };
      } else {
        return {
          success: false,
          error: {
            code: 'HEALTH_CHECK_FAILED',
            message: 'Server health check failed',
            timestamp: new Date()
          }
        };
      }
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'TEST_CONNECTION_ERROR',
          message: error instanceof Error ? error.message : 'Connection test failed',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Get all configured servers
   */
  getAllServers(): MCPServerConfiguration[] {
    return Array.from(this.servers.values());
  }

  /**
   * Get server by ID
   */
  getServer(serverId: string): MCPServerConfiguration | undefined {
    return this.servers.get(serverId);
  }

  /**
   * Get connection status for a server
   */
  getConnectionStatus(serverId: string): MCPConnectionStatus | undefined {
    return this.connectionStatuses.get(serverId);
  }

  /**
   * Get all connection statuses
   */
  getAllConnectionStatuses(): Map<string, MCPConnectionStatus> {
    return new Map(this.connectionStatuses);
  }

  /**
   * Get health data for a server
   */
  getServerHealth(serverId: string): MCPServerHealth | undefined {
    return this.healthData.get(serverId);
  }

  /**
   * Get all server health data
   */
  getAllServerHealth(): Map<string, MCPServerHealth> {
    return new Map(this.healthData);
  }

  /**
   * Perform health checks on all active servers
   */
  async performHealthChecks(): Promise<Map<string, MCPOperationResult<MCPServerHealth>>> {
    const results = new Map<string, MCPOperationResult<MCPServerHealth>>();
    
    const activeServers = Array.from(this.servers.values()).filter(s => s.isActive);
    
    // Perform health checks in parallel
    const healthCheckPromises = activeServers.map(async (server) => {
      const result = await this.testServerConnection(server.id);
      results.set(server.id, result);
      return result;
    });

    await Promise.all(healthCheckPromises);
    return results;
  }

  /**
   * Get servers filtered by type
   */
  getServersByType(type: MCPServerConfiguration['type']): MCPServerConfiguration[] {
    return Array.from(this.servers.values()).filter(s => s.type === type);
  }

  /**
   * Get active servers only
   */
  getActiveServers(): MCPServerConfiguration[] {
    return Array.from(this.servers.values()).filter(s => s.isActive);
  }

  /**
   * Get connected servers only
   */
  getConnectedServers(): MCPServerConfiguration[] {
    return Array.from(this.servers.values()).filter(s => {
      const status = this.connectionStatuses.get(s.id);
      return status?.status === 'connected';
    });
  }

  /**
   * Load servers from storage configuration
   */
  loadServersFromConfig(servers: MCPServerConfiguration[]): void {
    this.servers.clear();
    this.connectionStatuses.clear();
    this.healthData.clear();

    servers.forEach(server => {
      this.servers.set(server.id, server);
      this.connectionStatuses.set(server.id, {
        id: server.id,
        status: 'disconnected'
      });
    });
  }

  /**
   * Dispatch configuration change events for real-time updates
   */
  private dispatchConfigurationChangeEvent(type: 'server_added' | 'server_updated' | 'server_removed', serverId: string) {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mcpConfigurationChange', {
        detail: { type, serverId, timestamp: new Date() }
      }));
    }
  }

  /**
   * Initialize connections for all active servers
   */
  async initializeActiveConnections(): Promise<Map<string, MCPOperationResult<MCPServerHealth>>> {
    const results = new Map<string, MCPOperationResult<MCPServerHealth>>();
    const activeServers = this.getActiveServers();

    // Connect to all active servers in parallel
    const connectionPromises = activeServers.map(async (server) => {
      const result = await this.connectToServer(server.id);
      results.set(server.id, result);
      return result;
    });

    await Promise.all(connectionPromises);
    
    // Dispatch initialization complete event
    this.dispatchConfigurationChangeEvent('server_updated', 'initialization_complete');
    
    return results;
  }

  /**
   * GitHub MCP Integration Methods
   */

  /**
   * Configure GitHub MCP service
   */
  setGitHubConfig(config: GitHubMCPConfig): void {
    this.githubConfig = config;
    if (config.enabled && config.personalAccessToken) {
      this.githubService = configureGitHubMCP(config.personalAccessToken);
    } else {
      this.githubService = null;
    }
  }

  /**
   * Get GitHub account context
   */
  async getGitHubAccountContext(username: string): Promise<MCPOperationResult<GitHubAccountContext>> {
    if (!this.githubConfig?.enabled || !this.githubService) {
      return {
        success: false,
        error: {
          code: 'GITHUB_NOT_CONFIGURED',
          message: 'GitHub MCP service not configured or enabled',
          timestamp: new Date()
        }
      };
    }

    try {
      return await this.githubService.getAccountContext(username);
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'GITHUB_ANALYSIS_ERROR',
          message: error instanceof Error ? error.message : 'Failed to analyze GitHub account',
          timestamp: new Date()
        }
      };
    }
  }

  /**
   * Get GitHub career insights for enhanced feedback
   */
  async getGitHubCareerInsights(
    username: string,
    targetRole: string,
    industry?: string
  ): Promise<MCPToolResult[]> {
    if (!this.githubConfig?.enabled || !this.githubService) {
      return [];
    }

    try {
      const contextResult = await this.githubService.getAccountContext(username);
      if (contextResult.success && contextResult.data) {
        return await this.githubService.searchCareerInsights(contextResult.data, targetRole, industry);
      }
    } catch (error) {
      console.error('Error getting GitHub career insights:', error);
    }

    return [];
  }

  /**
   * Format GitHub context for AI prompts
   */
  formatGitHubContextForPrompt(context: GitHubAccountContext): string {
    if (!this.githubService) return '';
    return this.githubService.formatAccountContextForPrompt(context);
  }

  /**
   * Enhanced knowledge aggregation including GitHub insights
   */
  async getEnhancedKnowledgeForPrompt(
    resumeContent: string,
    targetRole: string,
    industry: string,
    githubUsername?: string
  ): Promise<string> {
    let enhancedKnowledge = '';

    // Get traditional MCP knowledge
    const industryResults = await this.searchIndustryData(`${targetRole} ${industry}`, industry);
    const roleResults = await this.getRoleInsights(targetRole, resumeContent);
    const resumeResults = await this.getResumeOptimization(resumeContent, targetRole, industry);

    const allResults = [...industryResults, ...roleResults, ...resumeResults];
    if (allResults.length > 0) {
      enhancedKnowledge += this.formatKnowledgeForPrompt(allResults, 'Career Enhancement');
      enhancedKnowledge += '\n\n';
    }

    // Get GitHub insights if available
    if (githubUsername && this.githubConfig?.enabled) {
      try {
        const githubContextResult = await this.getGitHubAccountContext(githubUsername);
        if (githubContextResult.success && githubContextResult.data) {
          enhancedKnowledge += '## GitHub Account Intelligence:\n\n';
          enhancedKnowledge += this.formatGitHubContextForPrompt(githubContextResult.data);
          enhancedKnowledge += '\n\n';

          // Get GitHub-specific career insights
          const githubInsights = await this.getGitHubCareerInsights(githubUsername, targetRole, industry);
          if (githubInsights.length > 0) {
            enhancedKnowledge += '## GitHub Career Insights:\n\n';
            githubInsights.forEach((insight, index) => {
              enhancedKnowledge += `### ${insight.source}:\n${insight.content}\n\n`;
            });
          }
        }
      } catch (error) {
        console.error('Error integrating GitHub insights:', error);
        enhancedKnowledge += '## GitHub Analysis:\nNote: GitHub account analysis encountered an error. Proceeding with standard analysis.\n\n';
      }
    }

    return enhancedKnowledge;
  }

  /**
   * Check if GitHub MCP is enabled and configured
   */
  isGitHubEnabled(): boolean {
    return !!(this.githubConfig?.enabled && this.githubConfig.personalAccessToken);
  }

  /**
   * Get GitHub configuration
   */
  getGitHubConfig(): GitHubMCPConfig | null {
    return this.githubConfig;
  }
}

// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

// Default configuration - can be overridden by environment variables
const defaultMCPConfig: MCPConfig = {
  knowledgeBases: [
    {
      id: 'industry-insights',
      name: 'Industry Insights',
      description: 'Industry-specific career and skill data',
      url: process.env.VITE_MCP_INDUSTRY_SERVER || '',
      isActive: !isBrowser && !!process.env.VITE_MCP_INDUSTRY_SERVER,
      type: 'industry'
    },
    {
      id: 'role-analyzer',
      name: 'Role Analyzer',
      description: 'Job role and skill requirements analysis',
      url: process.env.VITE_MCP_ROLE_SERVER || '',
      isActive: !isBrowser && !!process.env.VITE_MCP_ROLE_SERVER,
      type: 'role'
    },
    {
      id: 'company-intel',
      name: 'Company Intelligence',
      description: 'Company culture and requirements data',
      url: process.env.VITE_MCP_COMPANY_SERVER || '',
      isActive: !isBrowser && !!process.env.VITE_MCP_COMPANY_SERVER,
      type: 'company'
    }
  ],
  enabledTools: ['search_knowledge', 'analyze_role', 'get_company_info', 'optimize_resume']
};

// Singleton instance
export const mcpService = new MCPService(defaultMCPConfig);

// Export helper functions for easier usage
export const initializeMCP = () => mcpService.initialize();
export const searchIndustryData = (query: string, industryType: string) => 
  mcpService.searchIndustryData(query, industryType);
export const getRoleInsights = (jobTitle: string, jobDescription: string) => 
  mcpService.getRoleInsights(jobTitle, jobDescription);
export const getCompanyContext = (companyName: string) => 
  mcpService.getCompanyContext(companyName);
export const getResumeOptimization = (resumeContent: string, targetRole: string, industry: string) => 
  mcpService.getResumeOptimization(resumeContent, targetRole, industry);
export const formatKnowledgeForPrompt = (results: MCPToolResult[], context: string) => 
  mcpService.formatKnowledgeForPrompt(results, context);
export const getAvailableKnowledgeBases = () => 
  mcpService.getAvailableKnowledgeBases();
export const isMCPEnabled = () => 
  mcpService.isEnabled();

// Export feedback enhancement functions
export const searchFeedbackEnhancements = (query: MCPFeedbackSearchQuery) =>
  mcpService.searchFeedbackEnhancements(query);
export const formatFeedbackEnhancementsForPrompt = (enhancements: MCPFeedbackEnhancement[], feedbackText: string) =>
  mcpService.formatFeedbackEnhancementsForPrompt(enhancements, feedbackText);

// Export dynamic server management functions
export const addMCPServer = (serverConfig: MCPServerConfiguration) =>
  mcpService.addServer(serverConfig);
export const updateMCPServer = (serverId: string, updates: Partial<MCPServerConfiguration>) =>
  mcpService.updateServer(serverId, updates);
export const removeMCPServer = (serverId: string) =>
  mcpService.removeServer(serverId);
export const connectToMCPServer = (serverId: string) =>
  mcpService.connectToServer(serverId);
export const disconnectFromMCPServer = (serverId: string) =>
  mcpService.disconnectFromServer(serverId);
export const testMCPServerConnection = (serverId: string) =>
  mcpService.testServerConnection(serverId);
export const getAllMCPServers = () =>
  mcpService.getAllServers();
export const getMCPServer = (serverId: string) =>
  mcpService.getServer(serverId);
export const getMCPConnectionStatus = (serverId: string) =>
  mcpService.getConnectionStatus(serverId);
export const getAllMCPConnectionStatuses = () =>
  mcpService.getAllConnectionStatuses();
export const getMCPServerHealth = (serverId: string) =>
  mcpService.getServerHealth(serverId);
export const getAllMCPServerHealth = () =>
  mcpService.getAllServerHealth();
export const performMCPHealthChecks = () =>
  mcpService.performHealthChecks();
export const getMCPServersByType = (type: MCPServerConfiguration['type']) =>
  mcpService.getServersByType(type);
export const getActiveMCPServers = () =>
  mcpService.getActiveServers();
export const getConnectedMCPServers = () =>
  mcpService.getConnectedServers();
export const loadMCPServersFromConfig = (servers: MCPServerConfiguration[]) =>
  mcpService.loadServersFromConfig(servers);
export const initializeActiveMCPConnections = () =>
  mcpService.initializeActiveConnections();

// Export GitHub MCP integration functions
export const setGitHubMCPConfig = (config: GitHubMCPConfig) =>
  mcpService.setGitHubConfig(config);
export const getGitHubAccountContext = (username: string) =>
  mcpService.getGitHubAccountContext(username);
export const getGitHubCareerInsights = (username: string, targetRole: string, industry?: string) =>
  mcpService.getGitHubCareerInsights(username, targetRole, industry);
export const formatGitHubContextForPrompt = (context: GitHubAccountContext) =>
  mcpService.formatGitHubContextForPrompt(context);
export const getEnhancedKnowledgeForPrompt = (
  resumeContent: string, 
  targetRole: string, 
  industry: string, 
  githubUsername?: string
) => mcpService.getEnhancedKnowledgeForPrompt(resumeContent, targetRole, industry, githubUsername);
export const isGitHubMCPEnabled = () =>
  mcpService.isGitHubEnabled();
export const getGitHubMCPConfig = () =>
  mcpService.getGitHubConfig();

export default mcpService;