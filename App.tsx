import React, { useState, useCallback } from 'react';
import { UserInput, GeneratedNarrative, ResumeFeedback, SelectedFeedbackItem } from './types';
import { generateNarrative, generateFeedback, draftResume } from './services/geminiService';
import Header from './components/Header';
import InputForm from './components/InputForm';
import NarrativeDisplay from './components/NarrativeDisplay';
import FeedbackSelector from './components/FeedbackSelector';
import DraftedResume from './components/DraftedResume';
import Loader from './components/Loader';

enum AppStep {
  INPUT = 'INPUT',
  NARRATIVE = 'NARRATIVE',
  FEEDBACK = 'FEEDBACK',
  DRAFT = 'DRAFT',
}

export default function App() {
  const [step, setStep] = useState<AppStep>(AppStep.INPUT);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  
  const [userInput, setUserInput] = useState<UserInput | null>(null);
  const [narrative, setNarrative] = useState<GeneratedNarrative | null>(null);
  const [feedback, setFeedback] = useState<ResumeFeedback | null>(null);
  const [selectedFeedback, setSelectedFeedback] = useState<SelectedFeedbackItem[]>([]);
  const [draft, setDraft] = useState<string>('');

  const handleReset = () => {
    setStep(AppStep.INPUT);
    setIsLoading(false);
    setError(null);
    setUserInput(null);
    setNarrative(null);
    setFeedback(null);
    setSelectedFeedback([]);
    setDraft('');
  };

  const handleNarrativeGeneration = useCallback(async (input: UserInput) => {
    setIsLoading(true);
    setLoadingMessage('Oliver and Steve are analyzing your experience...');
    setError(null);
    setUserInput(input);
    try {
      const result = await generateNarrative(input);
      setNarrative(result);
      setStep(AppStep.NARRATIVE);
    } catch (e) {
      setError('An error occurred while generating the narrative. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleFeedbackGeneration = useCallback(async () => {
    if (!narrative || !userInput?.currentResume) return;
    setIsLoading(true);
    setLoadingMessage('The coaches are now reviewing your resume...');
    setError(null);
    try {
      const result = await generateFeedback(narrative, userInput.currentResume);
      setFeedback(result);
      setStep(AppStep.FEEDBACK);
    } catch (e) {
      setError('An error occurred while generating feedback. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [narrative, userInput]);

  const handleResumeDrafting = useCallback(async () => {
    if (!userInput?.currentResume || selectedFeedback.length === 0) return;
    setIsLoading(true);
    setLoadingMessage('The final resume is being drafted...');
    setError(null);
    try {
      const result = await draftResume(userInput.currentResume, selectedFeedback, narrative);
      setDraft(result);
      setStep(AppStep.DRAFT);
    } catch (e) {
      setError('An error occurred while drafting the resume. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [userInput, selectedFeedback, narrative]);

  const renderContent = () => {
    if (isLoading) {
      return <Loader message={loadingMessage} />;
    }

    if (error) {
      return (
        <div className="text-center p-8 bg-red-100 border border-red-400 text-red-700 rounded-lg">
          <p className="text-xl font-semibold">Something went wrong</p>
          <p className="mt-2">{error}</p>
          <button
            onClick={handleReset}
            className="mt-4 px-6 py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-700 transition-colors"
          >
            Start Over
          </button>
        </div>
      );
    }

    switch (step) {
      case AppStep.INPUT:
        return <InputForm onSubmit={handleNarrativeGeneration} />;
      case AppStep.NARRATIVE:
        return narrative && userInput && (
          <NarrativeDisplay
            narrative={narrative}
            onNext={userInput.currentResume ? handleFeedbackGeneration : undefined}
            onReset={handleReset}
          />
        );
      case AppStep.FEEDBACK:
        return feedback && (
          <FeedbackSelector
            feedback={feedback}
            selectedFeedback={selectedFeedback}
            setSelectedFeedback={setSelectedFeedback}
            onNext={handleResumeDrafting}
            onReset={handleReset}
          />
        );
      case AppStep.DRAFT:
        return <DraftedResume resume={draft} onReset={handleReset} />;
      default:
        return <InputForm onSubmit={handleNarrativeGeneration} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans">
      <Header />
      <main className="container mx-auto px-4 py-8">
        {renderContent()}
      </main>
    </div>
  );
}