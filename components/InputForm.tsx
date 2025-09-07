
import React, { useState } from 'react';
import type { UserInput } from '../types';

interface InputFormProps {
  onSubmit: (data: UserInput) => void;
}

const InputForm: React.FC<InputFormProps> = ({ onSubmit }) => {
  const [projectDescription, setProjectDescription] = useState('');
  const [jobTarget, setJobTarget] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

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
      onSubmit({ projectDescription, jobTarget, currentResume });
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
