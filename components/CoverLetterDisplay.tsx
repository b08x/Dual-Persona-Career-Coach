import React, { useState } from 'react';

interface CoverLetterDisplayProps {
  coverLetter: string;
}

const CoverLetterDisplay: React.FC<CoverLetterDisplayProps> = ({ coverLetter }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(coverLetter);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Your Custom Cover Letter</h2>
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
          {coverLetter}
        </pre>
      </div>
       <div className="text-center pt-4">
        <p className="text-slate-500 dark:text-slate-400">You've completed the session! You can start a new one using the sidebar.</p>
      </div>
    </div>
  );
};

export default CoverLetterDisplay;