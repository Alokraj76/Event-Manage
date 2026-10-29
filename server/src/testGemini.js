import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

if (!apiKey || apiKey.includes('your_gemini')) {
  console.error('GEMINI_API_KEY is missing. Add it to server/.env first.');
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

try {
  const response = await ai.models.generateContent({
    model,
    contents: 'Reply with exactly: Gemini API connection successful.',
  });

  console.log(response.text);
  console.log(`Model: ${model}`);
} catch (error) {
  console.error('Gemini API test failed.');
  console.error(error?.message || error);
  process.exit(1);
}
