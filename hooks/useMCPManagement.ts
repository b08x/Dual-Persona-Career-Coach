import { useState, useEffect, useCallback, useRef } from 'react';
import type {
  MCPServerConfiguration,
  MCPConnectionStatus,
  MCPServerHealth,
  MCPConnectionMetrics,
  MCPServerTemplate,
  MCPError,
  MCPOperationResult,
  MCPBulkOperation,
  MCPStorageConfig,
  MCPStatusEvent,
  MCPFormValidationResult,
  MCPFormValidationError,
  UseMCPManagementReturn
} from '../types';

// Storage key for localStorage
const MCP_STORAGE_KEY = 'mcp-server-config';
const MCP_STORAGE_VERSION = '1.0.0';

// Default timeout configurations
const DEFAULT_TIMEOUT = 10000; // 10 seconds
const DEFAULT_RETRY_COUNT = 3;
const DEFAULT_RETRY_DELAY = 1000; // 1 second
const HEALTH_CHECK_INTERVAL = 30000; // 30 seconds

/**
 * Comprehensive MCP Server Management Hook
 * 
 * This hook provides complete functionality for managing MCP servers including:
 * - CRUD operations for server configurations
 * - Real-time connection status monitoring
 * - Health checks and performance metrics
 * - Template management
 * - Configuration persistence
 * - Bulk operations
 * - Validation and error handling
 */
export const useMCPManagement = (): UseMCPManagementReturn => {
  // Core state
  const [servers, setServers] = useState<MCPServerConfiguration[]>([]);
  const [serverStatuses, setServerStatuses] = useState<Map<string, MCPConnectionStatus>>(new Map());
  const [serverHealth, setServerHealth] = useState<Map<string, MCPServerHealth>>(new Map());
  const [serverMetrics, setServerMetrics] = useState<Map<string, MCPConnectionMetrics>>(new Map());
  const [templates, setTemplates] = useState<MCPServerTemplate[]>([]);
  const [popularTemplates, setPopularTemplates] = useState<MCPServerTemplate[]>([]);

  // UI state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<MCPError | null>(null);

  // Event handling
  const eventCallbacks = useRef<Set<(event: MCPStatusEvent) => void>>(new Set());
  const healthCheckIntervals = useRef<Map<string, NodeJS.Timeout>>(new Map());

  /**
   * Emit status events to all subscribers
   */
  const emitEvent = useCallback((event: MCPStatusEvent) => {
    eventCallbacks.current.forEach(callback => {
      try {
        callback(event);
      } catch (err) {
        console.error('Error in MCP event callback:', err);
      }
    });
  }, []);

  /**
   * Create a standardized error object
   */
  const createError = useCallback((code: string, message: string, details?: Record<string, any>): MCPError => ({
    code,
    message,
    details,
    timestamp: new Date()
  }), []);

  /**
   * Create a successful operation result
   */
  const createSuccessResult = useCallback(<T>(data?: T): MCPOperationResult<T> => ({
    success: true,
    data
  }), []);

  /**
   * Create a failed operation result
   */
  const createErrorResult = useCallback(<T>(error: MCPError): MCPOperationResult<T> => ({
    success: false,
    error
  }), []);

  /**
   * Load configuration from localStorage
   */
  const loadStoredConfig = useCallback((): MCPStorageConfig => {
    try {
      const stored = localStorage.getItem(MCP_STORAGE_KEY);
      if (stored) {
        const config = JSON.parse(stored);
        
        // Validate version and migrate if necessary
        if (config.version !== MCP_STORAGE_VERSION) {
          // Here you would implement migration logic for different versions
          console.warn('MCP configuration version mismatch, using defaults');
          return getDefaultConfig();
        }

        return {
          ...config,
          servers: config.servers.map((server: any) => ({
            ...server,
            createdAt: new Date(server.createdAt),
            updatedAt: new Date(server.updatedAt)
          }))
        };
      }
    } catch (err) {
      console.error('Failed to load MCP configuration:', err);
      setError(createError('LOAD_CONFIG_ERROR', 'Failed to load stored configuration'));
    }
    
    return getDefaultConfig();
  }, [createError]);

  /**
   * Get default configuration
   */
  const getDefaultConfig = useCallback((): MCPStorageConfig => ({
    version: MCP_STORAGE_VERSION,
    servers: [],
    templates: getBuiltInTemplates(),
    migrations: []
  }), []);

  /**
   * Save configuration to localStorage
   */
  const saveConfig = useCallback(async (config: MCPStorageConfig): Promise<void> => {
    try {
      const serializedConfig = {
        ...config,
        servers: config.servers.map(server => ({
          ...server,
          createdAt: server.createdAt.toISOString(),
          updatedAt: server.updatedAt.toISOString()
        }))
      };
      
      localStorage.setItem(MCP_STORAGE_KEY, JSON.stringify(serializedConfig));
    } catch (err) {
      console.error('Failed to save MCP configuration:', err);
      throw createError('SAVE_CONFIG_ERROR', 'Failed to save configuration to storage');
    }
  }, [createError]);

  /**
   * Initialize metrics for a server
   */
  const initializeServerMetrics = useCallback((serverId: string): MCPConnectionMetrics => ({
    serverId,
    totalConnections: 0,
    successfulConnections: 0,
    failedConnections: 0,
    averageResponseTime: 0,
    uptime: 0
  }), []);

  /**
   * Update connection metrics
   */
  const updateMetrics = useCallback((serverId: string, isSuccess: boolean, responseTime?: number) => {
    setServerMetrics(prev => {
      const current = prev.get(serverId) || initializeServerMetrics(serverId);
      const updated: MCPConnectionMetrics = {
        ...current,
        totalConnections: current.totalConnections + 1,
        successfulConnections: current.successfulConnections + (isSuccess ? 1 : 0),
        failedConnections: current.failedConnections + (isSuccess ? 0 : 1),
        averageResponseTime: responseTime 
          ? (current.averageResponseTime + responseTime) / 2 
          : current.averageResponseTime
      };

      if (isSuccess) {
        updated.lastSuccessfulConnection = new Date();
      } else {
        updated.lastFailedConnection = new Date();
      }

      return new Map(prev.set(serverId, updated));
    });
  }, [initializeServerMetrics]);

  /**
   * Test server connection
   */
  const testConnection = useCallback(async (id: string): Promise<MCPOperationResult<MCPServerHealth>> => {
    const server = servers.find(s => s.id === id);
    if (!server) {
      return createErrorResult(createError('SERVER_NOT_FOUND', `Server with ID ${id} not found`));
    }

    const startTime = Date.now();

    try {
      // Update status to connecting
      setServerStatuses(prev => new Map(prev.set(id, {
        id,
        status: 'connecting'
      })));

      emitEvent({
        type: 'connection',
        serverId: id,
        timestamp: new Date()
      });

      // Simulate connection test - in real implementation, use actual MCP connection
      const mockDelay = Math.random() * 2000 + 500; // 500ms - 2.5s
      await new Promise(resolve => setTimeout(resolve, mockDelay));

      const responseTime = Date.now() - startTime;
      const isSuccess = Math.random() > 0.2; // 80% success rate for demo

      if (isSuccess) {
        const health: MCPServerHealth = {
          isHealthy: true,
          responseTime,
          lastChecked: new Date(),
          version: '1.0.0',
          capabilities: ['search_knowledge', 'analyze_role', 'get_company_info']
        };

        setServerHealth(prev => new Map(prev.set(id, health)));
        setServerStatuses(prev => new Map(prev.set(id, {
          id,
          status: 'connected',
          lastConnected: new Date(),
          latency: responseTime
        })));

        updateMetrics(id, true, responseTime);

        emitEvent({
          type: 'connection',
          serverId: id,
          timestamp: new Date(),
          data: { responseTime, health }
        });

        return createSuccessResult(health);
      } else {
        const errorMsg = 'Connection timeout';
        setServerStatuses(prev => new Map(prev.set(id, {
          id,
          status: 'error',
          error: errorMsg
        })));

        updateMetrics(id, false);

        emitEvent({
          type: 'error',
          serverId: id,
          timestamp: new Date(),
          data: { error: errorMsg }
        });

        return createErrorResult(createError('CONNECTION_FAILED', errorMsg));
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown connection error';
      
      setServerStatuses(prev => new Map(prev.set(id, {
        id,
        status: 'error',
        error: errorMsg
      })));

      updateMetrics(id, false);

      emitEvent({
        type: 'error',
        serverId: id,
        timestamp: new Date(),
        data: { error: errorMsg }
      });

      return createErrorResult(createError('CONNECTION_ERROR', errorMsg));
    }
  }, [servers, createErrorResult, createError, createSuccessResult, emitEvent, updateMetrics]);

  /**
   * Start health check monitoring for a server
   */
  const startHealthChecking = useCallback((serverId: string) => {
    // Clear existing interval if any
    const existingInterval = healthCheckIntervals.current.get(serverId);
    if (existingInterval) {
      clearInterval(existingInterval);
    }

    const interval = setInterval(async () => {
      const server = servers.find(s => s.id === serverId);
      if (server && server.isActive) {
        await testConnection(serverId);
        
        emitEvent({
          type: 'health_check',
          serverId,
          timestamp: new Date()
        });
      }
    }, HEALTH_CHECK_INTERVAL);

    healthCheckIntervals.current.set(serverId, interval);
  }, [servers, testConnection, emitEvent]);

  /**
   * Stop health check monitoring for a server
   */
  const stopHealthChecking = useCallback((serverId: string) => {
    const interval = healthCheckIntervals.current.get(serverId);
    if (interval) {
      clearInterval(interval);
      healthCheckIntervals.current.delete(serverId);
    }
  }, []);

  /**
   * Validate server configuration
   */
  const validateServerConfig = useCallback((config: Partial<MCPServerConfiguration>): MCPFormValidationResult => {
    const errors: MCPFormValidationError[] = [];
    const warnings: MCPFormValidationError[] = [];

    // Required field validation
    if (!config.name?.trim()) {
      errors.push({
        field: 'name',
        message: 'Server name is required',
        code: 'REQUIRED_FIELD'
      });
    } else if (config.name.length < 2) {
      errors.push({
        field: 'name',
        message: 'Server name must be at least 2 characters',
        code: 'MIN_LENGTH'
      });
    }

    if (!config.description?.trim()) {
      warnings.push({
        field: 'description',
        message: 'Adding a description helps identify the server purpose',
        code: 'RECOMMENDED_FIELD'
      });
    }

    if (!config.url?.trim()) {
      errors.push({
        field: 'url',
        message: 'Server URL is required',
        code: 'REQUIRED_FIELD'
      });
    } else {
      // Basic URL validation
      try {
        new URL(config.url);
      } catch {
        errors.push({
          field: 'url',
          message: 'Please enter a valid URL',
          code: 'INVALID_URL'
        });
      }
    }

    if (!config.type) {
      errors.push({
        field: 'type',
        message: 'Server type is required',
        code: 'REQUIRED_FIELD'
      });
    }

    // Check for duplicate names (excluding current server if editing)
    const existingServer = servers.find(s => 
      s.name.toLowerCase() === config.name?.toLowerCase() && 
      s.id !== config.id
    );
    if (existingServer) {
      errors.push({
        field: 'name',
        message: 'A server with this name already exists',
        code: 'DUPLICATE_NAME'
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings: warnings.length > 0 ? warnings : undefined
    };
  }, [servers]);

  /**
   * Validate URL accessibility
   */
  const validateUrl = useCallback(async (url: string): Promise<MCPOperationResult<boolean>> => {
    try {
      // Basic URL format validation
      new URL(url);
      
      // In a real implementation, you might want to do a HEAD request
      // For now, we'll simulate URL validation
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const isValid = Math.random() > 0.1; // 90% success rate for demo
      
      if (isValid) {
        return createSuccessResult(true);
      } else {
        return createErrorResult(createError('URL_UNREACHABLE', 'URL is not reachable'));
      }
    } catch (err) {
      return createErrorResult(createError('INVALID_URL', 'Invalid URL format'));
    }
  }, [createSuccessResult, createErrorResult, createError]);

  /**
   * Add a new server
   */
  const addServer = useCallback(async (
    config: Omit<MCPServerConfiguration, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<MCPOperationResult<MCPServerConfiguration>> => {
    try {
      setIsSaving(true);
      setError(null);

      // Validate configuration
      const validation = validateServerConfig(config);
      if (!validation.isValid) {
        return createErrorResult(createError(
          'VALIDATION_ERROR',
          'Server configuration is invalid',
          { errors: validation.errors }
        ));
      }

      const newServer: MCPServerConfiguration = {
        ...config,
        id: `server-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      setServers(prev => [...prev, newServer]);
      
      // Initialize connection status and metrics
      setServerStatuses(prev => new Map(prev.set(newServer.id, {
        id: newServer.id,
        status: 'disconnected'
      })));
      
      setServerMetrics(prev => new Map(prev.set(newServer.id, initializeServerMetrics(newServer.id))));

      // Start health checking if server is active
      if (newServer.isActive) {
        startHealthChecking(newServer.id);
        // Test initial connection
        setTimeout(() => testConnection(newServer.id), 100);
      }

      // Save to storage
      const currentConfig = loadStoredConfig();
      await saveConfig({
        ...currentConfig,
        servers: [...currentConfig.servers, newServer]
      });

      emitEvent({
        type: 'connection',
        serverId: newServer.id,
        timestamp: new Date(),
        data: { action: 'server_added' }
      });

      return createSuccessResult(newServer);
    } catch (err) {
      const error = (err as any)?.code ? err as MCPError : createError(
        'ADD_SERVER_ERROR',
        err instanceof Error ? err.message : 'Failed to add server'
      );
      setError(error);
      return createErrorResult(error);
    } finally {
      setIsSaving(false);
    }
  }, [
    validateServerConfig,
    createErrorResult,
    createError,
    initializeServerMetrics,
    startHealthChecking,
    testConnection,
    loadStoredConfig,
    saveConfig,
    emitEvent,
    createSuccessResult
  ]);

  /**
   * Update an existing server
   */
  const updateServer = useCallback(async (
    id: string,
    updates: Partial<MCPServerConfiguration>
  ): Promise<MCPOperationResult<MCPServerConfiguration>> => {
    try {
      setIsSaving(true);
      setError(null);

      const existingServer = servers.find(s => s.id === id);
      if (!existingServer) {
        return createErrorResult(createError('SERVER_NOT_FOUND', `Server with ID ${id} not found`));
      }

      const updatedServerData = { ...existingServer, ...updates, id, updatedAt: new Date() };

      // Validate updated configuration
      const validation = validateServerConfig(updatedServerData);
      if (!validation.isValid) {
        return createErrorResult(createError(
          'VALIDATION_ERROR',
          'Server configuration is invalid',
          { errors: validation.errors }
        ));
      }

      setServers(prev => prev.map(s => s.id === id ? updatedServerData : s));

      // Handle activation/deactivation
      const wasActive = existingServer.isActive;
      const isNowActive = updatedServerData.isActive;

      if (!wasActive && isNowActive) {
        // Server was activated - start health checking and test connection
        startHealthChecking(id);
        setTimeout(() => testConnection(id), 100);
      } else if (wasActive && !isNowActive) {
        // Server was deactivated - stop health checking and disconnect
        stopHealthChecking(id);
        setServerStatuses(prev => new Map(prev.set(id, {
          id,
          status: 'disconnected'
        })));
        
        emitEvent({
          type: 'disconnection',
          serverId: id,
          timestamp: new Date()
        });
      }

      // Save to storage
      const currentConfig = loadStoredConfig();
      await saveConfig({
        ...currentConfig,
        servers: currentConfig.servers.map(s => s.id === id ? updatedServerData : s)
      });

      emitEvent({
        type: 'connection',
        serverId: id,
        timestamp: new Date(),
        data: { action: 'server_updated' }
      });

      return createSuccessResult(updatedServerData);
    } catch (err) {
      const error = (err as any)?.code ? err as MCPError : createError(
        'UPDATE_SERVER_ERROR',
        err instanceof Error ? err.message : 'Failed to update server'
      );
      setError(error);
      return createErrorResult(error);
    } finally {
      setIsSaving(false);
    }
  }, [
    servers,
    createErrorResult,
    createError,
    validateServerConfig,
    startHealthChecking,
    testConnection,
    stopHealthChecking,
    emitEvent,
    loadStoredConfig,
    saveConfig,
    createSuccessResult
  ]);

  /**
   * Delete a server
   */
  const deleteServer = useCallback(async (id: string): Promise<MCPOperationResult<void>> => {
    try {
      setIsSaving(true);
      setError(null);

      const server = servers.find(s => s.id === id);
      if (!server) {
        return createErrorResult(createError('SERVER_NOT_FOUND', `Server with ID ${id} not found`));
      }

      // Stop health checking
      stopHealthChecking(id);

      // Remove from all state
      setServers(prev => prev.filter(s => s.id !== id));
      setServerStatuses(prev => {
        const updated = new Map(prev);
        updated.delete(id);
        return updated;
      });
      setServerHealth(prev => {
        const updated = new Map(prev);
        updated.delete(id);
        return updated;
      });
      setServerMetrics(prev => {
        const updated = new Map(prev);
        updated.delete(id);
        return updated;
      });

      // Save to storage
      const currentConfig = loadStoredConfig();
      await saveConfig({
        ...currentConfig,
        servers: currentConfig.servers.filter(s => s.id !== id)
      });

      emitEvent({
        type: 'disconnection',
        serverId: id,
        timestamp: new Date(),
        data: { action: 'server_deleted' }
      });

      return createSuccessResult(undefined);
    } catch (err) {
      const error = (err as any)?.code ? err as MCPError : createError(
        'DELETE_SERVER_ERROR',
        err instanceof Error ? err.message : 'Failed to delete server'
      );
      setError(error);
      return createErrorResult(error);
    } finally {
      setIsSaving(false);
    }
  }, [
    servers,
    stopHealthChecking,
    loadStoredConfig,
    saveConfig,
    emitEvent,
    createErrorResult,
    createError,
    createSuccessResult
  ]);

  /**
   * Duplicate a server
   */
  const duplicateServer = useCallback(async (id: string): Promise<MCPOperationResult<MCPServerConfiguration>> => {
    const originalServer = servers.find(s => s.id === id);
    if (!originalServer) {
      return createErrorResult(createError('SERVER_NOT_FOUND', `Server with ID ${id} not found`));
    }

    const duplicatedConfig = {
      ...originalServer,
      name: `${originalServer.name} (Copy)`,
      isActive: false // Start duplicated servers as inactive
    };

    // Remove fields that should not be duplicated
    const { id: _, createdAt, updatedAt, ...configToDuplicate } = duplicatedConfig;

    return addServer(configToDuplicate);
  }, [servers, createErrorResult, createError, addServer]);

  /**
   * Connect to a server
   */
  const connectServer = useCallback(async (id: string): Promise<MCPOperationResult<void>> => {
    const result = await testConnection(id);
    if (result.success) {
      startHealthChecking(id);
      return createSuccessResult(undefined);
    }
    return createErrorResult(result.error!);
  }, [testConnection, startHealthChecking, createSuccessResult, createErrorResult]);

  /**
   * Disconnect from a server
   */
  const disconnectServer = useCallback(async (id: string): Promise<MCPOperationResult<void>> => {
    stopHealthChecking(id);
    
    setServerStatuses(prev => new Map(prev.set(id, {
      id,
      status: 'disconnected'
    })));

    emitEvent({
      type: 'disconnection',
      serverId: id,
      timestamp: new Date()
    });

    return createSuccessResult(undefined);
  }, [stopHealthChecking, emitEvent, createSuccessResult]);

  /**
   * Perform bulk operations on multiple servers
   */
  const bulkOperation = useCallback(async (operation: MCPBulkOperation): Promise<MCPOperationResult<void>> => {
    try {
      setIsSaving(true);
      setError(null);

      const { operation: op, serverIds } = operation;
      const results: Array<{ id: string; success: boolean; error?: string }> = [];

      for (const serverId of serverIds) {
        try {
          switch (op) {
            case 'enable':
              await updateServer(serverId, { isActive: true });
              results.push({ id: serverId, success: true });
              break;
            case 'disable':
              await updateServer(serverId, { isActive: false });
              results.push({ id: serverId, success: true });
              break;
            case 'test':
              await testConnection(serverId);
              results.push({ id: serverId, success: true });
              break;
            case 'delete':
              await deleteServer(serverId);
              results.push({ id: serverId, success: true });
              break;
            default:
              results.push({ id: serverId, success: false, error: 'Unknown operation' });
          }
        } catch (err) {
          results.push({ 
            id: serverId, 
            success: false, 
            error: err instanceof Error ? err.message : 'Operation failed'
          });
        }
      }

      const failedOperations = results.filter(r => !r.success);
      if (failedOperations.length > 0) {
        return createErrorResult(createError(
          'BULK_OPERATION_PARTIAL_FAILURE',
          `${failedOperations.length} operations failed`,
          { failures: failedOperations }
        ));
      }

      return createSuccessResult(undefined);
    } catch (err) {
      const error = (err as any)?.code ? err as MCPError : createError(
        'BULK_OPERATION_ERROR',
        err instanceof Error ? err.message : 'Bulk operation failed'
      );
      setError(error);
      return createErrorResult(error);
    } finally {
      setIsSaving(false);
    }
  }, [updateServer, testConnection, deleteServer, createErrorResult, createError, createSuccessResult]);

  /**
   * Export current configuration
   */
  const exportConfig = useCallback(async (): Promise<MCPOperationResult<MCPStorageConfig>> => {
    try {
      const config = loadStoredConfig();
      config.lastBackup = new Date();
      return createSuccessResult(config);
    } catch (err) {
      return createErrorResult(createError(
        'EXPORT_ERROR',
        err instanceof Error ? err.message : 'Failed to export configuration'
      ));
    }
  }, [loadStoredConfig, createSuccessResult, createErrorResult, createError]);

  /**
   * Import configuration
   */
  const importConfig = useCallback(async (config: MCPStorageConfig): Promise<MCPOperationResult<void>> => {
    try {
      setIsSaving(true);
      setError(null);

      // Validate imported configuration
      if (!config.version || !Array.isArray(config.servers)) {
        return createErrorResult(createError('INVALID_CONFIG', 'Invalid configuration format'));
      }

      // Clear existing health check intervals
      healthCheckIntervals.current.forEach(interval => clearInterval(interval));
      healthCheckIntervals.current.clear();

      // Update state with imported data
      setServers(config.servers);
      setTemplates(config.templates || getBuiltInTemplates());

      // Initialize statuses and metrics for imported servers
      const newStatuses = new Map<string, MCPConnectionStatus>();
      const newMetrics = new Map<string, MCPConnectionMetrics>();

      config.servers.forEach(server => {
        newStatuses.set(server.id, {
          id: server.id,
          status: 'disconnected'
        });
        newMetrics.set(server.id, initializeServerMetrics(server.id));

        // Start health checking for active servers
        if (server.isActive) {
          startHealthChecking(server.id);
        }
      });

      setServerStatuses(newStatuses);
      setServerMetrics(newMetrics);
      setServerHealth(new Map());

      // Save imported configuration
      await saveConfig(config);

      emitEvent({
        type: 'connection',
        serverId: 'all',
        timestamp: new Date(),
        data: { action: 'config_imported', serverCount: config.servers.length }
      });

      return createSuccessResult(undefined);
    } catch (err) {
      const error = (err as any)?.code ? err as MCPError : createError(
        'IMPORT_ERROR',
        err instanceof Error ? err.message : 'Failed to import configuration'
      );
      setError(error);
      return createErrorResult(error);
    } finally {
      setIsSaving(false);
    }
  }, [
    createErrorResult,
    createError,
    getBuiltInTemplates,
    initializeServerMetrics,
    startHealthChecking,
    saveConfig,
    emitEvent,
    createSuccessResult
  ]);

  /**
   * Reset configuration to defaults
   */
  const resetConfig = useCallback(async (): Promise<MCPOperationResult<void>> => {
    try {
      setIsSaving(true);
      setError(null);

      // Clear all health check intervals
      healthCheckIntervals.current.forEach(interval => clearInterval(interval));
      healthCheckIntervals.current.clear();

      // Reset to default state
      setServers([]);
      setServerStatuses(new Map());
      setServerHealth(new Map());
      setServerMetrics(new Map());
      setTemplates(getBuiltInTemplates());

      // Clear storage
      localStorage.removeItem(MCP_STORAGE_KEY);

      emitEvent({
        type: 'connection',
        serverId: 'all',
        timestamp: new Date(),
        data: { action: 'config_reset' }
      });

      return createSuccessResult(undefined);
    } catch (err) {
      const error = (err as any)?.code ? err as MCPError : createError(
        'RESET_ERROR',
        err instanceof Error ? err.message : 'Failed to reset configuration'
      );
      setError(error);
      return createErrorResult(error);
    } finally {
      setIsSaving(false);
    }
  }, [getBuiltInTemplates, emitEvent, createSuccessResult, createErrorResult, createError]);

  /**
   * Load server templates
   */
  const loadTemplates = useCallback(async (): Promise<MCPOperationResult<MCPServerTemplate[]>> => {
    try {
      const builtInTemplates = getBuiltInTemplates();
      setTemplates(builtInTemplates);
      setPopularTemplates(builtInTemplates.filter(t => t.isPopular));
      return createSuccessResult(builtInTemplates);
    } catch (err) {
      return createErrorResult(createError(
        'LOAD_TEMPLATES_ERROR',
        err instanceof Error ? err.message : 'Failed to load templates'
      ));
    }
  }, [getBuiltInTemplates, createSuccessResult, createErrorResult, createError]);

  /**
   * Create server from template
   */
  const createFromTemplate = useCallback(async (
    templateId: string,
    customData?: Partial<MCPServerConfiguration>
  ): Promise<MCPOperationResult<MCPServerConfiguration>> => {
    const template = templates.find(t => t.id === templateId);
    if (!template) {
      return createErrorResult(createError('TEMPLATE_NOT_FOUND', `Template with ID ${templateId} not found`));
    }

    const serverConfig = {
      name: customData?.name || template.name,
      description: customData?.description || template.description,
      url: customData?.url || template.url,
      type: customData?.type || template.type,
      isActive: customData?.isActive ?? false,
      timeout: DEFAULT_TIMEOUT,
      retryCount: DEFAULT_RETRY_COUNT,
      retryDelay: DEFAULT_RETRY_DELAY,
      ...customData
    };

    return addServer(serverConfig);
  }, [templates, createErrorResult, createError, addServer]);

  /**
   * Subscribe to status events
   */
  const subscribeToEvents = useCallback((callback: (event: MCPStatusEvent) => void): (() => void) => {
    eventCallbacks.current.add(callback);
    
    // Return unsubscribe function
    return () => {
      eventCallbacks.current.delete(callback);
    };
  }, []);

  /**
   * Load initial configuration
   */
  useEffect(() => {
    const initializeConfiguration = async () => {
      try {
        setIsLoading(true);
        setError(null);

        const config = loadStoredConfig();
        setServers(config.servers);
        setTemplates(config.templates || getBuiltInTemplates());
        setPopularTemplates((config.templates || getBuiltInTemplates()).filter(t => t.isPopular));

        // Initialize connection statuses and metrics
        const initialStatuses = new Map<string, MCPConnectionStatus>();
        const initialMetrics = new Map<string, MCPConnectionMetrics>();

        config.servers.forEach(server => {
          initialStatuses.set(server.id, {
            id: server.id,
            status: 'disconnected'
          });
          initialMetrics.set(server.id, initializeServerMetrics(server.id));

          // Start health checking for active servers
          if (server.isActive) {
            setTimeout(() => {
              startHealthChecking(server.id);
              testConnection(server.id);
            }, 100);
          }
        });

        setServerStatuses(initialStatuses);
        setServerMetrics(initialMetrics);
      } catch (err) {
        console.error('Failed to initialize MCP management:', err);
        setError(createError(
          'INITIALIZATION_ERROR',
          err instanceof Error ? err.message : 'Failed to initialize MCP management'
        ));
      } finally {
        setIsLoading(false);
      }
    };

    initializeConfiguration();

    // Cleanup on unmount
    return () => {
      healthCheckIntervals.current.forEach(interval => clearInterval(interval));
      healthCheckIntervals.current.clear();
    };
  }, [
    loadStoredConfig,
    getBuiltInTemplates,
    initializeServerMetrics,
    startHealthChecking,
    testConnection,
    createError
  ]);

  return {
    // State
    servers,
    serverStatuses,
    serverHealth,
    serverMetrics,
    templates,
    popularTemplates,
    isLoading,
    isSaving,
    error,

    // CRUD operations
    addServer,
    updateServer,
    deleteServer,
    duplicateServer,

    // Connection management
    testConnection,
    connectServer,
    disconnectServer,

    // Bulk operations
    bulkOperation,

    // Configuration management
    exportConfig,
    importConfig,
    resetConfig,

    // Templates
    loadTemplates,
    createFromTemplate,

    // Validation
    validateServerConfig,
    validateUrl,

    // Event handling
    subscribeToEvents,

    // GitHub MCP integration - stub implementations for now
    githubConfig: undefined,
    setGitHubConfig: () => {},
    getGitHubAccountContext: () => Promise.resolve({ success: false, error: { code: 'NOT_IMPLEMENTED', message: 'GitHub MCP not implemented in this hook', timestamp: new Date() } })
  };
};

/**
 * Get built-in server templates
 */
function getBuiltInTemplates(): MCPServerTemplate[] {
  return [
    {
      id: 'linkedin-jobs',
      name: 'LinkedIn Jobs API',
      description: 'Access LinkedIn job postings and company information',
      url: 'mcp://linkedin-jobs.example.com',
      type: 'industry',
      category: 'Job Search',
      isPopular: true,
      requiredTools: ['search_jobs', 'get_company_info'],
      setupInstructions: 'Requires LinkedIn API credentials'
    },
    {
      id: 'glassdoor-insights',
      name: 'Glassdoor Company Insights',
      description: 'Company reviews, salary data, and interview insights',
      url: 'mcp://glassdoor.example.com',
      type: 'company',
      category: 'Company Research',
      isPopular: true,
      requiredTools: ['get_company_reviews', 'salary_data'],
      setupInstructions: 'Requires Glassdoor API access'
    },
    {
      id: 'skills-analyzer',
      name: 'Skills Market Analyzer',
      description: 'Analyze skill demand and career progression paths',
      url: 'mcp://skills-analyzer.example.com',
      type: 'role',
      category: 'Skill Analysis',
      isPopular: true,
      requiredTools: ['analyze_skills', 'career_paths'],
      setupInstructions: 'Configure with your target industry'
    },
    {
      id: 'resume-optimizer',
      name: 'Resume Optimization Engine',
      description: 'AI-powered resume optimization and ATS compatibility',
      url: 'mcp://resume-optimizer.example.com',
      type: 'custom',
      category: 'Resume Tools',
      isPopular: true,
      requiredTools: ['optimize_resume', 'ats_scan'],
      setupInstructions: 'No additional setup required'
    },
    {
      id: 'tech-trends',
      name: 'Technology Trends Monitor',
      description: 'Track emerging technologies and skill demands',
      url: 'mcp://tech-trends.example.com',
      type: 'industry',
      category: 'Technology',
      isPopular: false,
      requiredTools: ['track_trends', 'skill_demand'],
      setupInstructions: 'Configure technology categories of interest'
    }
  ];
}