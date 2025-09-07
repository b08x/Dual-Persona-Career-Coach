import React, { useState, useEffect, useCallback } from 'react';
import type { 
  MCPServerConfiguration,
  MCPConnectionStatus as StatusType,
  MCPServerFormData,
  MCPServerStats,
  MCPBulkOperation
} from '../types';
import MCPServerCard from './MCPServerCard';
import MCPServerForm from './MCPServerForm';
import MCPServerTemplates from './MCPServerTemplates';
import { 
  getAllMCPServers,
  addMCPServer,
  updateMCPServer,
  removeMCPServer,
  testMCPServerConnection,
  getAllMCPConnectionStatuses,
  connectToMCPServer,
  disconnectFromMCPServer
} from '../services/mcpService';

interface MCPServerManagerProps {
  onBack?: () => void;
}

const MCPServerManager: React.FC<MCPServerManagerProps> = ({ onBack }) => {
  // State management
  const [servers, setServers] = useState<MCPServerConfiguration[]>([]);
  const [statuses, setStatuses] = useState<Map<string, StatusType>>(new Map());
  const [stats, setStats] = useState<MCPServerStats>({
    totalServers: 0,
    connectedServers: 0,
    lastUpdated: new Date()
  });

  // UI state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isTemplatesOpen, setIsTemplatesOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<MCPServerConfiguration | null>(null);
  const [selectedServers, setSelectedServers] = useState<Set<string>>(new Set());
  
  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingServers, setDeletingServers] = useState<Set<string>>(new Set());
  const [testingServers, setTestingServers] = useState<Set<string>>(new Set());

  // Filters and search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Load servers on component mount
  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    setIsLoading(true);
    try {
      const availableServers = getAllMCPServers();
      setServers(availableServers);
      
      const initialStatuses = getAllMCPConnectionStatuses();
      setStatuses(initialStatuses);
      
      updateStats(availableServers, initialStatuses);
      
      // Automatically test connections for active servers
      for (const server of availableServers) {
        if (server.isActive) {
          testConnection(server.id);
        }
      }
    } catch (error) {
      console.error('Failed to load servers:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateStats = (serverList: MCPServerConfiguration[], statusMap: Map<string, StatusType>) => {
    const connectedCount = Array.from(statusMap.values()).filter(status => status.status === 'connected').length;
    setStats({
      totalServers: serverList.length,
      connectedServers: connectedCount,
      lastUpdated: new Date()
    });
  };

  const testConnection = async (serverId: string) => {
    setTestingServers(prev => new Set(prev).add(serverId));
    
    setStatuses(prev => {
      const updated = new Map<string, StatusType>(prev);
      updated.set(serverId, { id: serverId, status: 'connecting' });
      return updated;
    });

    const result = await testMCPServerConnection(serverId);

    setStatuses(prev => {
      const updated = new Map<string, StatusType>(prev);
      if (result.success && result.data) {
        updated.set(serverId, {
          id: serverId,
          status: 'connected',
          lastConnected: result.data.lastChecked,
          latency: result.data.responseTime,
        });
      } else {
        updated.set(serverId, {
          id: serverId,
          status: 'error',
          error: result.error?.message || 'Connection failed'
        });
      }
      updateStats(servers, updated);
      return updated;
    });

    setTestingServers(prev => {
      const updated = new Set(prev);
      updated.delete(serverId);
      return updated;
    });
  };

  const handleAddServer = () => {
    setEditingServer(null);
    setIsFormOpen(true);
  };

  const handleEditServer = (server: MCPServerConfiguration) => {
    setEditingServer(server);
    setIsFormOpen(true);
  };

  const handleSaveServer = async (serverData: MCPServerFormData) => {
    setIsSaving(true);
    try {
      if (editingServer) {
        const result = await updateMCPServer(editingServer.id, serverData);
        if (result.success) {
          setServers(getAllMCPServers());
        } else {
          throw new Error(result.error?.message || 'Failed to update server');
        }
      } else {
        const newServer: MCPServerConfiguration = {
          id: `custom-${Date.now()}`,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...serverData
        };
        const result = await addMCPServer(newServer);
        if (result.success) {
          setServers(getAllMCPServers());
          if (newServer.isActive) {
            await connectToMCPServer(newServer.id);
          }
        } else {
          throw new Error(result.error?.message || 'Failed to add server');
        }
      }
      
      setStatuses(getAllMCPConnectionStatuses());
      setIsFormOpen(false);
      setEditingServer(null);
    } catch (error) {
      console.error('Error saving server:', error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteServer = async (serverId: string) => {
    setDeletingServers(prev => new Set(prev).add(serverId));
    try {
      const result = await removeMCPServer(serverId);
      if (result.success) {
        setServers(getAllMCPServers());
        setStatuses(getAllMCPConnectionStatuses());
        setSelectedServers(prev => {
          const updated = new Set(prev);
          updated.delete(serverId);
          return updated;
        });
      } else {
        throw new Error(result.error?.message || 'Failed to delete server');
      }
    } catch (error) {
      console.error('Error deleting server:', error);
    } finally {
      setDeletingServers(prev => {
        const updated = new Set(prev);
        updated.delete(serverId);
        return updated;
      });
    }
  };

  const handleToggleServer = async (serverId: string, isActive: boolean) => {
    const result = await updateMCPServer(serverId, { isActive });
    if (result.success) {
      setServers(getAllMCPServers());
      if (isActive) {
        await connectToMCPServer(serverId);
      } else {
        await disconnectFromMCPServer(serverId);
      }
      setStatuses(getAllMCPConnectionStatuses());
    }
  };

  const handleSelectTemplate = (templateData: MCPServerFormData) => {
    setEditingServer({
      id: '',
      createdAt: new Date(),
      updatedAt: new Date(),
      ...templateData
    });
    setIsFormOpen(true);
  };

  const handleBulkOperation = async (operation: MCPBulkOperation) => {
    const serverIds = Array.from(selectedServers);
    
    const operations = {
      enable: (id: string) => handleToggleServer(id, true),
      disable: (id: string) => handleToggleServer(id, false),
      test: (id: string) => testConnection(id),
      delete: (id: string) => handleDeleteServer(id),
    };

    const op = operations[operation.operation];
    if (op) {
      await Promise.all(serverIds.map((id: string) => op(id)));
    }
    
    setSelectedServers(new Set());
  };

  // Filter servers based on search and filters
  const filteredServers = servers.filter(server => {
    const matchesSearch = server.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         server.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = filterType === 'all' || server.type === filterType;
    
    const serverStatus = statuses.get(server.id)?.status || 'disconnected';
    const matchesStatus = filterStatus === 'all' || serverStatus === filterStatus;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const handleSelectAll = () => {
    if (selectedServers.size === filteredServers.length) {
      setSelectedServers(new Set());
    } else {
      setSelectedServers(new Set(filteredServers.map(s => s.id)));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading MCP servers...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          {onBack && (
            <button
              onClick={onBack}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </button>
          )}
          <div>
            <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-teal-400">
              MCP Server Management
            </h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">
              Manage your Model Context Protocol servers and knowledge bases
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
              <svg className="w-6 h-6 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Total Servers</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.totalServers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-emerald-100 dark:bg-emerald-900/20 rounded-lg">
              <svg className="w-6 h-6 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Connected</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{stats.connectedServers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
              <svg className="w-6 h-6 text-purple-600 dark:text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">Last Updated</p>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {stats.lastUpdated.toLocaleTimeString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search servers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 w-full border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filters */}
          <div className="flex gap-2">
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="industry">Industry</option>
              <option value="role">Role</option>
              <option value="company">Company</option>
              <option value="custom">Custom</option>
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Status</option>
              <option value="connected">Connected</option>
              <option value="disconnected">Disconnected</option>
              <option value="error">Error</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={() => setIsTemplatesOpen(true)}
            className="px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors"
          >
            Browse Templates
          </button>
          <button
            onClick={handleAddServer}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center space-x-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span>Add Server</span>
          </button>
        </div>
      </div>

      {/* Bulk Actions */}
      {selectedServers.size > 0 && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-blue-800 dark:text-blue-200">
              {selectedServers.size} server{selectedServers.size !== 1 ? 's' : ''} selected
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => handleBulkOperation({ operation: 'enable', serverIds: Array.from(selectedServers) })}
                className="px-3 py-1 text-sm font-medium text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/20 rounded"
              >
                Enable
              </button>
              <button
                onClick={() => handleBulkOperation({ operation: 'disable', serverIds: Array.from(selectedServers) })}
                className="px-3 py-1 text-sm font-medium text-yellow-700 dark:text-yellow-300 hover:bg-yellow-100 dark:hover:bg-yellow-900/20 rounded"
              >
                Disable
              </button>
              <button
                onClick={() => handleBulkOperation({ operation: 'test', serverIds: Array.from(selectedServers) })}
                className="px-3 py-1 text-sm font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/20 rounded"
              >
                Test
              </button>
              <button
                onClick={() => handleBulkOperation({ operation: 'delete', serverIds: Array.from(selectedServers) })}
                className="px-3 py-1 text-sm font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/20 rounded"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Server List */}
      {filteredServers.length > 0 ? (
        <>
          {/* Select All */}
          <div className="flex items-center mb-4">
            <label className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={selectedServers.size === filteredServers.length && filteredServers.length > 0}
                onChange={handleSelectAll}
                className="mr-2 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Select all ({filteredServers.length})
              </span>
            </label>
          </div>

          {/* Server Cards Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
            {filteredServers.map((server) => {
              const status = statuses.get(server.id) || {
                id: server.id,
                status: 'disconnected' as const
              };
              
              return (
                <div key={server.id} className="relative">
                  {/* Selection Checkbox */}
                  <div className="absolute top-4 left-4 z-10">
                    <input
                      type="checkbox"
                      checked={selectedServers.has(server.id)}
                      onChange={(e) => {
                        const newSelected = new Set(selectedServers);
                        if (e.target.checked) {
                          newSelected.add(server.id);
                        } else {
                          newSelected.delete(server.id);
                        }
                        setSelectedServers(newSelected);
                      }}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  
                  <div className="ml-8">
                    <MCPServerCard
                      server={server}
                      status={status}
                      onEdit={handleEditServer}
                      onDelete={handleDeleteServer}
                      onToggle={handleToggleServer}
                      onTest={testConnection}
                      isDeleting={deletingServers.has(server.id)}
                      isTesting={testingServers.has(server.id)}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <div className="text-slate-400 dark:text-slate-500 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
            {servers.length === 0 ? 'No servers configured' : 'No servers match your filters'}
          </h3>
          <p className="text-slate-500 dark:text-slate-400 mb-6">
            {servers.length === 0 
              ? 'Get started by adding your first MCP server or choosing from our templates.'
              : 'Try adjusting your search term or filter settings.'
            }
          </p>
          <div className="flex justify-center gap-3">
            <button
              onClick={() => setIsTemplatesOpen(true)}
              className="px-6 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg transition-colors"
            >
              Browse Templates
            </button>
            <button
              onClick={handleAddServer}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
            >
              Add Custom Server
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      <MCPServerForm
        server={editingServer}
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingServer(null);
        }}
        onSave={handleSaveServer}
        isLoading={isSaving}
      />

      <MCPServerTemplates
        isOpen={isTemplatesOpen}
        onClose={() => setIsTemplatesOpen(false)}
        onSelectTemplate={handleSelectTemplate}
      />
    </div>
  );
};

export default MCPServerManager;