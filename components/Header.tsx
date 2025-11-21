
import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700/50 sticky top-0 z-10">
      <div className="container mx-auto px-4 py-4 md:px-8">
        <h1 className="text-2xl font-bold text-white">
          <span className="text-sky-400">INR Plus</span> Script Engine
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Generate Hinglish scripts for YouTube Shorts
        </p>
      </div>
    </header>
  );
};
