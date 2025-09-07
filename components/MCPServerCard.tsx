import React, { useState } from 'react';
import type { MCPServerConfiguration, MCPConnectionStatus as StatusType } from '../types';
import MCPConnectionStatus from './MCPConnectionStatus';

interface MCPServerCardProps {
  server: MCPServerConfiguration;
  status: StatusType;
  onEdit: (server: MCPServerConfiguration) => void;
  onDelete: (serverId: string) => void;
  onToggle: (serverId: string, isActive: boolean) => void;
  onTest: (serverId: string) => void;
  isDeleting?: boolean;
  isTesting?: boolean;
}

const MCPServerCard: React.FC<MCPServerCardProps> = ({
  server,
  status,
  onEdit,
  onDelete,
  onToggle,
  onTest,
  isDeleting = false,
  isTesting = false
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const getTypeConfig = () => {
    switch (server.type) {
      case 'industry':
        return {
          color: 'text-blue-600 dark:text-blue-400',
          bgColor: 'bg-blue-100 dark:bg-blue-900/20',
          icon: '🏢'
        };
      case 'role':
        return {
          color: 'text-green-600 dark:text-green-400',
          bgColor: 'bg-green-100 dark:bg-green-900/20',
          icon: '👤'
        };
      case 'company':
        return {
          color: 'text-purple-600 dark:text-purple-400',
          bgColor: 'bg-purple-100 dark:bg-purple-900/20',
          icon: '🏬'
        };
      case 'custom':
        return {
          color: 'text-orange-600 dark:text-orange-400',
          bgColor: 'bg-orange-100 dark:bg-orange-900/20',
          icon: '⚙️'
        };
      default:
        return {
          color: 'text-slate-600 dark:text-slate-400',
          bgColor: 'bg-slate-100 dark:bg-slate-800',
          icon: '📄'
        };
    }
  };

  const typeConfig = getTypeConfig();

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    onDelete(server.id);
    setShowDeleteConfirm(false);
  };

  const handleCancelDelete = () => {
    setShowDeleteConfirm(false);
  };

  const truncateUrl = (url: string, maxLength = 40) => {
    if (url.length <= maxLength) return url;
    return `${url.substring(0, maxLength)}...`;
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-xl shadow-lg border border-slate-200 dark:border-slate-700 p-6 transition-all duration-200 hover:shadow-xl">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`p-2 rounded-lg ${typeConfig.bgColor}`}>
            <span className="text-lg">{typeConfig.icon}</span>
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">
              {server.name}
            </h3>
            <span className={`text-sm font-medium px-2 py-1 rounded-full ${typeConfig.bgColor} ${typeConfig.color} capitalize`}>
              {server.type}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <MCPConnectionStatus status={status} showLabel={false} size="md" />
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              className="sr-only"
              checked={server.isActive}
              onChange={(e) => onToggle(server.id, e.target.checked)}
              disabled={isDeleting}
            />
            <div className={`w-10 h-6 rounded-full transition-colors duration-200 ${server.isActive 
              ? 'bg-blue-600' 
              : 'bg-slate-300 dark:bg-slate-600'
            }`}>
              <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 mt-1 ${server.isActive ? 'translate-x-5' : 'translate-x-1'
                }`}></div>
            </div>
          </label>
        </div>
      </div>

      {/* Description */}
      <p className="text-slate-600 dark:text-slate-300 text-sm mb-4 leading-relaxed">
        {server.description}
      </p>

      {/* URL */}
      <div className="mb-4 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
        <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Endpoint</div>
        <div className="font-mono text-sm text-slate-700 dark:text-slate-300" title={server.url}>
          {truncateUrl(server.url)}
        </div>
      </div>

      {/* Status Details */}
      <div className="mb-4">
        <MCPConnectionStatus status={status} showLabel={true} showLatency={true} size="sm" />
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-700">
        <div className="flex space-x-2">
          <button
            onClick={onTest}
            disabled={isTesting || isDeleting}
            className="px-3 py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isTesting ? (
              <span className="flex items-center space-x-1">
                <div className="w-3 h-3 border border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Testing...</span>
              </span>
            ) : (
              'Test Connection'
            )}
          </button>
          <button
            onClick={() => onEdit(server)}
            disabled={isDeleting}
            className="px-3 py-1.5 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Edit
          </button>
        </div>

        {showDeleteConfirm ? (
          <div className="flex items-center space-x-2">
            <span className="text-sm text-red-600 dark:text-red-400 font-medium">Delete this server?</span>
            <button
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="px-2 py-1 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded transition-colors disabled:opacity-50"
            >
              {isDeleting ? '...' : 'Yes'}
            </button>
            <button
              onClick={handleCancelDelete}
              disabled={isDeleting}
              className="px-2 py-1 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors disabled:opacity-50"
            >
              No
            </button>
          </div>
        ) : (
          <button
            onClick={handleDeleteClick}
            disabled={isDeleting}
            className="px-3 py-1.5 text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isDeleting ? (
              <span className="flex items-center space-x-1">
                <div className="w-3 h-3 border border-red-600 border-t-transparent rounded-full animate-spin"></div>
                <span>Deleting...</span>
              </span>
            ) : (
              'Delete'
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default MCPServerCard;