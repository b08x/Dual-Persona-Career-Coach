import React, { useState, useCallback } from 'react';
import { 
  MCPFeedbackEnhancement, 
  MCPSearchState, 
  MCPKnowledgeBase, 
  MCPFeedbackSearchQuery,
  UserInput
} from '../types';
import { useMCP } from '../hooks/useMCP';
import { mcpService } from '../services/mcpService';

interface FeedbackMCPSearchProps {
  feedbackText: string;
  userInput: UserInput;
  onEnhancementsChange: (enhancements: MCPFeedbackEnhancement[]) => void;
  searchState: MCPSearchState;
  onSearchStateChange: (state: MCPSearchState) => void;
}

const FeedbackMCPSearch: React.FC<FeedbackMCPSearchProps> = ({
  feedbackText,
  userInput,
  onEnhancementsChange,
  searchState,
  onSearchStateChange
}) => {
  const { isEnabled, isInitialized, knowledgeBases, error } = useMCP();
  const [enhancements, setEnhancements] = useState<MCPFeedbackEnhancement[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  const searchFeedbackEnhancements = useCallback(async () => {
    if (!isEnabled || !isInitialized || searchState.isSearching) return;

    onSearchStateChange({
      isSearching: true,
      hasSearched: false,
      error: null,
      searchQuery: feedbackText
    });

    try {
      const searchQuery: MCPFeedbackSearchQuery = {
        feedbackText,
        jobTarget: userInput.jobTarget,
        industryContext: userInput.projectDescription,
        companyName: extractCompanyName(userInput.jobTarget)
      };

      // Search across different knowledge base types
      const [industryResults, roleResults, companyResults] = await Promise.all([
        searchIndustryEnhancements(searchQuery),
        searchRoleEnhancements(searchQuery),
        searchCompanyEnhancements(searchQuery)
      ]);

      const allEnhancements = [
        ...industryResults,
        ...roleResults,
        ...companyResults
      ].sort((a, b) => (b.relevanceScore || 0) - (a.relevanceScore || 0));

      setEnhancements(allEnhancements);
      onEnhancementsChange(allEnhancements);

      onSearchStateChange({
        isSearching: false,
        hasSearched: true,
        error: null,
        searchQuery: feedbackText
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Search failed';
      onSearchStateChange({
        isSearching: false,
        hasSearched: true,
        error: errorMessage,
        searchQuery: feedbackText
      });
    }
  }, [feedbackText, userInput, isEnabled, isInitialized, searchState.isSearching, onEnhancementsChange, onSearchStateChange]);

  const searchIndustryEnhancements = async (query: MCPFeedbackSearchQuery): Promise<MCPFeedbackEnhancement[]> => {
    const industryKBs = knowledgeBases.filter(kb => kb.type === 'industry' && kb.isActive);
    if (industryKBs.length === 0) return [];

    try {
      const results = await mcpService.searchIndustryData(
        `${query.feedbackText} best practices career advice`,
        query.industryContext || 'general'
      );

      return results.map((result, index) => ({
        id: `industry-${index}`,
        source: result.source,
        type: 'industry' as const,
        title: `Industry Insight: ${result.metadata?.topic || 'Best Practices'}`,
        content: result.content,
        relevanceScore: calculateRelevanceScore(result.content, query.feedbackText),
        selected: false
      }));
    } catch (error) {
      console.warn('Industry search failed:', error);
      return [];
    }
  };

  const searchRoleEnhancements = async (query: MCPFeedbackSearchQuery): Promise<MCPFeedbackEnhancement[]> => {
    const roleKBs = knowledgeBases.filter(kb => kb.type === 'role' && kb.isActive);
    if (roleKBs.length === 0) return [];

    try {
      const results = await mcpService.getRoleInsights(
        query.jobTarget,
        `${query.feedbackText} - provide specific advice for this role requirement`
      );

      return results.map((result, index) => ({
        id: `role-${index}`,
        source: result.source,
        type: 'role' as const,
        title: `Role-Specific Advice`,
        content: result.content,
        relevanceScore: calculateRelevanceScore(result.content, query.feedbackText),
        selected: false
      }));
    } catch (error) {
      console.warn('Role search failed:', error);
      return [];
    }
  };

  const searchCompanyEnhancements = async (query: MCPFeedbackSearchQuery): Promise<MCPFeedbackEnhancement[]> => {
    const companyKBs = knowledgeBases.filter(kb => kb.type === 'company' && kb.isActive);
    if (companyKBs.length === 0 || !query.companyName) return [];

    try {
      const results = await mcpService.getCompanyContext(query.companyName);

      return results.map((result, index) => ({
        id: `company-${index}`,
        source: result.source,
        type: 'company' as const,
        title: `Company-Specific Context`,
        content: result.content,
        relevanceScore: calculateRelevanceScore(result.content, query.feedbackText),
        selected: false
      }));
    } catch (error) {
      console.warn('Company search failed:', error);
      return [];
    }
  };

  const extractCompanyName = (jobTarget: string): string | undefined => {
    const companyMatch = jobTarget.match(/at\s+([A-Za-z0-9\s&.]+?)(?:\s|$|,)/i);
    return companyMatch ? companyMatch[1].trim() : undefined;
  };

  const calculateRelevanceScore = (content: string, feedbackText: string): number => {
    const feedbackWords = feedbackText.toLowerCase().split(/\s+/);
    const contentLower = content.toLowerCase();
    
    const matchingWords = feedbackWords.filter(word => 
      word.length > 3 && contentLower.includes(word)
    );
    
    return matchingWords.length / feedbackWords.length;
  };

  const toggleEnhancement = (enhancementId: string) => {
    const updatedEnhancements = enhancements.map(enhancement =>
      enhancement.id === enhancementId
        ? { ...enhancement, selected: !enhancement.selected }
        : enhancement
    );
    
    setEnhancements(updatedEnhancements);
    onEnhancementsChange(updatedEnhancements);
  };

  const getTypeColor = (type: MCPFeedbackEnhancement['type']) => {
    switch (type) {
      case 'industry': return 'bg-blue-100 text-blue-800';
      case 'role': return 'bg-green-100 text-green-800';
      case 'company': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: MCPFeedbackEnhancement['type']) => {
    switch (type) {
      case 'industry': return '🏭';
      case 'role': return '👔';
      case 'company': return '🏢';
      default: return '📚';
    }
  };

  const hasActiveKnowledgeBases = knowledgeBases.some(kb => kb.isActive);
  
  // Always show the MCP section, even if not enabled, to provide guidance
  const showMCPSection = true;

  return (
    <div className="mt-3 border-t border-slate-200 dark:border-slate-600 pt-3">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            🔍 Knowledge Enhancement
          </span>
          {isEnabled && hasActiveKnowledgeBases && (
            <span className="text-xs text-slate-500 dark:text-slate-500">
              {knowledgeBases.filter(kb => kb.isActive).length} sources available
            </span>
          )}
          {!isEnabled && (
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
              Available
            </span>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {!searchState.hasSearched && (
            <button
              onClick={searchFeedbackEnhancements}
              disabled={searchState.isSearching || !isInitialized || !hasActiveKnowledgeBases}
              className="px-3 py-1 text-xs bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {searchState.isSearching ? 'Searching...' : 'Search Knowledge'}
            </button>
          )}
          
          {searchState.hasSearched && enhancements.length > 0 && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="px-3 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md transition-colors"
            >
              {isExpanded ? 'Hide' : 'Show'} {enhancements.length} insights
            </button>
          )}
        </div>
      </div>

      {!isEnabled && (
        <div className="text-xs text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 p-3 rounded border border-blue-200 dark:border-blue-800">
          <div className="flex items-start gap-2">
            <span className="text-sm">💡</span>
            <div className="flex-1">
              <p className="font-medium mb-1">Enhance with Knowledge Bases</p>
              <p className="mb-3">Get industry-specific, role-based, and company insights to make your resume feedback more targeted and effective.</p>
              
              <div className="space-y-2 mb-3">
                <p className="font-medium text-xs">Popular Knowledge Sources:</p>
                <div className="grid grid-cols-1 gap-1.5 text-xs">
                  <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-slate-800 rounded border">
                    <span>🏭</span>
                    <span>Industry Trends & Best Practices</span>
                  </div>
                  <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-slate-800 rounded border">
                    <span>👔</span>
                    <span>Role-Specific Skills & Keywords</span>
                  </div>
                  <div className="flex items-center gap-2 p-1.5 bg-white dark:bg-slate-800 rounded border">
                    <span>🏢</span>
                    <span>Company Culture & Values</span>
                  </div>
                </div>
              </div>
              
              <button 
                onClick={() => window.dispatchEvent(new CustomEvent('openMCPSettings'))}
                className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-800 px-3 py-1.5 rounded transition-colors font-medium"
              >
                Set Up Knowledge Sources →
              </button>
            </div>
          </div>
        </div>
      )}
      
      {isEnabled && !hasActiveKnowledgeBases && (
        <div className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 p-2 rounded">
          Knowledge bases configured but none are active. 
          <button 
            onClick={() => window.dispatchEvent(new CustomEvent('openMCPSettings'))}
            className="text-amber-700 hover:text-amber-800 underline ml-1"
          >
            Activate servers
          </button>
        </div>
      )}
      
      {error && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded">
          Error connecting to knowledge bases: {error}
        </div>
      )}

      {searchState.error && (
        <div className="text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 p-2 rounded mb-2">
          Search error: {searchState.error}
        </div>
      )}

      {isExpanded && enhancements.length > 0 && (
        <div className="space-y-2 mt-3 max-h-64 overflow-y-auto">
          {enhancements.map((enhancement) => (
            <div
              key={enhancement.id}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                enhancement.selected
                  ? 'border-blue-300 bg-blue-50 dark:bg-blue-900/20'
                  : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-700/50'
              }`}
              onClick={() => toggleEnhancement(enhancement.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-2 flex-1">
                  <input
                    type="checkbox"
                    checked={enhancement.selected}
                    onChange={() => toggleEnhancement(enhancement.id)}
                    className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        {getTypeIcon(enhancement.type)} {enhancement.title}
                      </span>
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getTypeColor(enhancement.type)}`}>
                        {enhancement.type}
                      </span>
                      {enhancement.relevanceScore && enhancement.relevanceScore > 0.3 && (
                        <span className="text-xs text-green-600 dark:text-green-400">
                          {Math.round(enhancement.relevanceScore * 100)}% match
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3">
                      {enhancement.content.substring(0, 200)}
                      {enhancement.content.length > 200 && '...'}
                    </p>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-slate-500 dark:text-slate-500">
                        From: {enhancement.source}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {searchState.hasSearched && enhancements.length === 0 && !searchState.error && (
        <div className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2 rounded">
          No relevant insights found for this feedback item.
        </div>
      )}
    </div>
  );
};

export default FeedbackMCPSearch;