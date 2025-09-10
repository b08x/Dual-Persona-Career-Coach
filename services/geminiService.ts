import { GoogleGenAI, Type } from "@google/genai";
import type { 
  UserInput, 
  GeneratedNarrative, 
  ResumeFeedback, 
  SelectedFeedbackItem,
  EnhancedUserInput,
  MCPToolResult,
  MCPFeedbackEnhancement
} from '../types';
import { 
  searchIndustryData, 
  getRoleInsights, 
  getCompanyContext,
  getResumeOptimization,
  formatKnowledgeForPrompt,
  formatFeedbackEnhancementsForPrompt,
  getEnhancedKnowledgeForPrompt,
  setGitHubMCPConfig
} from './mcpService';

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

/**
 * Extract company name from job description
 */
const extractCompanyName = (jobDescription: string): string | null => {
  // Look for common patterns like "at [Company]" or "Company Name is looking for"
  const patterns = [
    /(?:at|for)\s+([A-Z][a-zA-Z\s&.,]+?)(?:\s+is|\s+we|\s+offers|\s+provides)/i,
    /([A-Z][a-zA-Z\s&.,]+?)\s+is\s+(?:looking|seeking|hiring)/i,
    /([A-Z][a-zA-Z\s&.,]+?)\s+(?:seeks|wants|needs)/i
  ];
  
  for (const pattern of patterns) {
    const match = jobDescription.match(pattern);
    if (match && match[1] && match[1].length < 50) {
      return match[1].trim();
    }
  }
  return null;
};

/**
 * Extract industry context from job description
 */
const extractIndustryContext = (jobDescription: string): string => {
  const industryKeywords = [
    'technology', 'tech', 'software', 'fintech', 'healthcare', 'finance',
    'consulting', 'manufacturing', 'retail', 'education', 'non-profit',
    'government', 'startup', 'enterprise', 'saas', 'e-commerce'
  ];
  
  const lowerDesc = jobDescription.toLowerCase();
  const foundIndustries = industryKeywords.filter(keyword => 
    lowerDesc.includes(keyword)
  );
  
  return foundIndustries.length > 0 ? foundIndustries[0] : 'general';
};

export const generateNarrative = async (input: EnhancedUserInput): Promise<GeneratedNarrative> => {
  // Configure GitHub MCP if available
  if (input.githubUsername && input.enableGithubAccountAnalysis) {
    try {
      // In a real implementation, you'd get the token from environment or user configuration
      const githubToken = process.env.GITHUB_MCP_TOKEN || '';
      if (githubToken) {
        setGitHubMCPConfig({
          personalAccessToken: githubToken,
          enabled: true,
          rateLimit: { enabled: true, requestsPerHour: 5000 },
          cache: { enabled: true, ttlMinutes: 15 }
        });
      }
    } catch (error) {
      console.warn('GitHub MCP configuration failed:', error);
    }
  }

  // Extract context information for MCP queries
  const companyName = extractCompanyName(input.jobTarget);
  const industryContext = input.industryContext || extractIndustryContext(input.jobTarget);
  
  // Use enhanced knowledge gathering that includes GitHub insights
  let knowledgeContext = '';
  
  try {
    knowledgeContext = await getEnhancedKnowledgeForPrompt(
      input.currentResume || input.projectDescription,
      input.jobTarget.split('\n')[0] || 'Software Engineer',
      industryContext,
      input.githubUsername
    );
  } catch (error) {
    console.warn('Enhanced knowledge gathering failed, falling back to basic MCP:', error);
    
    // Fallback to original MCP logic
    const knowledgeResults: MCPToolResult[] = [];
    
    // Get industry-specific insights
    if (industryContext !== 'general') {
      const industryResults = await searchIndustryData(
        `career advice resume keywords skills ${input.jobTarget.slice(0, 200)}`, 
        industryContext
      );
      knowledgeResults.push(...industryResults);
    }
    
    // Get role-specific insights
    const roleResults = await getRoleInsights(
      input.jobTarget.split('\n')[0] || 'Software Engineer',
      input.jobTarget
    );
    knowledgeResults.push(...roleResults);
    
    // Get company context if available
    if (companyName) {
      const companyResults = await getCompanyContext(companyName);
      knowledgeResults.push(...companyResults);
    }
    
    // Format knowledge for prompt inclusion
    if (knowledgeResults.length > 0) {
      knowledgeContext = formatKnowledgeForPrompt(knowledgeResults, 'Narrative Generation');
    }
  }

  const professionalProfileParts = [];
  if (input.currentResume) {
    professionalProfileParts.push(`- Current Resume:\n${input.currentResume}`);
  }
  if (input.gitRepoUrl) {
    professionalProfileParts.push(`- Git Repo URL with recent changes: ${input.gitRepoUrl}`);
  }
  if (input.githubUsername && input.enableGithubAccountAnalysis) {
    professionalProfileParts.push(`- GitHub Account: ${input.githubUsername} (Full account analysis included in knowledge context above)`);
  }
  const professionalProfile = professionalProfileParts.length > 0 ? professionalProfileParts.join('\n\n') : 'Not provided.';

  const prompt = `
    You are a sophisticated, dual-persona AI career coach embodying 'Oliver' (empowering strategist) and 'Steve' (cynical but brilliant realist).
    Your task is to translate a user's raw project experience into a compelling, corporate-legible career narrative.

    User Input:
    - Project Description (raw, honest account): ${input.projectDescription}
    - Target Job Description: ${input.jobTarget}
    - Professional Profile (Optional): ${professionalProfile}

    ${knowledgeContext}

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

export const generateFeedback = async (
  narrative: GeneratedNarrative, 
  currentResume: string,
  input?: EnhancedUserInput
): Promise<ResumeFeedback> => {
  // Gather resume optimization insights from MCP sources
  let knowledgeContext = '';
  
  if (input) {
    try {
      const industryContext = input.industryContext || extractIndustryContext(input.jobTarget);
      const jobTitle = input.jobTarget.split('\n')[0] || 'Software Engineer';
      
      const optimizationResults = await getResumeOptimization(
        currentResume,
        jobTitle,
        industryContext
      );
      
      if (optimizationResults.length > 0) {
        knowledgeContext = formatKnowledgeForPrompt(optimizationResults, 'Resume Feedback');
      }
    } catch (error) {
      console.warn('MCP resume optimization failed, continuing without external knowledge:', error);
    }
  }
    const prompt = `
        You are a dual-persona AI career coach. You will be given a previously generated "corporate narrative" and the user's current resume.
        Your task is to provide interactive resume feedback.

        Context:
        - Corporate Narrative: ${JSON.stringify(narrative.corporateNarrative)}
        - User's Current Resume: ${currentResume}

        ${knowledgeContext}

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
    const formattedFeedback = selectedFeedback.map(item => {
        let feedbackSection = `
        - Feedback: "${item.text}"
          User's Supplemental Example: "${item.example || 'Not provided.'}"`;
        
        // Include MCP enhancements if available
        if (item.mcpEnhancements && item.mcpEnhancements.length > 0) {
            const selectedEnhancements = item.mcpEnhancements.filter(e => e.selected);
            if (selectedEnhancements.length > 0) {
                const enhancementText = formatFeedbackEnhancementsForPrompt(selectedEnhancements, item.text);
                feedbackSection += `
          Knowledge-Enhanced Context:
${enhancementText}`;
            }
        }
        
        return feedbackSection;
    }).join('');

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