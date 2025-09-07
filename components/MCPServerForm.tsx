import React, { useState, useEffect } from 'react';
import type { MCPServerConfiguration, MCPServerFormData, MCPServerValidation } from '../types';

interface MCPServerFormProps {
  server?: MCPServerConfiguration | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (serverData: MCPServerFormData) => Promise<void>;
  isLoading?: boolean;
}

const MCPServerForm: React.FC<MCPServerFormProps> = ({
  server,
  isOpen,
  onClose,
  onSave,
  isLoading = false
}) => {
  const [formData, setFormData] = useState<MCPServerFormData>({
    name: '',
    description: '',
    url: '',
    type: 'custom',
    isActive: true
  });
  
  const [validation, setValidation] = useState<MCPServerValidation>({
    isValid: true,
    errors: {}
  });
  
  const [isSaving, setIsSaving] = useState(false);

  // Initialize form data when server changes
  useEffect(() => {
    if (server) {
      setFormData({
        name: server.name,
        description: server.description,
        url: server.url,
        type: server.type,
        isActive: server.isActive
      });
    } else {
      setFormData({
        name: '',
        description: '',
        url: '',
        type: 'custom',
        isActive: true
      });
    }
    setValidation({ isValid: true, errors: {} });
  }, [server, isOpen]);

  const validateForm = (data: MCPServerFormData): MCPServerValidation => {
    const errors: MCPServerValidation['errors'] = {};

    // Name validation
    if (!data.name.trim()) {
      errors.name = 'Server name is required';
    } else if (data.name.length < 2) {
      errors.name = 'Server name must be at least 2 characters';
    } else if (data.name.length > 50) {
      errors.name = 'Server name must be less than 50 characters';
    }

    // Description validation
    if (!data.description.trim()) {
      errors.description = 'Description is required';
    } else if (data.description.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    } else if (data.description.length > 200) {
      errors.description = 'Description must be less than 200 characters';
    }

    // URL validation
    if (!data.url.trim()) {
      errors.url = 'Server URL is required';
    } else {
      try {
        const url = new URL(data.url);
        if (!['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)) {
          errors.url = 'URL must use HTTP, HTTPS, WS, or WSS protocol';
        }
      } catch {
        errors.url = 'Please enter a valid URL';
      }
    }

    // Type validation
    if (!['industry', 'company', 'role', 'custom'].includes(data.type)) {
      errors.type = 'Please select a valid server type';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  };

  const handleInputChange = (field: keyof MCPServerFormData, value: string | boolean) => {
    const newData = { ...formData, [field]: value };
    setFormData(newData);

    // Real-time validation
    const newValidation = validateForm(newData);
    setValidation(newValidation);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validationResult = validateForm(formData);
    setValidation(validationResult);

    if (!validationResult.isValid) {
      return;
    }

    setIsSaving(true);
    try {
      await onSave(formData);
      onClose();
    } catch (error) {
      console.error('Error saving server:', error);
      setValidation({
        isValid: false,
        errors: { url: 'Failed to save server. Please try again.' }
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getTypeOptions = () => [
    { value: 'industry', label: 'Industry', icon: '🏢', description: 'Industry-specific insights and data' },
    { value: 'role', label: 'Role', icon: '👤', description: 'Job role analysis and requirements' },
    { value: 'company', label: 'Company', icon: '🏬', description: 'Company information and culture' },
    { value: 'custom', label: 'Custom', icon: '⚙️', description: 'Custom MCP server implementation' }
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
            {server ? 'Edit Server' : 'Add New Server'}
          </h2>
          <button
            onClick={onClose}
            disabled={isSaving}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Server Name */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Server Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => handleInputChange('name', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                validation.errors.name 
                  ? 'border-red-500 focus:ring-red-500' 
                  : 'border-slate-300 dark:border-slate-600'
              }`}
              placeholder="e.g., My Industry Server"
              disabled={isSaving}
            />
            {validation.errors.name && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {validation.errors.name}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Description *
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              rows={3}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none ${
                validation.errors.description 
                  ? 'border-red-500 focus:ring-red-500' 
                  : 'border-slate-300 dark:border-slate-600'
              }`}
              placeholder="Describe what this server provides..."
              disabled={isSaving}
            />
            <div className="flex justify-between mt-1">
              {validation.errors.description ? (
                <p className="text-sm text-red-600 dark:text-red-400">
                  {validation.errors.description}
                </p>
              ) : (
                <div />
              )}
              <p className="text-xs text-slate-400">
                {formData.description.length}/200
              </p>
            </div>
          </div>

          {/* Server Type */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
              Server Type *
            </label>
            <div className="grid grid-cols-1 gap-2">
              {getTypeOptions().map((option) => (
                <label key={option.value} className="flex items-center p-3 border rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                  <input
                    type="radio"
                    name="type"
                    value={option.value}
                    checked={formData.type === option.value}
                    onChange={(e) => handleInputChange('type', e.target.value)}
                    className="mr-3 text-blue-600 focus:ring-blue-500"
                    disabled={isSaving}
                  />
                  <span className="mr-3 text-lg">{option.icon}</span>
                  <div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">{option.label}</div>
                    <div className="text-sm text-slate-500 dark:text-slate-400">{option.description}</div>
                  </div>
                </label>
              ))}
            </div>
            {validation.errors.type && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {validation.errors.type}
              </p>
            )}
          </div>

          {/* Server URL */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Server URL *
            </label>
            <input
              type="url"
              value={formData.url}
              onChange={(e) => handleInputChange('url', e.target.value)}
              className={`w-full px-3 py-2 border rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm ${
                validation.errors.url 
                  ? 'border-red-500 focus:ring-red-500' 
                  : 'border-slate-300 dark:border-slate-600'
              }`}
              placeholder="https://example.com/mcp-server"
              disabled={isSaving}
            />
            {validation.errors.url && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {validation.errors.url}
              </p>
            )}
          </div>

          {/* Active Toggle */}
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Enable Server
              </label>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Server will be available for use when enabled
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only"
                checked={formData.isActive}
                onChange={(e) => handleInputChange('isActive', e.target.checked)}
                disabled={isSaving}
              />
              <div className={`w-10 h-6 rounded-full transition-colors duration-200 ${
                formData.isActive ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-600'
              }`}>
                <div className={`w-4 h-4 bg-white rounded-full shadow-md transform transition-transform duration-200 mt-1 ${
                  formData.isActive ? 'translate-x-5' : 'translate-x-1'
                }`}></div>
              </div>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !validation.isValid}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg transition-colors disabled:cursor-not-allowed flex items-center space-x-2"
            >
              {isSaving && (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              )}
              <span>{isSaving ? 'Saving...' : (server ? 'Update Server' : 'Add Server')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MCPServerForm;