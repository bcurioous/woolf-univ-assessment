import { z } from 'zod';
import { initTRPC } from '@trpc/server';
import { greetingInput, greetingOutput } from '@woolf/shared';

const t = initTRPC.create();

export const appRouter = t.router({
  greeting: t.procedure
    .input(greetingInput)       // shared schema for input
    .output(greetingOutput) // optional but ensures type safety
    .query(async ({ input }) => {
      console.log("received :: query for greeting :: ", input)
      return `Hello, ${input.name ?? 'World'}`;

    }),
});

