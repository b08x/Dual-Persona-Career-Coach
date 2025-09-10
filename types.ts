export interface UserInput {
  projectDescription: string;
  jobTarget: string;
  currentResume: string;
  gitRepoUrl?: string;
}

export interface KeyExperience {
  rawTruth: string;
  corporateFraming: string;
  metaCommentary: string; // Steve's commentary
}

export interface CorporateNarrative {
  summary: string;
  keyExperienceBreakdown: KeyExperience[];
}

export interface StrategicAnalysis {
  oliversPerspective: string;
  stevesPerspective: string;
}

export interface GeneratedNarrative {
  corporateNarrative: CorporateNarrative;
  strategicAnalysis: StrategicAnalysis;
}

export interface ResumeFeedback {
  feedback: string[];
  strategicAnalysis: StrategicAnalysis;
}

export interface SelectedFeedbackItem {
  text: string;
  example: string;
  mcpEnhancements?: MCPFeedbackEnhancement[];
  mcpSearchState?: MCPSearchState;
}

// MCP Integration Types
export interface EnhancedUserInput extends UserInput {
  selectedKnowledgeBases?: string[];
  industryContext?: string;
  githubUsername?: string;
  enableGithubAccountAnalysis?: boolean;
}

export interface MCPKnowledgeBase {
  id: string;
  name: string;
  description: string;
  url: string;
  isActive: boolean;
  type: 'industry' | 'role' | 'company' | 'custom';
}

export interface MCPConfig {
  knowledgeBases: MCPKnowledgeBase[];
  enabledTools: string[];
}

export interface MCPToolCall {
  name: string;
  arguments: Record<string, any>;
}

export interface MCPToolResult {
  content: string;
  metadata?: Record<string, any>;
  source: string;
}

// Extended MCP Management Types
export interface MCPConnectionStatus {
  id: string;
  status: 'connected' | 'disconnected' | 'error' | 'connecting';
  lastConnected?: Date;
  error?: string;
  latency?: number;
}

export interface MCPServerTemplate {
  id: string;
  name: string;
  description: string;
  url: string;
  type: 'industry' | 'company' | 'role' | 'custom';
  category: string;
  isPopular: boolean;
  requiredTools: string[];
  setupInstructions?: string;
}

export interface MCPServerFormData {
  name: string;
  description: string;
  url: string;
  type: 'industry' | 'company' | 'role' | 'custom';
  isActive: boolean;
}

export interface MCPServerValidation {
  isValid: boolean;
  errors: {
    name?: string;
    description?: string;
    url?: string;
    type?: string;
  };
}

export interface MCPServerStats {
  totalServers: number;
  connectedServers: number;
  lastUpdated: Date;
}

export interface MCPBulkOperation {
  operation: 'enable' | 'disable' | 'delete' | 'test';
  serverIds: string[];
}

// Enhanced error handling types
export interface MCPError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: Date;
}

export interface MCPOperationResult<T = any> {
  success: boolean;
  data?: T;
  error?: MCPError;
}

// Server health and monitoring types
export interface MCPServerHealth {
  isHealthy: boolean;
  responseTime: number;
  lastChecked: Date;
  version?: string;
  capabilities?: string[];
}

export interface MCPServerConfiguration {
  id: string;
  name: string;
  description: string;
  url: string;
  type: 'industry' | 'company' | 'role' | 'custom';
  isActive: boolean;
  timeout?: number;
  retryCount?: number;
  retryDelay?: number;
  authentication?: {
    type: 'none' | 'basic' | 'bearer' | 'apikey';
    credentials?: Record<string, string>;
  };
  headers?: Record<string, string>;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

// Enhanced validation types with more comprehensive error handling
export interface MCPFormValidationError {
  field: string;
  message: string;
  code: string;
}

export interface MCPFormValidationResult {
  isValid: boolean;
  errors: MCPFormValidationError[];
  warnings?: MCPFormValidationError[];
}

// Configuration persistence and migration types
export interface MCPStorageConfig {
  version: string;
  servers: MCPServerConfiguration[];
  templates: MCPServerTemplate[];
  lastBackup?: Date;
  migrations?: string[];
}

export interface MCPMigration {
  version: string;
  description: string;
  up: (config: MCPStorageConfig) => MCPStorageConfig;
  down: (config: MCPStorageConfig) => MCPStorageConfig;
}

// Real-time status and events
export interface MCPStatusEvent {
  type: 'connection' | 'disconnection' | 'error' | 'health_check';
  serverId: string;
  timestamp: Date;
  data?: any;
}

export interface MCPConnectionMetrics {
  serverId: string;
  totalConnections: number;
  successfulConnections: number;
  failedConnections: number;
  averageResponseTime: number;
  uptime: number;
  lastSuccessfulConnection?: Date;
  lastFailedConnection?: Date;
}

// MCP Feedback Enhancement Types
export interface MCPFeedbackEnhancement {
  id: string;
  source: string;
  type: 'industry' | 'role' | 'company';
  title: string;
  content: string;
  relevanceScore?: number;
  selected: boolean;
}

export interface MCPSearchState {
  isSearching: boolean;
  hasSearched: boolean;
  error: string | null;
  searchQuery?: string;
}

export interface MCPFeedbackSearchQuery {
  feedbackText: string;
  jobTarget: string;
  industryContext?: string;
  companyName?: string;
}

export interface MCPFeedbackSearchResult {
  enhancements: MCPFeedbackEnhancement[];
  searchMetadata: {
    query: string;
    searchedKnowledgeBases: string[];
    timestamp: Date;
    totalResults: number;
  };
}

// Hook return types for better type safety
// GitHub MCP Integration Types (re-export from githubMCPService)
export interface GitHubAccountContext {
  user: {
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
  };
  repositories: Array<{
    id: number;
    name: string;
    full_name: string;
    description: string | null;
    language: string | null;
    created_at: string;
    updated_at: string;
    pushed_at: string;
    size: number;
    stargazers_count: number;
    forks_count: number;
    topics: string[];
    private: boolean;
  }>;
  languageStats: Record<string, number>;
  totalCommits: number;
  contributionPattern: {
    averageCommitsPerWeek: number;
    mostActiveMonth: string;
    consistencyScore: number;
    recentActivity: boolean;
  };
  skillEvolution: {
    primaryLanguages: string[];
    emergingLanguages: string[];
    technologyDiversity: number;
  };
  projectInsights: {
    totalProjects: number;
    activeProjects: number;
    averageProjectSize: number;
    collaborationLevel: number;
    topicDiversity: string[];
  };
}

export interface GitHubMCPConfig {
  personalAccessToken: string;
  enabled: boolean;
  rateLimit?: {
    enabled: boolean;
    requestsPerHour: number;
  };
  cache?: {
    enabled: boolean;
    ttlMinutes: number;
  };
}

export interface UseMCPManagementReturn {
  // Server management
  servers: MCPServerConfiguration[];
  serverStatuses: Map<string, MCPConnectionStatus>;
  serverHealth: Map<string, MCPServerHealth>;
  serverMetrics: Map<string, MCPConnectionMetrics>;
  
  // Templates and presets
  templates: MCPServerTemplate[];
  popularTemplates: MCPServerTemplate[];
  
  // State management
  isLoading: boolean;
  isSaving: boolean;
  error: MCPError | null;
  
  // CRUD operations
  addServer: (config: Omit<MCPServerConfiguration, 'id' | 'createdAt' | 'updatedAt'>) => Promise<MCPOperationResult<MCPServerConfiguration>>;
  updateServer: (id: string, updates: Partial<MCPServerConfiguration>) => Promise<MCPOperationResult<MCPServerConfiguration>>;
  deleteServer: (id: string) => Promise<MCPOperationResult<void>>;
  duplicateServer: (id: string) => Promise<MCPOperationResult<MCPServerConfiguration>>;
  
  // Connection management
  testConnection: (id: string) => Promise<MCPOperationResult<MCPServerHealth>>;
  connectServer: (id: string) => Promise<MCPOperationResult<void>>;
  disconnectServer: (id: string) => Promise<MCPOperationResult<void>>;
  
  // Bulk operations
  bulkOperation: (operation: MCPBulkOperation) => Promise<MCPOperationResult<void>>;
  
  // Configuration management
  exportConfig: () => Promise<MCPOperationResult<MCPStorageConfig>>;
  importConfig: (config: MCPStorageConfig) => Promise<MCPOperationResult<void>>;
  resetConfig: () => Promise<MCPOperationResult<void>>;
  
  // Templates
  loadTemplates: () => Promise<MCPOperationResult<MCPServerTemplate[]>>;
  createFromTemplate: (templateId: string, customData?: Partial<MCPServerConfiguration>) => Promise<MCPOperationResult<MCPServerConfiguration>>;
  
  // Validation
  validateServerConfig: (config: Partial<MCPServerConfiguration>) => MCPFormValidationResult;
  validateUrl: (url: string) => Promise<MCPOperationResult<boolean>>;
  
  // Event handling
  subscribeToEvents: (callback: (event: MCPStatusEvent) => void) => () => void;
  
  // GitHub MCP integration
  githubConfig?: GitHubMCPConfig;
  setGitHubConfig: (config: GitHubMCPConfig) => void;
  getGitHubAccountContext: (username: string) => Promise<MCPOperationResult<GitHubAccountContext>>;
}
