
import React from 'react';
import { ResumeFeedback } from '../types';
import PersonaCard from './PersonaCard';

interface FeedbackSelectorProps {
  feedback: ResumeFeedback;
  selectedFeedback: string[];
  setSelectedFeedback: React.Dispatch<React.SetStateAction<string[]>>;
  onNext: () => void;
  onReset: () => void;
}

const FeedbackSelector: React.FC<FeedbackSelectorProps> = ({ feedback, selectedFeedback, setSelectedFeedback, onNext, onReset }) => {
  const handleCheckboxChange = (item: string) => {
    setSelectedFeedback(prev => 
      prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item]
    );
  };

  const isNextDisabled = selectedFeedback.length === 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">Actionable Resume Feedback</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Select the feedback you'd like to apply to your resume.</p>
        <div className="space-y-4">
          {feedback.feedback.map((item, index) => (
            <label key={index} className="flex items-start p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
              <input
                type="checkbox"
                checked={selectedFeedback.includes(item)}
                onChange={() => handleCheckboxChange(item)}
                className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1"
              />
              <span className="ml-4 text-slate-700 dark:text-slate-300">{item}</span>
            </label>
          ))}
        </div>
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800 dark:text-slate-100">Why This Matters</h2>
        <div className="grid md:grid-cols-2 gap-8">
            <PersonaCard persona="Oliver" content={feedback.strategicAnalysis.oliversPerspective} />
            <PersonaCard persona="Steve" content={feedback.strategicAnalysis.stevesPerspective} />
        </div>
      </div>

      <div className="flex justify-center items-center gap-4 pt-4">
        <button 
          onClick={onReset}
          className="px-6 py-2 text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
        >
          Start Over
        </button>
        <button 
          onClick={onNext}
          disabled={isNextDisabled}
          className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors"
        >
          Draft My Resume
        </button>
      </div>
    </div>
  );
};

export default FeedbackSelector;
