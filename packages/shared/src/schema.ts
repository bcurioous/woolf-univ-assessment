import { z } from 'zod';

export const analyzeResumeInput = z.object({
  jobPdfBase64: z.string().min(1, "Job PDF is required"),
  cvPdfBase64: z.string().min(1, "CV PDF is required"),
});

export const analyzeResumeOutput = z.object({
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  alignmentScore: z.number().min(0).max(100),
  notes: z.string().optional(),
});

export type AnalyzeResumeInput = z.infer<typeof analyzeResumeInput>;
export type AnalyzeResumeOutput = z.infer<typeof analyzeResumeOutput>;
