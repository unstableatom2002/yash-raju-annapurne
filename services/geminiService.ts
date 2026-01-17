import { GoogleGenAI, Type } from "@google/genai";

export const analyzeChallan = async (base64Image: string) => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { inlineData: { data: base64Image.split(',')[1], mimeType: 'image/jpeg' } },
            { text: "Analyze this machinery work challan. Extract the challan number, client name, and site location. If you see dates or times, note them too." }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            challanNumber: { type: Type.STRING },
            clientName: { type: Type.STRING },
            siteLocation: { type: Type.STRING },
            summary: { type: Type.STRING }
          }
        }
      }
    });

    return JSON.parse(response.text);
  } catch (error) {
    console.error("Error analyzing challan:", error);
    return null;
  }
};