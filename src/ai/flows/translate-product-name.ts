'use server';
/**
 * @fileOverview An AI agent for translating product names between languages.
 *
 * - translateProductName - A function that handles the translation of a product name.
 * - TranslateProductNameInput - The input type for the translateProductName function.
 * - TranslateProductNameOutput - The return type for the translateProductName function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const TranslateProductNameInputSchema = z.object({
  productName: z.string().describe('The product name to be translated.'),
  targetLanguage: z.string().describe('The language to translate the product name into (e.g., "Arabic" or "English").'),
});
export type TranslateProductNameInput = z.infer<typeof TranslateProductNameInputSchema>;

const TranslateProductNameOutputSchema = z.object({
  translatedProductName: z.string().describe('The translated product name.'),
});
export type TranslateProductNameOutput = z.infer<typeof TranslateProductNameOutputSchema>;

export async function translateProductName(input: TranslateProductNameInput): Promise<TranslateProductNameOutput> {
  return translateProductNameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'translateProductNamePrompt',
  input: { schema: TranslateProductNameInputSchema },
  output: { schema: TranslateProductNameOutputSchema },
  prompt: `Translate the product name '{{{productName}}}' into {{targetLanguage}}. Provide only the translated product name and nothing else.`,
});

const translateProductNameFlow = ai.defineFlow(
  {
    name: 'translateProductNameFlow',
    inputSchema: TranslateProductNameInputSchema,
    outputSchema: TranslateProductNameOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      throw new Error('Failed to get a translated product name.');
    }
    return output;
  }
);
