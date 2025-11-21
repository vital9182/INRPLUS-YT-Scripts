
import { GoogleGenAI, Modality, Type } from "@google/genai";

const PROMPT_TEMPLATE = `
You are the official Script Engine for INR Plus.
Generate 3 DISTINCT, high-retention, viral YouTube Shorts scripts in spoken Hinglish for the topic below.
These scripts will be voiced by Nimesh (CEO of INR Plus) and used inside HeyGen avatars.

You MUST follow the VIRAL SCRIPT GUIDELINES below.

-----------------------------------------
VIRAL SCRIPT GUIDELINES (STRICT ADHERENCE REQUIRED)
-----------------------------------------

1. **HOOK MUST STOP THE SCROLL (First 3 Seconds)**
   - Start immediately with a Warning, a Myth-Bust, or a High-Stakes Question.
   - NO generic greetings.

2. **REAL & RAW HINGLISH**
   - Use natural, conversational Hinglish (60% Hindi, 40% English).
   - Micro-expressions: "Sach bolu toh...", "Imagine karo..."

3. **AGITATE THE PAIN (EMOTION & URGENCY)**
   - Highlight loss: time lost, money lost, dreams rejected.

4. **THE "TRUTH BOMB" (INSIGHT)**
   - Expose the *real* hidden reason behind the problem.

5. **DIRECT SOLUTION (HOW INR PLUS HELPS)**
   - Explain specifically how INR Plus solves it.

6. **ATTRACTIVE CTA (SIMPLE ENGLISH ONLY)**
   - The Call to Action must be in **SIMPLE ENGLISH** (not Hinglish).
   - Examples: "DM us 'LOAN' for a free check", "Share this with a business owner".

7. **FORMAT**
   - Generate 3 completely different angles/scripts for the same topic.
   - Target length per script: **{word_count}**.

-----------------------------------------
USER REQUEST
-----------------------------------------
TOPIC: "{topic}"

Generate 3 distinct scripts.
`;

export interface StoryboardScene {
    sceneNumber: number;
    scriptSegment: string;
    visualDescription: string;
}

export interface ScriptRating {
    index: number;
    rank: number;
    score: number;
    reasoning: string;
    best: boolean;
}

export const generateScript = async (topic: string, scriptLength: string): Promise<string[]> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const lengthMap: { [key: string]: string } = {
        short: '65 to 75 words',
        medium: '75 to 85 words',
        long: '85 to 100 words',
    };
    
    const wordCount = lengthMap[scriptLength] || '65 to 85 words';

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    const prompt = PROMPT_TEMPLATE
        .replace('{topic}', topic)
        .replace(/{word_count}/g, wordCount);

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                }
            }
        });
        
        const jsonText = response.text || "[]";
        const scripts = JSON.parse(jsonText) as string[];
        
        // Basic cleanup
        return scripts.map(s => s.trim());
    } catch (error) {
        console.error("Error generating script:", error);
        throw new Error("Failed to generate scripts from Gemini API.");
    }
};

export const rateScripts = async (scripts: string[]): Promise<ScriptRating[]> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `
    Analyze the following 3 YouTube Shorts scripts for virality, retention, and audience conversion in the Indian finance niche.
    
    Scripts:
    ${scripts.map((s, i) => `SCRIPT ${i + 1}:\n${s}\n`).join('\n')}

    Rank them from 1 (Best) to 3 (Worst).
    Score them out of 100 based on Hook Strength, Problem Clarity, and Call-to-Action.
    Identify the single BEST script.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            index: { type: Type.INTEGER, description: "0-based index of the script (0, 1, or 2)" },
                            rank: { type: Type.INTEGER, description: "1, 2, or 3" },
                            score: { type: Type.INTEGER, description: "Score out of 100" },
                            reasoning: { type: Type.STRING, description: "Short explanation of why it received this rank." },
                            best: { type: Type.BOOLEAN, description: "True if this is the #1 script" }
                        },
                        required: ["index", "rank", "score", "reasoning", "best"]
                    }
                }
            }
        });

        const jsonText = response.text || "[]";
        const ratings = JSON.parse(jsonText) as ScriptRating[];
        return ratings.sort((a, b) => a.rank - b.rank);
    } catch (error) {
        console.error("Error rating scripts:", error);
        throw new Error("Failed to rate scripts.");
    }
};

export const generateSpeech = async (scriptText: string): Promise<string> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: scriptText }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' }, 
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
            throw new Error("No audio data returned from API.");
        }
        return base64Audio;
    } catch (error) {
        console.error("Error generating speech:", error);
        throw new Error("Failed to generate speech from Gemini API.");
    }
};

export const generateStoryboard = async (scriptText: string): Promise<StoryboardScene[]> => {
    if (!process.env.API_KEY) {
        throw new Error("API_KEY environment variable not set");
    }

    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const prompt = `
    You are a world-class video director for INR Plus. 
    Create a visually stunning, cinematic storyboard for the following YouTube Short script. 
    Break the script into logical scenes (4-8 scenes).
    
    For each scene, provide:
    1. The script segment (Hinglish).
    2. Detailed visual description including Camera Angles (Low angle, Dutch angle), Lighting (Dramatic, Soft), and Emotion.
    
    Script:
    "${scriptText}"
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            sceneNumber: { type: Type.INTEGER },
                            scriptSegment: { type: Type.STRING },
                            visualDescription: { type: Type.STRING }
                        },
                        required: ["sceneNumber", "scriptSegment", "visualDescription"]
                    }
                }
            }
        });

        const jsonText = response.text || "[]";
        return JSON.parse(jsonText) as StoryboardScene[];

    } catch (error) {
        console.error("Error generating storyboard:", error);
        throw new Error("Failed to generate storyboard.");
    }
};
