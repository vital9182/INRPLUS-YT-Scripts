
import React from 'react';
import { SparklesIcon } from './icons';
import type { ScriptLength } from '../App';

interface InputFormProps {
  topic: string;
  setTopic: (topic: string) => void;
  scriptLength: ScriptLength;
  setScriptLength: (length: ScriptLength) => void;
  onGenerate: () => void;
  isLoading: boolean;
}

const exampleTopics = [
  "Bank Valuation Shock",
  "Why Won't Banks Accept My Income?",
  "School Owners: The Loan Trap",
  "Agent Mistake Costing a Year",
  "STOP Collateral for Machinery Loans"
];

const scriptLengthOptions: { id: ScriptLength; label: string }[] = [
    { id: 'short', label: 'Short' },
    { id: 'medium', label: 'Medium' },
    { id: 'long', label: 'Long' },
];

export const InputForm: React.FC<InputFormProps> = ({ 
    topic, 
    setTopic, 
    scriptLength,
    setScriptLength,
    onGenerate, 
    isLoading 
}) => {
  const handleTopicClick = (example: string) => {
    setTopic(example);
  };
    
  return (
    <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 shadow-lg flex flex-col gap-6">
      <div>
        <label htmlFor="topic-input" className="block text-lg font-semibold mb-2 text-slate-300">
          Script Topic
        </label>
        <p className="text-slate-400 mb-4 text-sm">
          Enter a loan category or customer problem. For example: "funding for a new factory" or "unverified income".
        </p>
        <textarea
          id="topic-input"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="e.g., Plant & Machinery Loan"
          className="w-full h-28 p-3 bg-slate-900 border border-slate-600 rounded-md focus:ring-2 focus:ring-sky-500 focus:outline-none transition duration-200 resize-none"
          disabled={isLoading}
        />
      </div>

      <div>
        <label className="block text-lg font-semibold mb-3 text-slate-300">
          Script Length
        </label>
        <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-600" role="radiogroup">
          {scriptLengthOptions.map((option) => (
            <button
              key={option.id}
              onClick={() => setScriptLength(option.id)}
              disabled={isLoading}
              role="radio"
              aria-checked={scriptLength === option.id}
              className={`w-full text-center px-3 py-2 text-sm font-medium rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-900
                ${scriptLength === option.id 
                  ? 'bg-sky-600 text-white shadow' 
                  : 'bg-transparent text-slate-400 hover:bg-slate-700'
                }
                ${isLoading ? 'cursor-not-allowed opacity-50' : ''}
              `}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      
      <div>
        <h3 className="text-md font-semibold mb-3 text-slate-300">Or try an example:</h3>
        <div className="flex flex-wrap gap-2">
          {exampleTopics.map((example) => (
            <button
              key={example}
              onClick={() => handleTopicClick(example)}
              disabled={isLoading}
              className="px-3 py-1.5 bg-slate-700 text-slate-300 text-sm rounded-full hover:bg-slate-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={onGenerate}
        disabled={isLoading}
        className="w-full flex items-center justify-center gap-2 bg-sky-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-sky-500 disabled:bg-slate-600 disabled:cursor-not-allowed transition-all duration-200 transform active:scale-95"
      >
        {isLoading ? (
          <>
            <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
            Generating...
          </>
        ) : (
          <>
            <SparklesIcon />
            Generate Script
          </>
        )}
      </button>
    </div>
  );
};
