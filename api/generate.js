import { GoogleGenerativeAI } from '@google/generative-ai';

// Only copy is drafted. Prices, sizes, warranties and contact details must come from the seller.
const FIELD_PROMPTS = {
  productName: {
    limit: 40,
    prompt: "Generate a premium, catchy product name for a flooring product. Keep it under 40 characters. Examples: 'Midnight Oak Hardwood', 'Arctic White Porcelain'. Respond with JUST the name, no quotes."
  },
  description: {
    limit: 150,
    prompt: "Generate a compelling, short marketing description for a flooring product. Highlight look and feel. Do not claim a warranty, certification, price or water resistance unless the data context states it. Keep it strictly under 150 characters. Respond with JUST the description, no quotes."
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { fieldName, currentFormData } = req.body ?? {};

  if (typeof fieldName !== 'string' || !currentFormData || typeof currentFormData !== 'object') {
    return res.status(400).json({ error: 'Missing fieldName or currentFormData' });
  }

  const fieldInfo = Object.hasOwn(FIELD_PROMPTS, fieldName) ? FIELD_PROMPTS[fieldName] : null;
  if (!fieldInfo) {
    return res.status(400).json({ error: `No AI prompt configured for field: ${fieldName}` });
  }

  const API_KEY = process.env.VITE_GEMINI_API_KEY || process.env.GEMINI_API_KEY;
  if (!API_KEY) {
    return res.status(503).json({ error: 'AI drafting is not set up yet.' });
  }

  const genAI = new GoogleGenerativeAI(API_KEY);
  const model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-3.8-flash' });

  const contextParts = Object.entries(currentFormData)
    .filter(([k, v]) => k !== fieldName && v && typeof v === 'string' && !/^(blob|data):/.test(v))
    .slice(0, 12)
    .map(([k, v]) => `${k}: ${v.slice(0, 200)}`);
    
  const fullPrompt = `
    Context: You are writing marketing copy for a premium flooring generator tool.
    Current Data Context:
    ${contextParts.join('\n')}
    
    Task: ${fieldInfo.prompt}
    Constraint: Your response MUST be less than or equal to ${fieldInfo.limit} characters.
  `;

  try {
    const result = await model.generateContent(fullPrompt);
    let text = result.response.text().trim();
    
    // Remove quotes if the AI included them accidentally
    text = text.replace(/^["'](.*)["']$/, '$1');
    
    // Enforce limits strictly
    if (text.length > fieldInfo.limit) {
      text = text.substring(0, fieldInfo.limit).trim();
    }
    
    return res.status(200).json({ text });
  } catch (error) {
    console.error("Error generating content:", error);
    return res.status(500).json({ error: 'Failed to generate content' });
  }
}
