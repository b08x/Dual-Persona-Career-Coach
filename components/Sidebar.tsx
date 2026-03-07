import React from 'react';
import { AppStep } from '../App';
import InputIcon from './icons/InputIcon';
import NarrativeIcon from './icons/NarrativeIcon';
import FeedbackIcon from './icons/FeedbackIcon';
import ResumeIcon from './icons/ResumeIcon';
import CoverLetterIcon from './icons/CoverLetterIcon';
import OliverIcon from './icons/OliverIcon';
import SteveIcon from './icons/SteveIcon';


interface SidebarProps {
  activeStep: AppStep;
  setStep: (step: AppStep) => void;
  unlockedSteps: Record<AppStep, boolean>;
  onReset: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeStep, setStep, unlockedSteps, onReset }) => {
  const navItems = [
    { step: AppStep.INPUT, label: 'User Input', icon: <InputIcon /> },
    { step: AppStep.NARRATIVE, label: 'Career Narrative', icon: <NarrativeIcon /> },
    { step: AppStep.FEEDBACK, label: 'Resume Feedback', icon: <FeedbackIcon /> },
    { step: AppStep.DRAFT, label: 'Drafted Resume', icon: <ResumeIcon /> },
    { step: AppStep.COVER_LETTER, label: 'Cover Letter', icon: <CoverLetterIcon /> },
  ];

  return (
    <aside className="w-64 bg-white dark:bg-slate-800 flex-shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-700">
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <span className="w-6 h-6"><OliverIcon /></span> 
            <span className="w-6 h-6"><SteveIcon /></span>
            <span>Coaches</span>
        </h2>
      </div>
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map(item => {
            const isActive = activeStep === item.step;
            const isUnlocked = unlockedSteps[item.step];
            
            return (
              <li key={item.step}>
                <button
                  onClick={() => setStep(item.step)}
                  disabled={!isUnlocked}
                  className={`w-full flex items-center text-left p-3 rounded-lg transition-colors text-sm font-medium
                    ${isActive 
                      ? 'bg-blue-500 text-white shadow' 
                      : isUnlocked 
                      ? 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                      : 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
                    }
                  `}
                >
                  <span className={`w-5 h-5 mr-3 ${isActive ? 'text-white' : isUnlocked ? 'text-blue-500' : 'text-slate-400 dark:text-slate-600'}`}>
                    {item.icon}
                  </span>
                  {item.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="p-4 border-t border-slate-200 dark:border-slate-700">
        <button
          onClick={onReset}
          className="w-full px-4 py-2 text-slate-600 dark:text-slate-300 bg-slate-200 dark:bg-slate-700 font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
        >
          Start New Session
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
