import React, { useState } from 'react';
import type { EnhancedUserInput } from '../types';
import { useMCP } from '../hooks/useMCP';

interface InputFormProps {
  onSubmit: (data: EnhancedUserInput) => void;
}

const InputForm: React.FC<InputFormProps> = ({ onSubmit }) => {
  const [projectDescription, setProjectDescription] = useState('');
  const [jobTarget, setJobTarget] = useState('');
  const [gitRepoUrl, setGitRepoUrl] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isFetchingCommits, setIsFetchingCommits] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);
  const [industryContext, setIndustryContext] = useState('');
  const [selectedKnowledgeBases, setSelectedKnowledgeBases] = useState<string[]>([]);
  const [githubUsername, setGithubUsername] = useState('');
  const [enableGithubAccountAnalysis, setEnableGithubAccountAnalysis] = useState(false);
  const [isAnalyzingGithub, setIsAnalyzingGithub] = useState(false);
  const [githubError, setGithubError] = useState<string | null>(null);
  
  const { isEnabled: mcpEnabled, knowledgeBases, error: mcpError } = useMCP();


  const readFileAsText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit
        setFileError('File is too large (max 1MB).');
        setResumeFile(null);
        e.target.value = ''; // Reset file input
        return;
      }
      setResumeFile(file);
      setFileError(null);
    }
  };

  const handleFetchCommits = async () => {
    setCommitError(null);
    setIsFetchingCommits(true);

    const githubRepoRegex = /github\.com\/([^/]+)\/([^/.\s]+)/;
    const match = gitRepoUrl.match(githubRepoRegex);

    if (!match) {
        setCommitError("Please enter a valid GitHub repository URL (e.g., https://github.com/user/repo).");
        setIsFetchingCommits(false);
        return;
    }

    const [, user, repo] = match;
    const apiUrl = `https://api.github.com/repos/${user}/${repo.replace('.git', '')}/commits?per_page=10`;

    try {
        const response = await fetch(apiUrl);
        if (!response.ok) {
            throw new Error(`Failed to fetch commits. Status: ${response.status}. Is the repository public?`);
        }
        const commits = await response.json();
        
        if (!commits || commits.length === 0) {
            setProjectDescription("No recent commits found in this repository.");
        } else {
            const formattedCommits = commits
                .map((c: any) => `- ${c.commit.message.split('\n')[0]}`) // Get first line of message
                .join('\n');
            setProjectDescription(`Recent commit history:\n${formattedCommits}`);
        }
    } catch (error: any) {
        console.error("Error fetching commits:", error);
        setCommitError(error.message || "An unexpected error occurred while fetching commits.");
    } finally {
        setIsFetchingCommits(false);
    }
  };


  const handleGithubAnalysis = async () => {
    if (!githubUsername.trim()) {
      setGithubError('Please enter a GitHub username');
      return;
    }

    setGithubError(null);
    setIsAnalyzingGithub(true);

    try {
      // Validate GitHub username format
      const usernameRegex = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
      if (!usernameRegex.test(githubUsername)) {
        throw new Error('Invalid GitHub username format');
      }

      // Basic GitHub API check to see if user exists
      const response = await fetch(`https://api.github.com/users/${githubUsername}`);
      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`GitHub user '${githubUsername}' not found`);
        }
        throw new Error(`GitHub API error: ${response.status}`);
      }

      const userData = await response.json();
      const analysisText = `GitHub Account Analysis for ${githubUsername}:\n` +
        `- Name: ${userData.name || 'Not specified'}\n` +
        `- Public Repositories: ${userData.public_repos}\n` +
        `- Followers: ${userData.followers} | Following: ${userData.following}\n` +
        `- Account Created: ${new Date(userData.created_at).getFullYear()}\n` +
        `- Bio: ${userData.bio || 'Not specified'}\n\n` +
        `Note: Full GitHub account analysis will be performed during career coaching with proper MCP integration.`;

      setProjectDescription(prev => 
        prev ? `${prev}\n\n${analysisText}` : analysisText
      );
      setEnableGithubAccountAnalysis(true);

    } catch (error: any) {
      console.error('Error analyzing GitHub account:', error);
      setGithubError(error.message || 'Failed to analyze GitHub account');
    } finally {
      setIsAnalyzingGithub(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (projectDescription && jobTarget) {
      let currentResume = '';
      if (resumeFile) {
        try {
          currentResume = await readFileAsText(resumeFile);
        } catch (error) {
          console.error("Error reading file:", error);
          setFileError('There was an error reading your resume file. Please try another plain text file.');
          return;
        }
      }
      onSubmit({ 
        projectDescription, 
        jobTarget, 
        currentResume, 
        gitRepoUrl,
        selectedKnowledgeBases: selectedKnowledgeBases.length > 0 ? selectedKnowledgeBases : undefined,
        industryContext: industryContext || undefined,
        githubUsername: enableGithubAccountAnalysis && githubUsername ? githubUsername : undefined,
        enableGithubAccountAnalysis
      });
    }
  };

  const isSubmitDisabled = !projectDescription || !jobTarget;

  return (
    <div className="max-w-4xl mx-auto bg-white dark:bg-slate-800 p-8 rounded-xl shadow-lg">
      <h2 className="text-2xl font-bold text-slate-700 dark:text-slate-200 mb-6">Tell Us About Your Project</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="projectDescription" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Your Project's "Honest" Description*
          </label>
          <textarea
            id="projectDescription"
            value={projectDescription}
            onChange={(e) => setProjectDescription(e.target.value)}
            rows={8}
            className="w-full p-3 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            placeholder="Describe what you actually did, struggles and all. No corporate jargon needed... yet."
            required
          />
        </div>
        <div>
          <label htmlFor="jobTarget" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Target Job Description*
          </label>
          <textarea
            id="jobTarget"
            value={jobTarget}
            onChange={(e) => setJobTarget(e.target.value)}
            rows={8}
            className="w-full p-3 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            placeholder="Paste the full job description you're applying for here."
            required
          />
        </div>
        <div>
            <label htmlFor="gitRepoUrl" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Git Repo with Recent Changes (Optional)
            </label>
            <div className="flex items-start sm:items-center flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                <input
                id="gitRepoUrl"
                type="url"
                value={gitRepoUrl}
                onChange={(e) => {
                    setGitRepoUrl(e.target.value);
                    setCommitError(null);
                }}
                className="flex-grow w-full p-3 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                placeholder="https://github.com/your-username/your-project"
                />
                <button
                type="button"
                onClick={handleFetchCommits}
                disabled={!gitRepoUrl || isFetchingCommits}
                className="px-4 py-3 w-full sm:w-auto bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 disabled:bg-slate-100 dark:disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap flex-shrink-0 flex items-center justify-center"
                style={{ minWidth: '130px' }}
                >
                {isFetchingCommits ? (
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                ) : 'Fetch Commits'}
                </button>
            </div>
            {commitError && <p className="text-sm text-red-500 mt-2">{commitError}</p>}
        </div>
        
        {/* GitHub Account Analysis Section */}
        <div className="border-t pt-6">
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-200 mb-4">
            GitHub Account Analysis (Optional)
          </h3>
          <div>
            <label htmlFor="githubUsername" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
              GitHub Username
            </label>
            <div className="flex items-start sm:items-center flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
              <input
                id="githubUsername"
                type="text"
                value={githubUsername}
                onChange={(e) => {
                  setGithubUsername(e.target.value);
                  setGithubError(null);
                }}
                className="flex-grow w-full p-3 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                placeholder="your-github-username"
              />
              <button
                type="button"
                onClick={handleGithubAnalysis}
                disabled={!githubUsername || isAnalyzingGithub}
                className="px-4 py-3 w-full sm:w-auto bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 disabled:bg-slate-100 dark:disabled:bg-slate-700 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap flex-shrink-0 flex items-center justify-center"
                style={{ minWidth: '140px' }}
              >
                {isAnalyzingGithub ? (
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : 'Analyze Account'}
              </button>
            </div>
            {githubError && <p className="text-sm text-red-500 mt-2">{githubError}</p>}
            {enableGithubAccountAnalysis && (
              <div className="mt-2 p-3 bg-green-100 dark:bg-green-900/30 border border-green-400 text-green-700 dark:text-green-300 rounded-lg">
                <p className="text-sm">✓ GitHub account analysis enabled. Full analysis will be performed during coaching.</p>
              </div>
            )}
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Analyze your entire GitHub account for comprehensive skill assessment and portfolio insights
            </p>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
            Your Current Resume (Optional)
          </label>
          <div className="flex items-center space-x-4">
            <label
              htmlFor="resume-upload"
              className="cursor-pointer px-4 py-2 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-600 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
            >
              Choose File
            </label>
            <input id="resume-upload" name="resume-upload" type="file" className="sr-only" onChange={handleFileChange} accept=".txt,.md" />
            <span className="text-sm text-slate-500 dark:text-slate-400">
              {resumeFile ? resumeFile.name : 'No file chosen (.txt, .md only)'}
            </span>
          </div>
          {fileError && <p className="text-sm text-red-500 mt-2">{fileError}</p>}
        </div>
        
        {/* MCP Knowledge Base Integration */}
        {mcpEnabled && (
          <>
            <div className="border-t pt-6">
              <h3 className="text-lg font-medium text-slate-700 dark:text-slate-200 mb-4">
                Knowledge Base Integration
              </h3>
              {mcpError && (
                <div className="mb-4 p-3 bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-400 text-yellow-700 dark:text-yellow-300 rounded-lg">
                  <p className="text-sm">Knowledge base connection issue: {mcpError}</p>
                </div>
              )}
            </div>
            
            <div>
              <label htmlFor="industryContext" className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                Industry Context (Optional)
              </label>
              <input
                id="industryContext"
                type="text"
                value={industryContext}
                onChange={(e) => setIndustryContext(e.target.value)}
                className="w-full p-3 bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                placeholder="e.g., technology, healthcare, finance"
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Help the AI coaches understand your industry for better insights
              </p>
            </div>
            
            {knowledgeBases.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-600 dark:text-slate-300 mb-2">
                  Available Knowledge Sources
                </label>
                <div className="space-y-2">
                  {knowledgeBases.map((kb) => (
                    <label key={kb.id} className="flex items-start space-x-3">
                      <input
                        type="checkbox"
                        checked={selectedKnowledgeBases.includes(kb.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedKnowledgeBases(prev => [...prev, kb.id]);
                          } else {
                            setSelectedKnowledgeBases(prev => prev.filter(id => id !== kb.id));
                          }
                        }}
                        className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 dark:border-slate-600 rounded"
                      />
                      <div className="text-sm">
                        <div className="font-medium text-slate-700 dark:text-slate-200">{kb.name}</div>
                        <div className="text-slate-500 dark:text-slate-400">{kb.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Select knowledge sources to enhance the AI coaches' insights
                </p>
              </div>
            )}
          </>
        )}
        
        <div className="text-right">
          <button
            type="submit"
            disabled={isSubmitDisabled}
            className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
          >
            Let the Coaches Work
          </button>
        </div>
      </form>
    </div>
  );
};

export default InputForm;