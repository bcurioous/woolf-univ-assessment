import { z } from 'zod';

// Constants
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const PDF_HEADER = '%PDF';

// Zod schema for base64 string validation
const base64Schema = z
  .string()
  .nonempty('Base64 string cannot be empty')
  .refine(
    (str) => {
      try {
        // Check if valid base64
        atob(str.split(',')[1] || str);
        return true;
      } catch {
        return false;
      }
    },
    { message: 'Invalid base64 string' }
  );

// Validate PDF file
export function validatePDFFile(file: File): { valid: boolean; error?: string } {
  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: `File size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit` };
  }

  if (file.type !== 'application/pdf') {
    return { valid: false, error: 'File must be a PDF (wrong MIME type)' };
  }

  return { valid: true };
}

// Validate base64 PDF content
export async function validatePDFBase64(base64: string): Promise<{ valid: boolean; error?: string }> {
  try {
    // Validate base64 format
    const parsed = base64Schema.safeParse(base64);
    if (!parsed.success) {
      return { valid: false, error: parsed.error.errors[0].message };
    }

    // Extract base64 data (remove data URI prefix if present)
    const base64Data = base64.split(',')[1] || base64;

    // Convert to buffer
    const binary = atob(base64Data);
    const buffer = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      buffer[i] = binary.charCodeAt(i);
    }

    // Check PDF header
    const header = String.fromCharCode.apply(null, buffer.subarray(0, 4));
    if (header !== PDF_HEADER) {
      return { valid: false, error: 'Invalid PDF: Missing %PDF header' };
    }

    // Check size
    if (buffer.length > MAX_FILE_SIZE) {
      return { valid: false, error: `PDF size exceeds ${MAX_FILE_SIZE / (1024 * 1024)}MB limit` };
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Failed to process PDF: Invalid format' };
  }
}

// Unit tests
export const runTests = () => {
  const tests = [
    {
      name: 'Valid PDF base64',
      input: 'data:application/pdf;base64,JVBERi0xLjAK', // Minimal valid PDF header
      expected: { valid: true },
    },
    {
      name: 'Invalid base64',
      input: 'invalid-base64-string',
      expected: { valid: false, error: 'Invalid base64 string' },
    },
    {
      name: 'Empty base64',
      input: '',
      expected: { valid: false, error: 'Base64 string cannot be empty' },
    },
    {
      name: 'Non-PDF base64',
      input: 'data:text/plain;base64,SGVsbG8=', // "Hello" in base64
      expected: { valid: false, error: 'Invalid PDF: Missing %PDF header' },
    },
  ];

  tests.forEach(async (test) => {
    const result = await validatePDFBase64(test.input);
    console.log(
      `${test.name}: ${
        result.valid === test.expected.valid &&
        (!test.expected.error || result.error === test.expected.error)
          ? 'PASS'
          : 'FAIL'
      }`
    );
  });
};