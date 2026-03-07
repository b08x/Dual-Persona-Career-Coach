import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-white dark:bg-slate-800 shadow-md flex-shrink-0">
      <div className="px-4 sm:px-6 md:px-8 py-3">
        <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-teal-400">
          Dual-Persona Career Coach
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          With Oliver, the Strategist, and Steve, the Realist.
        </p>
      </div>
    </header>
  );
};

export default Header;