
import React from 'react';
import OliverIcon from './icons/OliverIcon';
import SteveIcon from './icons/SteveIcon';

interface PersonaCardProps {
  persona: 'Oliver' | 'Steve';
  content: string;
}

const personaConfig = {
  Oliver: {
    title: "Oliver's Perspective",
    icon: <OliverIcon />,
    borderColor: 'border-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
  },
  Steve: {
    title: "Steve's Perspective",
    icon: <SteveIcon />,
    borderColor: 'border-purple-400',
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
  },
};

const PersonaCard: React.FC<PersonaCardProps> = ({ persona, content }) => {
  const config = personaConfig[persona];

  return (
    <div className={`p-6 rounded-xl shadow-lg border-t-4 ${config.borderColor} ${config.bgColor}`}>
      <div className="flex items-center mb-3">
        <div className="w-8 h-8 mr-3">{config.icon}</div>
        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">{config.title}</h3>
      </div>
      <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{content}</p>
    </div>
  );
};

export default PersonaCard;
