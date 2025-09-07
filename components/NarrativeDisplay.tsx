
import React from 'react';
import { GeneratedNarrative } from '../types';
import PersonaCard from './PersonaCard';

interface NarrativeDisplayProps {
  narrative: GeneratedNarrative;
  onNext?: () => void;
  onReset: () => void;
}

const NarrativeDisplay: React.FC<NarrativeDisplayProps> = ({ narrative, onNext, onReset }) => {
  const { corporateNarrative, strategicAnalysis } = narrative;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      {/* Summary */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-3">Polished Project Summary</h2>
        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{corporateNarrative.summary}</p>
      </div>

      {/* Key Experience Breakdown */}
      <div>
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800 dark:text-slate-100">Key Experience Breakdown</h2>
        <div className="space-y-4">
          {corporateNarrative.keyExperienceBreakdown.map((exp, index) => (
            <div key={index} className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-lg transition-shadow hover:shadow-xl">
              <div className="border-b border-slate-200 dark:border-slate-700 pb-3 mb-3">
                <p className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase">The Raw Truth</p>
                <p className="text-slate-600 dark:text-slate-300 italic">"{exp.rawTruth}"</p>
              </div>
              <div className="border-b border-slate-200 dark:border-slate-700 pb-3 mb-3">
                <p className="text-sm font-semibold text-blue-500 dark:text-blue-400 uppercase">Corporate Framing</p>
                <p className="text-slate-800 dark:text-slate-100 font-medium">"{exp.corporateFraming}"</p>
              </div>
              <div>
                <p className="text-sm font-semibold text-purple-500 dark:text-purple-400 uppercase">Steve's Take</p>
                <p className="text-slate-600 dark:text-slate-300">"{exp.metaCommentary}"</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strategic Analysis */}
      <div>
        <h2 className="text-2xl font-bold text-center mb-6 text-slate-800 dark:text-slate-100">Strategic Analysis</h2>
        <div className="grid md:grid-cols-2 gap-8">
          <PersonaCard persona="Oliver" content={strategicAnalysis.oliversPerspective} />
          <PersonaCard persona="Steve" content={strategicAnalysis.stevesPerspective} />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-center items-center gap-4 pt-4">
         <button 
          onClick={onReset}
          className="px-6 py-2 text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
        >
          Start Over
        </button>
        {onNext && (
          <button 
            onClick={onNext}
            className="px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            Get Resume Feedback
          </button>
        )}
      </div>
    </div>
  );
};

export default NarrativeDisplay;
