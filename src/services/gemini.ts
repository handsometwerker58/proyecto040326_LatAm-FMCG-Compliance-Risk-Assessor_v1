import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface RiskAssessmentInput {
  productType: string;
  countryOfOrigin: string;
  originDocsText: string[];
  placeOfSale: string;
  saleDocsText: string[];
  userQuestions: string[];
  language: string;
}

export async function analyzeComplianceRisk(input: RiskAssessmentInput) {
  const model = "gemini-3.1-pro-preview";
  
  const prompt = `
    You are an AI engineer with expertise in FMCG supply chain compliance logic.
    Conduct a risk assessment for the following FMCG product in the Latin American market.

    Product Type: ${input.productType}
    Country of Origin: ${input.countryOfOrigin}
    Place of Sale: ${input.placeOfSale}
    
    Country of Origin Compliance Documents (Extracted Text):
    ${input.originDocsText.join("\n---\n")}
    
    Place of Sale Compliance Documents (Extracted Text):
    ${input.saleDocsText.join("\n---\n")}
    
    User's Top 5 Questions:
    ${input.userQuestions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

    Your analysis must incorporate the customs and characteristics of Latin America and specific regions (e.g., Mercosur, Andean Community, Central America).

    IMPORTANT: Provide the entire analysis in the following language: ${input.language}.

    Provide the analysis in the following structure:
    1. What are the product compliance risks in the country of origin?
    2. What are the product compliance risks in the place of sale?
    3. In the supply chain processes of production, transportation, and quality inspection in both locations, what are the 5 most likely risks, and what are the corresponding ways to reduce or even eliminate them?
    4. Answers to the user's top 5 questions based on the compliance context.

    Format the output in clean Markdown.
  `;

  const response = await ai.models.generateContent({
    model,
    contents: [{ role: "user", parts: [{ text: prompt }] }],
  });

  return response.text;
}
