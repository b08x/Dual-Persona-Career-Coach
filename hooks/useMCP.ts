import { useState, useEffect, useCallback } from 'react';
import type { MCPConfig, MCPKnowledgeBase } from '../types';
import { mcpService, initializeMCP, getAvailableKnowledgeBases, isMCPEnabled } from '../services/mcpService';

interface UseMCPReturn {
  isEnabled: boolean;
  isInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  knowledgeBases: MCPKnowledgeBase[];
  initMCP: () => Promise<void>;
  updateConfig: (config: MCPConfig) => void;
}

export const useMCP = (): UseMCPReturn => {
  const [isEnabled, setIsEnabled] = useState(false);
  const [isInitialized, setIsInitialized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [knowledgeBases, setKnowledgeBases] = useState<MCPKnowledgeBase[]>([]);

  // Check if MCP is enabled and update state
  const updateMCPState = useCallback(() => {
    const enabled = isMCPEnabled();
    setIsEnabled(enabled);
    
    if (enabled) {
      setKnowledgeBases(getAvailableKnowledgeBases());
    } else {
      setKnowledgeBases([]);
    }
  }, []);

  // Initialize MCP state
  useEffect(() => {
    updateMCPState();
  }, [updateMCPState]);

  // Listen for configuration changes
  useEffect(() => {
    const handleConfigurationChange = (event: CustomEvent) => {
      console.log('MCP configuration changed:', event.detail);
      updateMCPState();
      
      // If servers were added/updated and MCP is now enabled, try to initialize
      if (isMCPEnabled() && !isInitialized && !isLoading) {
        // Use setTimeout to avoid potential issues with calling initMCP during render
        setTimeout(() => initMCP(), 0);
      }
    };
    
    window.addEventListener('mcpConfigurationChange', handleConfigurationChange as EventListener);
    
    return () => {
      window.removeEventListener('mcpConfigurationChange', handleConfigurationChange as EventListener);
    };
  }, [isInitialized, isLoading, updateMCPState]);

  const initMCP = useCallback(async () => {
    if (!isEnabled || isInitialized) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      await initializeMCP();
      setIsInitialized(true);
      setKnowledgeBases(getAvailableKnowledgeBases());
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize MCP';
      setError(errorMessage);
      console.error('MCP initialization failed:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isEnabled, isInitialized]);

  const updateConfig = useCallback((config: MCPConfig) => {
    mcpService.updateConfig(config);
    updateMCPState();
  }, [updateMCPState]);

  // Auto-initialize when enabled
  useEffect(() => {
    if (isEnabled && !isInitialized && !isLoading) {
      initMCP();
    }
  }, [isEnabled, isInitialized, isLoading, initMCP]);

  // Force refresh of knowledge bases when initialization completes
  useEffect(() => {
    if (isInitialized) {
      updateMCPState();
    }
  }, [isInitialized, updateMCPState]);

  return {
    isEnabled,
    isInitialized,
    isLoading,
    error,
    knowledgeBases,
    initMCP,
    updateConfig
  };
};