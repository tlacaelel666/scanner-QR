import { GoogleGenAI } from "@google/genai";
import type { QrDataPayload } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function summarizeDocumentPayload(payload: QrDataPayload): Promise<string> {
  try {
    const documentList = payload.documents.map(doc => `- ${doc.name} (Type: ${doc.type})`).join('\n');
    const prompt = `
      Please provide a brief, professional summary for a verification agent about the following set of documents for a person named ${payload.fullName} (ID: ${payload.personalId}). 
      The purpose is to quickly understand the contents of the QR code for an official procedure.
      Do not greet me. Do not add any preamble. Just provide the summary.

      Documents provided:
      ${documentList}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are a helpful assistant for institutional agents. Your task is to summarize document packages to expedite verification processes. Be concise and professional.",
        temperature: 0.2,
      },
    });

    return response.text.trim();

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to process data with AI: ${error.message}`);
    }
    throw new Error("An unknown error occurred while processing data with AI.");
  }
}
