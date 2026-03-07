import React, { useState, useCallback, useMemo } from 'react';
import { UserInput, GeneratedNarrative, ResumeFeedback, SelectedFeedbackItem } from './types';
import { generateNarrative, generateFeedback, draftResume, generateCoverLetter } from './services/geminiService';
import Header from './components/Header';
import InputForm from './components/InputForm';
import NarrativeDisplay from './components/NarrativeDisplay';
import FeedbackSelector from './components/FeedbackSelector';
import DraftedResume from './components/DraftedResume';
import CoverLetterDisplay from './components/CoverLetterDisplay';
import Loader from './components/Loader';
import Sidebar from './components/Sidebar';

export enum AppStep {
  INPUT = 'INPUT',
  NARRATIVE = 'NARRATIVE',
  FEEDBACK = 'FEEDBACK',
  DRAFT = 'DRAFT',
  COVER_LETTER = 'COVER_LETTER',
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
  const [coverLetter, setCoverLetter] = useState<string>('');

  const handleReset = () => {
    setStep(AppStep.INPUT);
    setIsLoading(false);
    setError(null);
    setUserInput(null);
    setNarrative(null);
    setFeedback(null);
    setSelectedFeedback([]);
    setDraft('');
    setCoverLetter('');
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

  const handleCoverLetterGeneration = useCallback(async () => {
    if (!draft || !userInput || !narrative) return;
    setIsLoading(true);
    setLoadingMessage('Crafting your cover letter...');
    setError(null);
    try {
      const result = await generateCoverLetter(draft, userInput, narrative);
      setCoverLetter(result);
      setStep(AppStep.COVER_LETTER);
    } catch (e) {
      setError('An error occurred while generating the cover letter. Please try again.');
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }, [draft, userInput, narrative]);

  const unlockedSteps = useMemo(() => ({
    [AppStep.INPUT]: true,
    [AppStep.NARRATIVE]: !!narrative,
    [AppStep.FEEDBACK]: !!feedback,
    [AppStep.DRAFT]: !!draft,
    [AppStep.COVER_LETTER]: !!coverLetter,
  }), [narrative, feedback, draft, coverLetter]);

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
    
    // Using a key forces React to re-mount the component on step change, ensuring the animation runs
    const key = step;

    switch (step) {
      case AppStep.INPUT:
        return <InputForm key={key} onSubmit={handleNarrativeGeneration} />;
      case AppStep.NARRATIVE:
        return narrative && userInput && (
          <NarrativeDisplay
            key={key}
            narrative={narrative}
            onNext={userInput.currentResume ? handleFeedbackGeneration : undefined}
          />
        );
      case AppStep.FEEDBACK:
        return feedback && (
          <FeedbackSelector
            key={key}
            feedback={feedback}
            selectedFeedback={selectedFeedback}
            setSelectedFeedback={setSelectedFeedback}
            onNext={handleResumeDrafting}
          />
        );
      case AppStep.DRAFT:
        return <DraftedResume key={key} resume={draft} onGenerateCoverLetter={handleCoverLetterGeneration} />;
      case AppStep.COVER_LETTER:
        return <CoverLetterDisplay key={key} coverLetter={coverLetter} />;
      default:
        return <InputForm key={key} onSubmit={handleNarrativeGeneration} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans">
      <Sidebar 
        activeStep={step}
        setStep={setStep}
        unlockedSteps={unlockedSteps}
        onReset={handleReset}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          <div className="max-w-5xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
}