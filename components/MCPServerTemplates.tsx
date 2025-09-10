import React, { useState } from 'react';
import type { MCPServerTemplate, MCPServerFormData } from '../types';

interface MCPServerTemplatesProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (templateData: MCPServerFormData) => void;
}

const MCPServerTemplates: React.FC<MCPServerTemplatesProps> = ({
  isOpen,
  onClose,
  onSelectTemplate
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const templates: MCPServerTemplate[] = [
    // Industry Templates
    {
      id: 'linkedin-industry',
      name: 'LinkedIn Industry Insights',
      description: 'Access LinkedIn industry trends, salary data, and skill requirements for various industries.',
      url: 'https://api.linkedin.com/mcp-server',
      type: 'industry',
      category: 'Professional Networks',
      isPopular: true,
      requiredTools: ['search_industry_trends', 'get_salary_data', 'analyze_skills'],
      setupInstructions: 'Requires LinkedIn API key. Get one from LinkedIn Developer Portal.'
    },
    {
      id: 'glassdoor-industry',
      name: 'Glassdoor Industry Data',
      description: 'Company reviews, salary information, and industry insights from Glassdoor.',
      url: 'https://api.glassdoor.com/mcp-server',
      type: 'industry',
      category: 'Salary & Reviews',
      isPopular: true,
      requiredTools: ['get_company_reviews', 'salary_insights', 'industry_trends'],
      setupInstructions: 'Requires Glassdoor API access. Sign up at Glassdoor for Employers.'
    },
    {
      id: 'indeed-jobs',
      name: 'Indeed Job Market',
      description: 'Real-time job market data, trending skills, and employment statistics.',
      url: 'https://api.indeed.com/mcp-server',
      type: 'industry',
      category: 'Job Boards',
      isPopular: true,
      requiredTools: ['search_jobs', 'market_trends', 'skill_analysis'],
      setupInstructions: 'Requires Indeed Publisher API key. Free registration available.'
    },

    // Role Templates
    {
      id: 'stackoverflow-roles',
      name: 'Stack Overflow Developer Insights',
      description: 'Developer role trends, technology adoption, and skill requirements from Stack Overflow.',
      url: 'https://api.stackexchange.com/mcp-server',
      type: 'role',
      category: 'Developer Tools',
      isPopular: true,
      requiredTools: ['analyze_tech_trends', 'skill_requirements', 'career_paths'],
      setupInstructions: 'Uses Stack Exchange API. Register for higher rate limits.'
    },
    {
      id: 'github-roles',
      name: 'GitHub Account Intelligence',
      description: 'Comprehensive GitHub account analysis including skill evolution, project portfolio insights, contribution patterns, and technology stack analysis across all repositories.',
      url: 'https://api.githubcopilot.com/mcp/',
      type: 'role',
      category: 'Developer Tools',
      isPopular: true,
      requiredTools: ['analyze_account_context', 'skill_evolution_tracking', 'portfolio_insights', 'contribution_analytics', 'technology_diversity'],
      setupInstructions: 'Requires GitHub Personal Access Token with repo and user scopes. Configure at: https://github.com/settings/tokens'
    },
    {
      id: 'onet-roles',
      name: 'O*NET Occupational Data',
      description: 'Comprehensive occupational information, skills, and career pathways from O*NET.',
      url: 'https://services.onetcenter.org/mcp-server',
      type: 'role',
      category: 'Government Data',
      isPopular: false,
      requiredTools: ['occupation_search', 'skill_requirements', 'career_outlook'],
      setupInstructions: 'Free government service. No API key required.'
    },

    // Company Templates
    {
      id: 'crunchbase-companies',
      name: 'Crunchbase Company Intelligence',
      description: 'Company funding, growth metrics, and startup ecosystem data.',
      url: 'https://api.crunchbase.com/mcp-server',
      type: 'company',
      category: 'Business Intelligence',
      isPopular: true,
      requiredTools: ['company_search', 'funding_data', 'market_analysis'],
      setupInstructions: 'Requires Crunchbase Pro API subscription.'
    },
    {
      id: 'clearbit-companies',
      name: 'Clearbit Company Data',
      description: 'Company profiles, employee data, and business intelligence.',
      url: 'https://api.clearbit.com/mcp-server',
      type: 'company',
      category: 'Business Intelligence',
      isPopular: true,
      requiredTools: ['company_enrichment', 'employee_insights', 'industry_classification'],
      setupInstructions: 'Requires Clearbit API key. Free tier available.'
    },
    {
      id: 'owler-companies',
      name: 'Owler Company Insights',
      description: 'Company news, competitor analysis, and business updates.',
      url: 'https://api.owler.com/mcp-server',
      type: 'company',
      category: 'Business Intelligence',
      isPopular: false,
      requiredTools: ['company_news', 'competitor_analysis', 'business_updates'],
      setupInstructions: 'Requires Owler API access. Business plans available.'
    },

    // Custom Templates
    {
      id: 'custom-internal',
      name: 'Internal HR System',
      description: 'Connect to your company\'s internal HR system for role-specific data.',
      url: 'https://your-company.com/mcp-server',
      type: 'custom',
      category: 'Internal Systems',
      isPopular: false,
      requiredTools: ['hr_data', 'role_requirements', 'internal_postings'],
      setupInstructions: 'Configure with your internal HR system API endpoint and authentication.'
    },
    {
      id: 'custom-ai',
      name: 'AI Career Assistant',
      description: 'Custom AI-powered career insights and recommendations.',
      url: 'https://ai-career-server.example.com/mcp',
      type: 'custom',
      category: 'AI Services',
      isPopular: false,
      requiredTools: ['ai_recommendations', 'career_path_analysis', 'skill_gap_analysis'],
      setupInstructions: 'Deploy using the provided Docker container or cloud service.'
    }
  ];

  const categories = ['all', ...new Set(templates.map(t => t.category))];

  const filteredTemplates = templates.filter(template => {
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    const matchesSearch = template.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const popularTemplates = filteredTemplates.filter(t => t.isPopular);
  const otherTemplates = filteredTemplates.filter(t => !t.isPopular);

  const handleSelectTemplate = (template: MCPServerTemplate) => {
    const formData: MCPServerFormData = {
      name: template.name,
      description: template.description,
      url: template.url,
      type: template.type,
      isActive: true
    };
    onSelectTemplate(formData);
    onClose();
  };

  const getTypeConfig = (type: string) => {
    switch (type) {
      case 'industry':
        return { color: 'text-blue-600 dark:text-blue-400', bgColor: 'bg-blue-100 dark:bg-blue-900/20', icon: '🏢' };
      case 'role':
        return { color: 'text-green-600 dark:text-green-400', bgColor: 'bg-green-100 dark:bg-green-900/20', icon: '👤' };
      case 'company':
        return { color: 'text-purple-600 dark:text-purple-400', bgColor: 'bg-purple-100 dark:bg-purple-900/20', icon: '🏬' };
      case 'custom':
        return { color: 'text-orange-600 dark:text-orange-400', bgColor: 'bg-orange-100 dark:bg-orange-900/20', icon: '⚙️' };
      default:
        return { color: 'text-slate-600 dark:text-slate-400', bgColor: 'bg-slate-100 dark:bg-slate-800', icon: '📄' };
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">
              Server Templates
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Choose from pre-configured MCP servers
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Filters */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="flex-1">
              <input
                type="text"
                placeholder="Search templates..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Category Filter */}
            <div className="sm:w-48">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category === 'all' ? 'All Categories' : category}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Templates */}
        <div className="flex-1 overflow-y-auto p-6">
          {popularTemplates.length > 0 && (
            <>
              <div className="flex items-center mb-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100">Popular Templates</h3>
                <div className="ml-2 px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full">
                  Featured
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {popularTemplates.map((template) => {
                  const typeConfig = getTypeConfig(template.type);
                  return (
                    <div
                      key={template.id}
                      className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleSelectTemplate(template)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-lg ${typeConfig.bgColor}`}>
                            <span className="text-sm">{typeConfig.icon}</span>
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                              {template.name}
                            </h4>
                            <span className={`text-xs px-2 py-1 rounded-full ${typeConfig.bgColor} ${typeConfig.color} capitalize`}>
                              {template.type}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
                        {template.description}
                      </p>

                      <div className="space-y-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <strong>Tools:</strong> {template.requiredTools.join(', ')}
                        </div>
                        
                        {template.setupInstructions && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong>Setup:</strong> {template.setupInstructions}
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
                          Use This Template →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {otherTemplates.length > 0 && (
            <>
              <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-4">
                {popularTemplates.length > 0 ? 'More Templates' : 'Available Templates'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {otherTemplates.map((template) => {
                  const typeConfig = getTypeConfig(template.type);
                  return (
                    <div
                      key={template.id}
                      className="border border-slate-200 dark:border-slate-700 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer"
                      onClick={() => handleSelectTemplate(template)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div className={`p-2 rounded-lg ${typeConfig.bgColor}`}>
                            <span className="text-sm">{typeConfig.icon}</span>
                          </div>
                          <div>
                            <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                              {template.name}
                            </h4>
                            <span className={`text-xs px-2 py-1 rounded-full ${typeConfig.bgColor} ${typeConfig.color} capitalize`}>
                              {template.type}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <p className="text-sm text-slate-600 dark:text-slate-300 mb-3 leading-relaxed">
                        {template.description}
                      </p>

                      <div className="space-y-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <strong>Tools:</strong> {template.requiredTools.join(', ')}
                        </div>
                        
                        {template.setupInstructions && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            <strong>Setup:</strong> {template.setupInstructions}
                          </div>
                        )}
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                        <button className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300">
                          Use This Template →
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {filteredTemplates.length === 0 && (
            <div className="text-center py-8">
              <div className="text-slate-400 dark:text-slate-500 mb-2">
                <svg className="w-12 h-12 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.47.881-6.08 2.33l-.78.78a.5.5 0 01-.7 0l-.78-.78C3.47 16.881 2.34 16 2 15.918V6.082a.5.5 0 01.5-.5h19a.5.5 0 01.5.5v9.836z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">No templates found</h3>
              <p className="text-slate-500 dark:text-slate-400">
                Try adjusting your search or category filter.
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Can't find what you need? Try creating a custom server.
            </p>
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MCPServerTemplates;