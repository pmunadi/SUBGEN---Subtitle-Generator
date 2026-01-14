
import { GoogleGenAI } from "@google/genai";
import { SubtitleSegment, Language } from "./types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const translateSubtitles = async (
  segments: SubtitleSegment[],
  targetLang: Language
): Promise<SubtitleSegment[]> => {
  if (!segments.length) return [];
  if (!process.env.API_KEY) {
    console.warn("API key is missing, translation might not work.");
  }

  // To save tokens and avoid context limits, we combine texts but keep IDs
  const payload = segments.map(s => ({ id: s.id, text: s.text }));
  
  const prompt = `Translate the following subtitle text to ${targetLang}. 
  Maintain the original JSON structure. Return ONLY valid JSON.
  Input: ${JSON.stringify(payload)}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: 'application/json'
      }
    });

    const translatedData = JSON.parse(response.text || '[]');
    
    return segments.map(seg => {
      const translated = translatedData.find((t: any) => t.id === seg.id);
      return {
        ...seg,
        text: translated ? translated.text : seg.text
      };
    });
  } catch (error) {
    console.error("Translation Error:", error);
    return segments; // Fallback to original
  }
};
