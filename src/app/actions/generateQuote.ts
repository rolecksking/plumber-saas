'use server';

import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(apiKey || "");

export async function generateQuoteAction(transcript: string, imageBase64: string | null) {
    if (!apiKey) {
        throw new Error("Gemini API Key not found");
    }

    // Use 'gemini-pro' for text, 'gemini-pro-vision' for images
    const modelName = imageBase64 ? "gemini-pro-vision" : "gemini-pro";
    const model = genAI.getGenerativeModel({ model: modelName });

    let prompt = `
    You are an expert plumbing estimator. Your goal is to analyze the provided job information (audio transcript and/or image) and generate a detailed quote in JSON format.

    Transcript: "${transcript}"
    
    INSTRUCTIONS:
    1. Identify the core plumbing issue (e.g., "Leaking faucet", "Burst pipe", "Install new toilet").
    2. List ALL necessary materials required for the job. Be specific (e.g., "1/2 inch copper pipe", "Wax ring", "Teflon tape"). Estimate realistic costs for each item.
    3. Estimate the labor hours required for a professional plumber to complete this task.
    4. Use a standard labor rate of $100/hr if not specified.
    5. Calculate the total cost (Materials + Labor).

    If an image is provided, use it to identify specific parts, brands, or access issues that might affect the quote.
    If the transcript is vague, make reasonable professional assumptions for a standard residential job.

    Output JSON format (STRICTLY JSON, no markdown):
    {
      "title": "Short, professional job title",
      "description": "Detailed technical description of the work to be performed",
      "materials": [
        { "name": "Item Name", "cost": 0.00 }
      ],
      "laborHours": 0,
      "laborRate": 100,
      "totalCost": 0.00
    }
  `;

    const parts: any[] = [prompt];

    if (imageBase64) {
        parts.push({
            inlineData: {
                data: imageBase64,
                mimeType: "image/jpeg",
            },
        });
    }

    try {
        const result = await model.generateContent(parts);
        const response = await result.response;
        const text = response.text();

        // Clean up markdown code blocks if present
        const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
        return JSON.parse(cleanJson);
    } catch (error: any) {
        console.error("Error in generateQuoteAction:", error);
        throw new Error(error.message || "Failed to generate quote");
    }
}
