import React from 'react';
import { ResumeFeedback, SelectedFeedbackItem, MCPFeedbackEnhancement, MCPSearchState, UserInput } from '../types';
import PersonaCard from './PersonaCard';
import FeedbackMCPSearch from './FeedbackMCPSearch';
import { useMCP } from '../hooks/useMCP';

interface FeedbackSelectorProps {
  feedback: ResumeFeedback;
  selectedFeedback: SelectedFeedbackItem[];
  setSelectedFeedback: React.Dispatch<React.SetStateAction<SelectedFeedbackItem[]>>;
  userInput: UserInput;
  onNext: () => void;
  onReset: () => void;
}

const FeedbackSelector: React.FC<FeedbackSelectorProps> = ({ feedback, selectedFeedback, setSelectedFeedback, userInput, onNext, onReset }) => {
  const { isEnabled } = useMCP();
  
  const handleCheckboxChange = (itemText: string) => {
    setSelectedFeedback(prev => {
      const isSelected = prev.some(fb => fb.text === itemText);
      if (isSelected) {
        return prev.filter(fb => fb.text !== itemText);
      } else {
        return [...prev, { 
          text: itemText, 
          example: '',
          mcpEnhancements: [],
          mcpSearchState: {
            isSearching: false,
            hasSearched: false,
            error: null
          }
        }];
      }
    });
  };

  const handleExampleChange = (itemText: string, example: string) => {
    setSelectedFeedback(prev =>
      prev.map(fb => (fb.text === itemText ? { ...fb, example } : fb))
    );
  };

  const handleMCPEnhancementsChange = (itemText: string, enhancements: MCPFeedbackEnhancement[]) => {
    setSelectedFeedback(prev =>
      prev.map(fb => 
        fb.text === itemText 
          ? { ...fb, mcpEnhancements: enhancements }
          : fb
      )
    );
  };

  const handleMCPSearchStateChange = (itemText: string, searchState: MCPSearchState) => {
    setSelectedFeedback(prev =>
      prev.map(fb => 
        fb.text === itemText 
          ? { ...fb, mcpSearchState: searchState }
          : fb
      )
    );
  };

  const isNextDisabled = selectedFeedback.length === 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-fade-in">
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-4">Actionable Resume Feedback</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">Select feedback to apply, and optionally add a specific example to make the result more powerful.</p>
        <div className="space-y-4">
          {feedback.feedback.map((item, index) => {
            const currentSelection = selectedFeedback.find(fb => fb.text === item);
            const isCurrentlySelected = !!currentSelection;

            return (
              <div key={index} className="p-4 bg-slate-50 dark:bg-slate-700/50 rounded-lg transition-colors duration-200">
                <label className="flex items-start cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isCurrentlySelected}
                    onChange={() => handleCheckboxChange(item)}
                    className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 mt-1 flex-shrink-0"
                  />
                  <span className="ml-4 text-slate-700 dark:text-slate-300">{item}</span>
                </label>

                {isCurrentlySelected && (
                  <div className="mt-3 ml-9 slide-in-anim">
                    <label htmlFor={`example-${index}`} className="text-sm font-medium text-slate-500 dark:text-slate-400 block mb-1">
                      Add a supplemental example
                    </label>
                    <textarea
                      id={`example-${index}`}
                      className="w-full p-2 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition text-sm"
                      rows={3}
                      placeholder="e.g., 'Led the migration of the user authentication service from monolith to microservices, reducing latency by 30%.'"
                      value={currentSelection.example}
                      onChange={(e) => handleExampleChange(item, e.target.value)}
                      onClick={(e) => e.stopPropagation()} // Prevent label click from bubbling up and unchecking the box
                    />
                    
                    {isEnabled && (
                      <FeedbackMCPSearch
                        feedbackText={item}
                        userInput={userInput}
                        onEnhancementsChange={(enhancements) => handleMCPEnhancementsChange(item, enhancements)}
                        searchState={currentSelection.mcpSearchState || {
                          isSearching: false,
                          hasSearched: false,
                          error: null
                        }}
                        onSearchStateChange={(searchState) => handleMCPSearchStateChange(item, searchState)}
                      />
                    )}
                  </div>
                )}
              </div>
            );
          })}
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