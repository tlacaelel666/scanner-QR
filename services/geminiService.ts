import { GoogleGenAI, Type } from "@google/genai";
import type { ExtractedRecord } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    recordType: {
      type: Type.STRING,
      description: "The type of record, e.g., 'Employee ID Card', 'Access Pass', 'Asset Tag'."
    },
    fullName: {
      type: Type.STRING,
      description: "The full name of the person associated with the record."
    },
    idNumber: {
      type: Type.STRING,
      description: "A unique identification number for the person or asset."
    },
    position: {
      type: Type.STRING,
      description: "The job title or position of the person."
    },
    issueDate: {
        type: Type.STRING,
        description: "The date the record or card was issued, in YYYY-MM-DD format."
    },
    details: {
      type: Type.ARRAY,
      description: 'An optional list of other key-value pairs of information found in the data.',
      items: {
        type: Type.OBJECT,
        properties: {
          key: { type: Type.STRING },
          value: { type: Type.STRING }
        },
        required: ["key", "value"]
      },
      optional: true
    }
  },
  required: ["recordType", "fullName", "idNumber", "position", "issueDate"]
};


export async function verifyRecordFromText(text: string): Promise<ExtractedRecord> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Analyze the following text from a QR code and extract the institutional record information: "${text}"`,
      config: {
        systemInstruction: "You are a verification system for a secure institutional database. Your task is to analyze text from a QR code and extract employee or asset information into the specified JSON format. The data should be treated as a confidential record. Identify key fields like full name, ID number, position, record type (e.g., 'Employee ID', 'Access Pass'), and issue date. Be precise and factual.",
        responseMimeType: "application/json",
        responseSchema: responseSchema,
      },
    });

    const jsonString = response.text;
    const parsedJson = JSON.parse(jsonString);
    return parsedJson as ExtractedRecord;

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to process data with AI: ${error.message}`);
    }
    throw new Error("An unknown error occurred while processing data with AI.");
  }
}
