import React, { useState } from 'react';

interface DraftedResumeProps {
  resume: string;
  onGenerateCoverLetter: () => void;
}

const DraftedResume: React.FC<DraftedResumeProps> = ({ resume, onGenerateCoverLetter }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(resume);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Your New & Improved Resume</h2>
          <button
            onClick={handleCopy}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors ${
              copied
                ? 'bg-green-500 text-white'
                : 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900'
            }`}
          >
            {copied ? 'Copied!' : 'Copy to Clipboard'}
          </button>
        </div>
        <pre className="whitespace-pre-wrap break-words font-sans text-sm bg-slate-50 dark:bg-slate-900/70 p-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300">
          {resume}
        </pre>
      </div>
      <div className="text-center pt-4">
        <button 
          onClick={onGenerateCoverLetter}
          className="px-8 py-3 w-full sm:w-auto bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
        >
          Generate Cover Letter &rarr;
        </button>
      </div>
    </div>
  );
};

export default DraftedResume;