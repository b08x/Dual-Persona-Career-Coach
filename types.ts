export interface UserInput {
  projectDescription: string;
  jobTarget: string;
  currentResume: string;
  gitRepoUrl?: string;
}

export interface KeyExperience {
  rawTruth: string;
  corporateFraming: string;
  metaCommentary: string; // Steve's commentary
}

export interface CorporateNarrative {
  summary: string;
  keyExperienceBreakdown: KeyExperience[];
}

export interface StrategicAnalysis {
  oliversPerspective: string;
  stevesPerspective: string;
}

export interface GeneratedNarrative {
  corporateNarrative: CorporateNarrative;
  strategicAnalysis: StrategicAnalysis;
}

export interface ResumeFeedback {
  feedback: string[];
  strategicAnalysis: StrategicAnalysis;
}

export interface SelectedFeedbackItem {
  text: string;
  example: string;
}
