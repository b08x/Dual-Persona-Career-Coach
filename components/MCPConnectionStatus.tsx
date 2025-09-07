import React from 'react';
import type { MCPConnectionStatus as StatusType } from '../types';

interface MCPConnectionStatusProps {
  status: StatusType;
  showLabel?: boolean;
  showLatency?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const MCPConnectionStatus: React.FC<MCPConnectionStatusProps> = ({
  status,
  showLabel = true,
  showLatency = false,
  size = 'md'
}) => {
  const getStatusConfig = () => {
    switch (status.status) {
      case 'connected':
        return {
          color: 'text-emerald-600 dark:text-emerald-400',
          bgColor: 'bg-emerald-100 dark:bg-emerald-900/20',
          borderColor: 'border-emerald-300 dark:border-emerald-700',
          dotColor: 'bg-emerald-500',
          label: 'Connected',
          icon: '●'
        };
      case 'connecting':
        return {
          color: 'text-yellow-600 dark:text-yellow-400',
          bgColor: 'bg-yellow-100 dark:bg-yellow-900/20',
          borderColor: 'border-yellow-300 dark:border-yellow-700',
          dotColor: 'bg-yellow-500',
          label: 'Connecting',
          icon: '◐'
        };
      case 'disconnected':
        return {
          color: 'text-slate-500 dark:text-slate-400',
          bgColor: 'bg-slate-100 dark:bg-slate-800',
          borderColor: 'border-slate-300 dark:border-slate-600',
          dotColor: 'bg-slate-400',
          label: 'Disconnected',
          icon: '○'
        };
      case 'error':
        return {
          color: 'text-red-600 dark:text-red-400',
          bgColor: 'bg-red-100 dark:bg-red-900/20',
          borderColor: 'border-red-300 dark:border-red-700',
          dotColor: 'bg-red-500',
          label: 'Error',
          icon: '✕'
        };
      default:
        return {
          color: 'text-slate-500 dark:text-slate-400',
          bgColor: 'bg-slate-100 dark:bg-slate-800',
          borderColor: 'border-slate-300 dark:border-slate-600',
          dotColor: 'bg-slate-400',
          label: 'Unknown',
          icon: '?'
        };
    }
  };

  const getSizeClasses = () => {
    switch (size) {
      case 'sm':
        return {
          container: 'text-xs',
          dot: 'w-2 h-2',
          spacing: 'gap-1.5',
          padding: 'px-2 py-1'
        };
      case 'lg':
        return {
          container: 'text-base',
          dot: 'w-4 h-4',
          spacing: 'gap-3',
          padding: 'px-4 py-2'
        };
      default: // 'md'
        return {
          container: 'text-sm',
          dot: 'w-3 h-3',
          spacing: 'gap-2',
          padding: 'px-3 py-1.5'
        };
    }
  };

  const config = getStatusConfig();
  const sizeClasses = getSizeClasses();

  const formatLatency = (latency?: number) => {
    if (!latency) return null;
    return latency < 1000 ? `${latency}ms` : `${(latency / 1000).toFixed(1)}s`;
  };

  const formatLastConnected = (lastConnected?: Date) => {
    if (!lastConnected) return null;
    const now = new Date();
    const diff = now.getTime() - lastConnected.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  if (!showLabel) {
    return (
      <div className="flex items-center justify-center" title={`${config.label}${status.error ? `: ${status.error}` : ''}`}>
        <div className={`${sizeClasses.dot} rounded-full ${config.dotColor} ${status.status === 'connecting' ? 'animate-pulse' : ''}`}></div>
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center ${sizeClasses.spacing} ${sizeClasses.padding} rounded-full border ${config.borderColor} ${config.bgColor} ${sizeClasses.container}`}>
      <div className={`${sizeClasses.dot} rounded-full ${config.dotColor} ${status.status === 'connecting' ? 'animate-pulse' : ''}`}></div>
      <span className={`font-medium ${config.color}`}>
        {config.label}
      </span>
      {showLatency && status.latency && (
        <span className="text-slate-500 dark:text-slate-400 ml-1">
          ({formatLatency(status.latency)})
        </span>
      )}
      {status.status === 'disconnected' && status.lastConnected && (
        <span className="text-slate-400 dark:text-slate-500 ml-1 text-xs">
          {formatLastConnected(status.lastConnected)}
        </span>
      )}
      {status.status === 'error' && status.error && (
        <span className="text-red-500 dark:text-red-400 ml-1 text-xs truncate max-w-32" title={status.error}>
          {status.error}
        </span>
      )}
    </div>
  );
};

export default MCPConnectionStatus;