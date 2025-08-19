import { z } from 'zod';
import { initTRPC } from '@trpc/server';
import { greetingInput, greetingOutput } from '@woolf/shared';
import { analyzeResumeInput, analyzeResumeOutput } from '@woolf/shared';

const t = initTRPC.create();

// Builds a concise, deterministic prompt from job description and CV text
function buildPrompt(jobText: string, cvText: string): string {
  return `Job Description:\n${jobText}\n\nCV:\n${cvText}`;
}

// Constructs a GenerateContentRequest per VertexAI spec
function buildRequest(prompt: string): any {
  return {
    contents: [
      {
        role: 'user',
        parts: [{ text: prompt }],
      },
    ],
    systemInstruction: {
      parts: [
        {
          text: 'You are an expert resume analyzer. Analyze the CV against the job description and output only a JSON object with keys: strengths (array of strings), weaknesses (array of strings), alignmentScore (integer 0-100), notes (string). Do not include additional text.',
        },
      ],
    },
    generationConfig: {
      temperature: 0,
      maxOutputTokens: 2048,
      responseMimeType: 'application/json',
    },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
      { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' },
    ],
  };
}

// Calls Gemini endpoint with retries, timeout, and mock support
async function callGemini(req: any): Promise<any> {
  if (process.env.PROVIDER === 'mock') {
    return {
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  strengths: ['Strong React skills', 'Good communication'],
                  weaknesses: ['Limited backend experience'],
                  alignmentScore: 75,
                  notes: 'Candidate is a good fit but needs backend training.',
                }),
              },
            ],
          },
        },
      ],
    };
  }

  const endpoint = 'https://intertest.woolf.engineering/invoke';
  const token = 'pTLFBCoqYcPwjgfMtfYXNHp72bdQsvC'; // Should be from env in production
  let attempts = 0;
  const maxRetries = 3;

  while (attempts < maxRetries) {
    attempts++;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s timeout

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(req),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (response.status >= 400 && response.status < 500) {
          throw new Error(`Client error: ${response.status} - ${await response.text()}`);
        } else if (response.status >= 500) {
          if (attempts === maxRetries) {
            throw new Error(`Server error after retries: ${response.status}`);
          }
          const backoff = 1000 * Math.pow(2, attempts);
          await new Promise((resolve) => setTimeout(resolve, backoff));
          continue;
        }
      }

      return await response.json();
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('Request timed out');
      }
      if (attempts === maxRetries) {
        throw error;
      }
      const backoff = 1000 * Math.pow(2, attempts);
      await new Promise((resolve) => setTimeout(resolve, backoff));
    }
  }
  throw new Error('Max retries exceeded');
}

// Parses and validates Gemini response
function parseResponse(geminiResponse: any): {
  strengths: string[];
  weaknesses: string[];
  alignmentScore: number;
  notes: string;
} {
  const text = geminiResponse?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error('No valid response from model');
  }

  try {
    const parsed = JSON.parse(text);
    if (
      Array.isArray(parsed.strengths) &&
      parsed.strengths.every((s: any) => typeof s === 'string') &&
      Array.isArray(parsed.weaknesses) &&
      parsed.weaknesses.every((w: any) => typeof w === 'string') &&
      typeof parsed.alignmentScore === 'number' &&
      parsed.alignmentScore >= 0 &&
      parsed.alignmentScore <= 100 &&
      typeof parsed.notes === 'string'
    ) {
      return parsed;
    }
    throw new Error('Response does not match expected schema');
  } catch (error) {
    throw new Error('Failed to parse model response as JSON');
  }
}

export const appRouter = t.router({
  greeting: t.procedure
    .input(greetingInput)
    .output(greetingOutput)
    .query(async ({ input }) => {
      console.log('received :: query for greeting :: ', input);
      return `Hello, ${input.name ?? 'World'}`;
    }),
  analyzeResume: t.procedure
    .input(analyzeResumeInput)
    .output(analyzeResumeOutput)
    .mutation(async ({ input }) => {
      console.log('received :: analyzeResume :: ', input);
      const { jobPdfBase64, cvPdfBase64 } = input; // Text extracted from PDFs
      const prompt = buildPrompt(jobPdfBase64, cvPdfBase64);
      const requestBody = buildRequest(prompt);
      const geminiResponse = await callGemini(requestBody);
      return parseResponse(geminiResponse);
    }),
});

export type AppRouter = typeof appRouter;

// import { z } from 'zod';
// import { initTRPC } from '@trpc/server';
// import { greetingInput, greetingOutput } from '@woolf/shared';
// import { analyzeResumeInput, analyzeResumeOutput } from '@woolf/shared';

// const t = initTRPC.create();

// export const appRouter = t.router({
//   greeting: t.procedure
//     .input(greetingInput)
//     .output(greetingOutput)
//     .query(async ({ input }) => {
//       console.log("received :: query for greeting :: ", input);
//       return `Hello, ${input.name ?? 'World'}`;
//     }),

//   analyzeResume: t.procedure
//     .input(analyzeResumeInput)
//     .output(analyzeResumeOutput)
//     .mutation(async ({ input }) => {
//       console.log("received :: analyzeResume :: ", input);

//       // 🔹 Stubbed output for now
//       return {
//         strengths: ["Strong React skills", "Good communication"],
//         weaknesses: ["Limited backend experience"],
//         alignmentScore: 75,
//         notes: "Candidate is a good fit but needs backend training.",
//       };
//     }),
// });

// export type AppRouter = typeof appRouter;