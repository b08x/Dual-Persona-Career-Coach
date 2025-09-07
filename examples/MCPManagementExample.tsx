import React, { useEffect } from 'react';
import { useMCPManagement } from '../hooks/useMCPManagement';
import type { MCPServerConfiguration } from '../types';

/**
 * Example component demonstrating how to use the useMCPManagement hook
 * This shows the basic patterns for integrating the hook into your React components
 */
const MCPManagementExample: React.FC = () => {
  const {
    servers,
    serverStatuses,
    serverHealth,
    isLoading,
    isSaving,
    error,
    addServer,
    updateServer,
    deleteServer,
    testConnection,
    bulkOperation,
    templates,
    createFromTemplate,
    subscribeToEvents
  } = useMCPManagement();

  // Subscribe to real-time events
  useEffect(() => {
    const unsubscribe = subscribeToEvents((event) => {
      console.log('MCP Event:', event);
      // Handle real-time events (connection status changes, etc.)
    });

    return unsubscribe;
  }, [subscribeToEvents]);

  // Example: Add a new server
  const handleAddNewServer = async () => {
    const newServerConfig: Omit<MCPServerConfiguration, 'id' | 'createdAt' | 'updatedAt'> = {
      name: 'Custom API Server',
      description: 'My custom MCP server for specialized data',
      url: 'mcp://localhost:3001',
      type: 'custom',
      isActive: true,
      timeout: 10000,
      retryCount: 3,
      retryDelay: 1000
    };

    const result = await addServer(newServerConfig);
    if (result.success) {
      console.log('Server added successfully:', result.data);
    } else {
      console.error('Failed to add server:', result.error);
    }
  };

  // Example: Create server from template
  const handleCreateFromTemplate = async (templateId: string) => {
    const result = await createFromTemplate(templateId, {
      name: `My ${templateId} Server`,
      isActive: true
    });

    if (result.success) {
      console.log('Server created from template:', result.data);
    } else {
      console.error('Failed to create server from template:', result.error);
    }
  };

  // Example: Test connection to a server
  const handleTestConnection = async (serverId: string) => {
    const result = await testConnection(serverId);
    if (result.success) {
      console.log('Connection test successful:', result.data);
    } else {
      console.error('Connection test failed:', result.error);
    }
  };

  // Example: Bulk enable servers
  const handleBulkEnable = async (serverIds: string[]) => {
    const result = await bulkOperation({
      operation: 'enable',
      serverIds
    });

    if (result.success) {
      console.log('Bulk operation successful');
    } else {
      console.error('Bulk operation failed:', result.error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600">Loading MCP servers...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <h3 className="text-red-800 font-semibold mb-2">Error</h3>
        <p className="text-red-700">{error.message}</p>
        <p className="text-red-600 text-sm mt-1">Code: {error.code}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">MCP Server Management</h2>
        <button
          onClick={handleAddNewServer}
          disabled={isSaving}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isSaving ? 'Adding...' : 'Add Server'}
        </button>
      </div>

      {/* Server Statistics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-blue-50 rounded-lg p-4">
          <h3 className="font-semibold text-blue-800">Total Servers</h3>
          <p className="text-2xl font-bold text-blue-900">{servers.length}</p>
        </div>
        <div className="bg-green-50 rounded-lg p-4">
          <h3 className="font-semibold text-green-800">Connected</h3>
          <p className="text-2xl font-bold text-green-900">
            {Array.from(serverStatuses.values()).filter(s => s.status === 'connected').length}
          </p>
        </div>
        <div className="bg-purple-50 rounded-lg p-4">
          <h3 className="font-semibold text-purple-800">Templates</h3>
          <p className="text-2xl font-bold text-purple-900">{templates.length}</p>
        </div>
      </div>

      {/* Server List */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Configured Servers</h3>
        {servers.length === 0 ? (
          <div className="text-center py-8 text-slate-500">
            No servers configured yet. Add your first server or choose from templates.
          </div>
        ) : (
          <div className="space-y-2">
            {servers.map((server) => {
              const status = serverStatuses.get(server.id);
              const health = serverHealth.get(server.id);
              
              return (
                <div key={server.id} className="border rounded-lg p-4 flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h4 className="font-medium">{server.name}</h4>
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        status?.status === 'connected' ? 'bg-green-100 text-green-800' :
                        status?.status === 'error' ? 'bg-red-100 text-red-800' :
                        status?.status === 'connecting' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {status?.status || 'disconnected'}
                      </span>
                      {health?.responseTime && (
                        <span className="text-xs text-slate-500">
                          {health.responseTime}ms
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">{server.description}</p>
                    <p className="text-xs text-slate-500">{server.url}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleTestConnection(server.id)}
                      className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                    >
                      Test
                    </button>
                    <button
                      onClick={() => updateServer(server.id, { isActive: !server.isActive })}
                      className={`px-3 py-1 text-sm rounded ${
                        server.isActive
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {server.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => deleteServer(server.id)}
                      className="px-3 py-1 text-sm bg-red-100 text-red-700 rounded hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Templates */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Available Templates</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((template) => (
            <div key={template.id} className="border rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium">{template.name}</h4>
                {template.isPopular && (
                  <span className="px-2 py-1 text-xs bg-yellow-100 text-yellow-800 rounded-full">
                    Popular
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-600 mb-3">{template.description}</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{template.category}</span>
                <button
                  onClick={() => handleCreateFromTemplate(template.id)}
                  className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded hover:bg-green-200"
                >
                  Use Template
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MCPManagementExample;