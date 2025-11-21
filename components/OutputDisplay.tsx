
import React, { useState, useEffect, useRef } from 'react';
import { CopyIcon, CheckIcon, SpeakerIcon, PlayIcon, PauseIcon, DownloadIcon, FilmIcon, FileTextIcon, SparklesIcon, TrophyIcon, StarIcon } from './icons';
import { decode, decodeAudioData, createDownloadableWav, createDownloadableMp3 } from '../utils/audioUtils';
import { StoryboardScene, ScriptRating } from '../services/geminiService';

interface OutputDisplayProps {
  scripts: string[];
  ratings: ScriptRating[] | null;
  selectedScriptIndex: number | null;
  onSelectScript: (index: number) => void;
  onRateScripts: () => void;
  isRatingLoading: boolean;
  isLoading: boolean;
  error: string | null;
  onGenerateAudio: () => void;
  isAudioLoading: boolean;
  audioBase64: string | null;
  audioError: string | null;
  onGenerateStoryboard: () => void;
  isStoryboardLoading: boolean;
  storyboard: StoryboardScene[];
  storyboardError: string | null;
}

const SkeletonLoader: React.FC = () => (
    <div className="grid gap-4 md:grid-cols-1">
        {[1, 2, 3].map(i => (
            <div key={i} className="p-4 border border-slate-700 rounded-lg bg-slate-800/50 space-y-3 animate-pulse">
                <div className="h-4 bg-slate-700 rounded w-1/3"></div>
                <div className="h-3 bg-slate-700 rounded w-full"></div>
                <div className="h-3 bg-slate-700 rounded w-5/6"></div>
                <div className="h-3 bg-slate-700 rounded w-4/5"></div>
            </div>
        ))}
    </div>
);

const StoryboardSkeleton: React.FC = () => (
    <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => (
            <div key={i} className="flex gap-4 p-3 border border-slate-700 rounded-lg bg-slate-800/50">
                <div className="w-24 h-16 bg-slate-700 rounded flex-shrink-0"></div>
                <div className="flex-1 space-y-2">
                    <div className="h-3 bg-slate-700 rounded w-full"></div>
                    <div className="h-3 bg-slate-700 rounded w-3/4"></div>
                </div>
            </div>
        ))}
    </div>
);

export const OutputDisplay: React.FC<OutputDisplayProps> = ({ 
    scripts, 
    ratings,
    selectedScriptIndex,
    onSelectScript,
    onRateScripts,
    isRatingLoading,
    isLoading, 
    error,
    onGenerateAudio,
    isAudioLoading,
    audioBase64,
    audioError,
    onGenerateStoryboard,
    isStoryboardLoading,
    storyboard,
    storyboardError
}) => {
  const [activeTab, setActiveTab] = useState<'script' | 'storyboard'>('script');
  const [isCopied, setIsCopied] = useState<number | null>(null);
  const [isStoryboardCopied, setIsStoryboardCopied] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  useEffect(() => {
    return () => {
      audioSourceRef.current?.stop();
      audioContextRef.current?.close();
    };
  }, []);
  
  useEffect(() => {
    if (scripts.length > 0) {
        setIsCopied(null);
        setIsStoryboardCopied(false);
        if (audioSourceRef.current) {
            audioSourceRef.current.stop();
            audioSourceRef.current = null;
        }
        setIsPlaying(false);
        setActiveTab('script');
    }
  }, [scripts]);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setIsCopied(index);
    setTimeout(() => setIsCopied(null), 2000);
  };

  const handleCopyStoryboard = () => {
    if (storyboard.length === 0) return;
    
    const textToCopy = storyboard.map(scene => 
        `Scene ${scene.sceneNumber}\nScript: "${scene.scriptSegment}"\nVisual Direction: ${scene.visualDescription}`
    ).join('\n\n-------------------\n\n');

    navigator.clipboard.writeText(textToCopy);
    setIsStoryboardCopied(true);
    setTimeout(() => setIsStoryboardCopied(false), 2000);
  };
  
  const handlePlayPause = async () => {
    if (!audioBase64) return;

    if (isPlaying && audioSourceRef.current) {
        audioSourceRef.current.stop();
        setIsPlaying(false);
        return;
    }

    try {
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        
        const audioBuffer = await decodeAudioData(
            decode(audioBase64),
            audioContextRef.current,
            24000,
            1
        );
        
        const source = audioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContextRef.current.destination);
        
        source.onended = () => {
            setIsPlaying(false);
            audioSourceRef.current = null;
        };

        source.start();
        audioSourceRef.current = source;
        setIsPlaying(true);
    } catch (e) {
        console.error("Error playing audio:", e);
        setIsPlaying(false);
    }
  };

  const handleDownload = () => {
    if (!audioBase64) return;
    try {
      // Try generating MP3 first
      let blob: Blob;
      let ext = 'mp3';
      
      try {
         blob = createDownloadableMp3(audioBase64);
      } catch (mp3Err) {
         console.warn("MP3 encoding failed or library missing, falling back to WAV", mp3Err);
         blob = createDownloadableWav(audioBase64);
         ext = 'wav';
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `inr-plus-script.${ext}`;
      document.body.appendChild(a);
      a.click();
      URL.revokeObjectURL(url);
      a.remove();
    } catch (e) {
      console.error("Error creating audio file for download:", e);
    }
  };

  const hasScripts = scripts.length > 0;
  const isScriptSelected = selectedScriptIndex !== null;

  return (
    <div className="bg-slate-800 rounded-lg border border-slate-700 shadow-lg min-h-[600px] flex flex-col overflow-hidden">
        {/* Tabs Header */}
        <div className="flex border-b border-slate-700 bg-slate-800/50">
            <button 
                onClick={() => setActiveTab('script')}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors
                    ${activeTab === 'script' 
                        ? 'text-sky-400 border-b-2 border-sky-400 bg-slate-700/30' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/20'
                    }`}
            >
                <FileTextIcon />
                Script Options
            </button>
            <button 
                onClick={() => setActiveTab('storyboard')}
                disabled={!isScriptSelected || isLoading}
                className={`flex-1 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors
                    ${activeTab === 'storyboard' 
                        ? 'text-sky-400 border-b-2 border-sky-400 bg-slate-700/30' 
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/20'
                    }
                    ${(!isScriptSelected || isLoading) ? 'opacity-50 cursor-not-allowed' : ''}
                `}
            >
                <FilmIcon />
                Storyboard
            </button>
        </div>

        {/* Content Area */}
        <div className="flex-grow p-4 md:p-6 overflow-y-auto max-h-[700px]">
            {isLoading ? (
                <SkeletonLoader />
            ) : error ? (
                <div className="h-full flex items-center justify-center">
                   <p className="text-red-400 text-center">{error}</p>
                </div>
            ) : !hasScripts ? (
                 <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3">
                    <SparklesIcon className="w-12 h-12 opacity-20" />
                    <p>Your generated scripts will appear here.</p>
                 </div>
            ) : (
                <>
                    {activeTab === 'script' && (
                        <div className="space-y-6 animate-in fade-in duration-300">
                            
                            {/* Header Action Area */}
                            <div className="flex justify-between items-center pb-2 border-b border-slate-700/50">
                                <h2 className="text-lg font-semibold text-white">
                                    Generated Options
                                </h2>
                                {!ratings && (
                                    <button
                                        onClick={onRateScripts}
                                        disabled={isRatingLoading}
                                        className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50"
                                    >
                                        {isRatingLoading ? (
                                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        ) : (
                                            <TrophyIcon className="w-4 h-4" />
                                        )}
                                        Rate Scripts
                                    </button>
                                )}
                            </div>

                            {/* Scripts List */}
                            <div className="space-y-4">
                                {scripts.map((script, idx) => {
                                    const rating = ratings?.find(r => r.index === idx);
                                    const isSelected = selectedScriptIndex === idx;
                                    const isBest = rating?.best;

                                    return (
                                        <div 
                                            key={idx} 
                                            onClick={() => onSelectScript(idx)}
                                            className={`relative p-4 rounded-lg border cursor-pointer transition-all duration-200 group
                                                ${isSelected 
                                                    ? 'bg-sky-900/20 border-sky-500 ring-1 ring-sky-500/50' 
                                                    : 'bg-slate-800/50 border-slate-700 hover:border-slate-500 hover:bg-slate-800'
                                                }
                                            `}
                                        >
                                            {/* Selection Marker */}
                                            <div className="flex justify-between items-start mb-2">
                                                <div className="flex items-center gap-3">
                                                    <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded 
                                                        ${isSelected ? 'bg-sky-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
                                                        Option {idx + 1}
                                                    </span>
                                                    {isBest && (
                                                        <span className="flex items-center gap-1 text-xs font-bold text-yellow-400 bg-yellow-400/10 px-2 py-0.5 rounded border border-yellow-400/20">
                                                            <TrophyIcon className="w-3 h-3" />
                                                            Best Script
                                                        </span>
                                                    )}
                                                </div>
                                                {rating && (
                                                    <div className="flex items-center gap-1 text-sm font-medium text-slate-300 bg-slate-900/50 px-2 py-1 rounded">
                                                        <StarIcon className="w-3 h-3 text-yellow-500" />
                                                        {rating.score}/100
                                                    </div>
                                                )}
                                            </div>

                                            {/* Script Content Preview */}
                                            <p className="text-slate-300 whitespace-pre-wrap text-sm leading-relaxed line-clamp-3 group-hover:line-clamp-none transition-all">
                                                {script}
                                            </p>

                                            {/* Expanded View for Selected Script */}
                                            {isSelected && (
                                                <div className="mt-4 pt-4 border-t border-slate-700/50 animate-in fade-in slide-in-from-top-2 duration-200">
                                                    {rating && (
                                                        <p className="text-xs text-indigo-300 mb-3 bg-indigo-900/20 p-2 rounded border border-indigo-500/30">
                                                            <span className="font-bold">Analysis:</span> {rating.reasoning}
                                                        </p>
                                                    )}

                                                    <div className="flex flex-wrap gap-2">
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleCopy(script, idx);
                                                            }}
                                                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-xs text-white transition-colors"
                                                        >
                                                            {isCopied === idx ? <CheckIcon /> : <CopyIcon />}
                                                            {isCopied === idx ? 'Copied!' : 'Copy Text'}
                                                        </button>

                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                onGenerateAudio();
                                                            }}
                                                            disabled={isAudioLoading}
                                                            className="flex items-center gap-2 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 rounded text-xs text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            {isAudioLoading ? (
                                                                <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                            ) : (
                                                                <SpeakerIcon />
                                                            )}
                                                            Generate Audio
                                                        </button>

                                                        {audioBase64 && (
                                                            <>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handlePlayPause();
                                                                    }}
                                                                    className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded text-xs text-white transition-colors"
                                                                >
                                                                    {isPlaying ? <PauseIcon /> : <PlayIcon />}
                                                                    {isPlaying ? 'Pause' : 'Play'}
                                                                </button>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDownload();
                                                                    }}
                                                                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 rounded text-xs text-white transition-colors"
                                                                >
                                                                    <DownloadIcon />
                                                                    MP3
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                    
                                                    {audioError && (
                                                        <p className="text-red-400 text-xs mt-2">{audioError}</p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeTab === 'storyboard' && (
                         <div className="space-y-6 animate-in fade-in duration-300">
                            <div className="flex justify-between items-center pb-2 border-b border-slate-700/50">
                                <h2 className="text-lg font-semibold text-white">
                                    Visual Storyboard
                                </h2>
                                <div className="flex gap-2">
                                    {storyboard.length === 0 && !isStoryboardLoading && (
                                        <button
                                            onClick={onGenerateStoryboard}
                                            className="flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-md text-sm font-medium transition-colors"
                                        >
                                            <FilmIcon className="w-4 h-4" />
                                            Generate Storyboard
                                        </button>
                                    )}
                                    {storyboard.length > 0 && (
                                        <button
                                            onClick={handleCopyStoryboard}
                                            className="flex items-center gap-2 px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-md text-sm font-medium transition-colors"
                                        >
                                            {isStoryboardCopied ? <CheckIcon /> : <CopyIcon />}
                                            {isStoryboardCopied ? 'Copied!' : 'Copy Storyboard'}
                                        </button>
                                    )}
                                </div>
                            </div>

                            {isStoryboardLoading ? (
                                <StoryboardSkeleton />
                            ) : storyboardError ? (
                                <p className="text-red-400 text-center py-8">{storyboardError}</p>
                            ) : storyboard.length > 0 ? (
                                <div className="space-y-6">
                                    {storyboard.map((scene, idx) => (
                                        <div key={idx} className="flex flex-col md:flex-row gap-4 p-4 rounded-lg bg-slate-700/30 border border-slate-700">
                                            <div className="flex-shrink-0 flex items-center justify-center w-full md:w-32 h-24 bg-slate-800 rounded-lg border border-slate-600">
                                                <span className="text-slate-500 font-bold text-xl">Scene {scene.sceneNumber}</span>
                                            </div>
                                            <div className="flex-1 space-y-2">
                                                <div className="bg-slate-900/50 p-3 rounded border border-slate-700/50">
                                                    <p className="text-slate-300 text-sm italic">"{scene.scriptSegment}"</p>
                                                </div>
                                                <div className="text-slate-200 text-sm">
                                                    <span className="text-sky-400 font-semibold uppercase text-xs tracking-wider block mb-1">Visual Direction</span>
                                                    {scene.visualDescription}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-3">
                                    <FilmIcon className="w-12 h-12 opacity-20" />
                                    <p>Generate a storyboard to visualize your script.</p>
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </div>
    </div>
  );
};
