'use client';

import { useState } from 'react';
import { z } from 'zod';

// import { useMutation } from "@tanstack/react-query";

import { analyzeResumeInput } from '@woolf/shared';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { trpc } from '../TRPCProvider/trpc';
import { validatePDFFile } from './pdfGuard';

// zod schema for local validation
const fileSchema = z.instanceof(File).refine(
  (f) => validatePDFFile(f).valid,
  (f) => ({ message: validatePDFFile(f).error || 'Invalid PDF file' }),
);

// // zod schema for local validation
// const fileSchema = z
//   .instanceof(File)
//   .refine((f) => f.type === 'application/pdf', 'Only PDF files are allowed')
//   .refine((f) => f.size <= 5 * 1024 * 1024, 'Max file size is 5MB');

export default function ResumeAnalyzer() {
  const [jobPdf, setJobPdf] = useState<File | null>(null);
  const [cvPdf, setCvPdf] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);

  const mutation = trpc.analyzeResume.useMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // validate
      fileSchema.parse(jobPdf);
      fileSchema.parse(cvPdf);

      // convert to base64
      const [jobPdfBase64, cvPdfBase64] = await Promise.all([
        fileToBase64(jobPdf!, (p) => setProgress(p / 2)),
        fileToBase64(cvPdf!, (p) => setProgress(50 + p / 2)),
      ]);

      // validate input schema
      analyzeResumeInput.parse({ jobPdfBase64, cvPdfBase64 });

      // trigger mutation
      mutation.mutate({ jobPdfBase64, cvPdfBase64 });
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <Card className="max-w-xl mx-auto mt-10 shadow-xl rounded-2xl">
      <CardHeader>
        <CardTitle className="text-xl">Resume Analyzer</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <Label htmlFor="jobPdf">Job Description PDF</Label>
            <Input
              id="jobPdf"
              type="file"
              accept="application/pdf"
              onChange={(e) => setJobPdf(e.target.files?.[0] ?? null)}
            />
          </div>
          <div>
            <Label htmlFor="cvPdf">CV PDF</Label>
            <Input
              id="cvPdf"
              type="file"
              accept="application/pdf"
              onChange={(e) => setCvPdf(e.target.files?.[0] ?? null)}
            />
          </div>

          {mutation.isPending && (
            <div className="flex flex-col gap-2">
              <span className="text-sm text-muted-foreground">
                Analyzing your documents...
              </span>
              <Progress value={progress} className="h-2 rounded-full" />
            </div>
          )}

          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Analyzing...' : 'Analyze Resume'}
          </Button>
        </form>

        {/* Result display */}
        {mutation.isSuccess && (
          <div className="mt-6 space-y-4">
            <h3 className="text-lg font-semibold">Analysis Result</h3>
            <div>
              <p className="font-medium">✅ Strengths:</p>
              <ul className="list-disc list-inside">
                {mutation.data.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="font-medium">⚠️ Weaknesses:</p>
              <ul className="list-disc list-inside">
                {mutation.data.weaknesses.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
            <p>
              📊 Alignment Score:{' '}
              <span className="font-semibold">
                {mutation.data.alignmentScore}%
              </span>
            </p>
            {mutation.data.notes && (
              <p className="italic text-muted-foreground">
                💡 {mutation.data.notes}
              </p>
            )}
          </div>
        )}

        {mutation.isError && (
          <p className="text-red-500 mt-4">
            ❌ Error: {mutation.error.message}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/* Helper: convert File → base64 with progress */
function fileToBase64(
  file: File,
  onProgress: (p: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.onprogress = (e) => {
      if (e.lengthComputable) {
        const percent = (e.loaded / e.total) * 100;
        onProgress(percent);
      }
    };
    reader.readAsDataURL(file);
  });
}
