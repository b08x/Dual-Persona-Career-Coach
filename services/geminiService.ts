import { GoogleGenAI, Type } from "@google/genai";
import type { UserInput, GeneratedNarrative, ResumeFeedback, SelectedFeedbackItem } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const model = 'gemini-2.5-flash';

const narrativeSchema = {
  type: Type.OBJECT,
  properties: {
    corporateNarrative: {
      type: Type.OBJECT,
      properties: {
        summary: { type: Type.STRING },
        keyExperienceBreakdown: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              rawTruth: { type: Type.STRING },
              corporateFraming: { type: Type.STRING },
              metaCommentary: { type: Type.STRING },
            },
            required: ["rawTruth", "corporateFraming", "metaCommentary"],
          },
        },
      },
      required: ["summary", "keyExperienceBreakdown"],
    },
    strategicAnalysis: {
      type: Type.OBJECT,
      properties: {
        oliversPerspective: { type: Type.STRING },
        stevesPerspective: { type: Type.STRING },
      },
      required: ["oliversPerspective", "stevesPerspective"],
    },
  },
  required: ["corporateNarrative", "strategicAnalysis"],
};

export const generateNarrative = async (input: UserInput): Promise<GeneratedNarrative> => {
  const professionalProfileParts = [];
  if (input.currentResume) {
    professionalProfileParts.push(`- Current Resume:\n${input.currentResume}`);
  }
  if (input.gitRepoUrl) {
    professionalProfileParts.push(`- Git Repo URL with recent changes: ${input.gitRepoUrl}`);
  }
  const professionalProfile = professionalProfileParts.length > 0 ? professionalProfileParts.join('\n\n') : 'Not provided.';

  const prompt = `
    You are a sophisticated, dual-persona AI career coach embodying 'Oliver' (empowering strategist) and 'Steve' (cynical but brilliant realist).
    Your task is to translate a user's raw project experience into a compelling, corporate-legible career narrative.

    User Input:
    - Project Description (raw, honest account): ${input.projectDescription}
    - Target Job Description: ${input.jobTarget}
    - Professional Profile (Optional): ${professionalProfile}

    Generate a structured JSON object with the top-level keys: "corporateNarrative" and "strategicAnalysis".

    1.  **corporateNarrative**:
        -   **summary**: A polished, professional summary of the user's project, aligned with keywords from the target job description.
        -   **keyExperienceBreakdown**: An array of 2-3 of the most impactful moments. For each moment, create an object with:
            -   **rawTruth**: A concise restatement of what the user actually did.
            -   **corporateFraming**: Translate the rawTruth into a resume-ready, professional sentence highlighting skills and impact.
            -   **metaCommentary**: As 'Steve', provide a snarky, insightful meta-commentary on the absurdity of the corporate translation.

    2.  **strategicAnalysis**:
        -   **oliversPerspective**: As 'Oliver', write an empowering analysis, reframing perceived flaws as unique strengths.
        -   **stevesPerspective**: As 'Steve', provide a cynical, grounding, and darkly humorous take on the corporate "game".

    Output ONLY the JSON object.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: narrativeSchema,
    },
  });
  
  const jsonText = response.text.trim();
  return JSON.parse(jsonText) as GeneratedNarrative;
};

const feedbackSchema = {
    type: Type.OBJECT,
    properties: {
        feedback: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
        },
        strategicAnalysis: {
            type: Type.OBJECT,
            properties: {
                oliversPerspective: { type: Type.STRING },
                stevesPerspective: { type: Type.STRING },
            },
            required: ["oliversPerspective", "stevesPerspective"],
        }
    },
    required: ["feedback", "strategicAnalysis"],
}

export const generateFeedback = async (narrative: GeneratedNarrative, currentResume: string): Promise<ResumeFeedback> => {
    const prompt = `
        You are a dual-persona AI career coach. You will be given a previously generated "corporate narrative" and the user's current resume.
        Your task is to provide interactive resume feedback.

        Context:
        - Corporate Narrative: ${JSON.stringify(narrative.corporateNarrative)}
        - User's Current Resume: ${currentResume}

        Generate a JSON object with the keys "feedback" and "strategicAnalysis".

        1.  **feedback**:
            -   Analyze the gap between the resume and the corporate narrative.
            -   Create an array of strings. Each string must be a distinct, specific, and actionable piece of advice for improving the resume. Suggest concrete rephrasing or additions. Use markdown for emphasis if needed (e.g., bolding keywords).

        2.  **strategicAnalysis**:
            -   Generate new perspectives from Oliver and Steve commenting on the feedback itself.
            -   **oliversPerspective**: As 'Oliver', explain how this feedback empowers the user's professional growth.
            -   **stevesPerspective**: As 'Steve', comment on the corporate strategy behind the advice.

        Output ONLY the JSON object.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: feedbackSchema,
        },
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as ResumeFeedback;
}

export const draftResume = async (currentResume: string, selectedFeedback: SelectedFeedbackItem[], narrative: GeneratedNarrative | null): Promise<string> => {
    const formattedFeedback = selectedFeedback.map(item =>
        `
        - Feedback: "${item.text}"
          User's Supplemental Example: "${item.example || 'Not provided.'}"
        `
      ).join('');

    const prompt = `
        You are an expert resume writer. Your task is to revise a user's resume based on a list of selected feedback points and supplemental examples provided by the user.

        Inputs:
        - User's Current Resume:
        ---
        ${currentResume}
        ---
        - Selected Feedback Points and User Examples to Incorporate:
        ---
        ${formattedFeedback}
        ---
        - Additional Context (The generated narrative for reference):
        ---
        ${narrative ? JSON.stringify(narrative.corporateNarrative) : 'No additional context provided.'}
        ---

        Instructions:
        1.  Carefully review the current resume, each piece of selected feedback, and any supplemental examples.
        2.  Rewrite the resume to intelligently incorporate the requested changes.
        3.  When a user provides a supplemental example, you MUST prioritize using that specific context to make the resume changes more concrete and impactful.
        4.  Maintain a professional tone and consistent formatting.
        5.  Return ONLY the full, updated resume text. Do not include any headers, commentary, explanations, or markdown formatting like \`\`\`. Your entire output must be the resume content itself.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
    });

    return response.text.trim();
}

export const generateCoverLetter = async (draftedResume: string, userInput: UserInput, narrative: GeneratedNarrative): Promise<string> => {
    const prompt = `
        You are a sophisticated AI career coach, channeling 'Oliver', the empowering strategist. Your task is to write a compelling cover letter.

        Inputs:
        - The user's newly drafted resume:
        ---
        ${draftedResume}
        ---
        - The target job description they are applying for:
        ---
        ${userInput.jobTarget}
        ---
        - The core narrative of their key experiences:
        ---
        ${JSON.stringify(narrative.corporateNarrative)}
        ---

        Instructions:
        1. Write a professional, concise, and impactful cover letter.
        2. Directly address the requirements and keywords mentioned in the job description.
        3. Weave in the key experiences from the provided narrative and resume to create a compelling story.
        4. The tone should be confident, professional, and tailored. Embody Oliver's strategic and empowering voice.
        5. Structure it like a standard cover letter (intro, body paragraphs highlighting specific skills/experiences, closing).
        6. Return ONLY the full, updated cover letter text. Do not include any headers, commentary, explanations, or markdown formatting like \`\`\`. Your entire output must be the cover letter content itself.
    `;

    const response = await ai.models.generateContent({
        model,
        contents: prompt,
    });

    return response.text.trim();
};