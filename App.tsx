
import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { InputForm } from './components/InputForm';
import { OutputDisplay } from './components/OutputDisplay';
import { generateScript, generateSpeech, generateStoryboard, rateScripts, StoryboardScene, ScriptRating } from './services/geminiService';

export type ScriptLength = 'short' | 'medium' | 'long';

const App: React.FC = () => {
  const [topic, setTopic] = useState<string>('');
  const [scriptLength, setScriptLength] = useState<ScriptLength>('short');
  
  // New State: Array of scripts and ratings
  const [generatedScripts, setGeneratedScripts] = useState<string[]>([]);
  const [ratings, setRatings] = useState<ScriptRating[] | null>(null);
  const [selectedScriptIndex, setSelectedScriptIndex] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [isRatingLoading, setIsRatingLoading] = useState<boolean>(false);

  // State for audio generation
  const [audioBase64, setAudioBase64] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  // State for storyboard
  const [storyboard, setStoryboard] = useState<StoryboardScene[]>([]);
  const [isStoryboardLoading, setIsStoryboardLoading] = useState<boolean>(false);
  const [storyboardError, setStoryboardError] = useState<string | null>(null);

  const handleGenerateScript = useCallback(async () => {
    if (!topic.trim()) {
      setError('Please enter a topic to generate scripts.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setGeneratedScripts([]);
    setRatings(null);
    setSelectedScriptIndex(null);
    
    // Reset downstream states
    setAudioBase64(null);
    setAudioError(null);
    setStoryboard([]);
    setStoryboardError(null);

    try {
      const scripts = await generateScript(topic, scriptLength);
      setGeneratedScripts(scripts);
    } catch (err) {
      setError(
        'Sorry, something went wrong while generating scripts. Please try again.'
      );
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [topic, scriptLength]);

  const handleRateScripts = useCallback(async () => {
    if (generatedScripts.length === 0) return;

    setIsRatingLoading(true);
    try {
        const ratingsResult = await rateScripts(generatedScripts);
        setRatings(ratingsResult);
        
        // Automatically select the best script
        const best = ratingsResult.find(r => r.best);
        if (best) {
            setSelectedScriptIndex(best.index);
        } else {
            setSelectedScriptIndex(0);
        }
    } catch (err) {
        setError('Failed to rate scripts.');
        console.error(err);
    } finally {
        setIsRatingLoading(false);
    }
  }, [generatedScripts]);

  const handleSelectScript = (index: number) => {
      setSelectedScriptIndex(index);
      // Reset audio/storyboard when switching scripts (optional, but cleaner)
      setAudioBase64(null);
      setStoryboard([]);
  };

  const handleGenerateAudio = useCallback(async () => {
    if (selectedScriptIndex === null || !generatedScripts[selectedScriptIndex]) return;

    setIsAudioLoading(true);
    setAudioError(null);
    try {
      const audioData = await generateSpeech(generatedScripts[selectedScriptIndex]);
      setAudioBase64(audioData);
    } catch (err) {
      setAudioError(
        'Failed to generate audio. Please try again.'
      );
      console.error(err);
    } finally {
      setIsAudioLoading(false);
    }
  }, [generatedScripts, selectedScriptIndex]);

  const handleGenerateStoryboard = useCallback(async () => {
    if (selectedScriptIndex === null || !generatedScripts[selectedScriptIndex]) return;

    setIsStoryboardLoading(true);
    setStoryboardError(null);
    try {
        const scenes = await generateStoryboard(generatedScripts[selectedScriptIndex]);
        setStoryboard(scenes);
    } catch (err) {
        setStoryboardError("Failed to generate storyboard.");
        console.error(err);
    } finally {
        setIsStoryboardLoading(false);
    }
  }, [generatedScripts, selectedScriptIndex]);

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans">
      <Header />
      <main className="container mx-auto p-4 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <InputForm
            topic={topic}
            setTopic={setTopic}
            scriptLength={scriptLength}
            setScriptLength={setScriptLength}
            onGenerate={handleGenerateScript}
            isLoading={isLoading}
          />
          <OutputDisplay
            scripts={generatedScripts}
            ratings={ratings}
            selectedScriptIndex={selectedScriptIndex}
            onSelectScript={handleSelectScript}
            onRateScripts={handleRateScripts}
            isRatingLoading={isRatingLoading}
            isLoading={isLoading}
            error={error}
            onGenerateAudio={handleGenerateAudio}
            isAudioLoading={isAudioLoading}
            audioBase64={audioBase64}
            audioError={audioError}
            onGenerateStoryboard={handleGenerateStoryboard}
            isStoryboardLoading={isStoryboardLoading}
            storyboard={storyboard}
            storyboardError={storyboardError}
          />
        </div>
      </main>
    </div>
  );
};

export default App;
