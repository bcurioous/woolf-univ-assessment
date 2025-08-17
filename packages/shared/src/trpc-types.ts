import { z } from 'zod';
import type { AnyRouter } from '@trpc/server';

// Define your Zod schemas
export const greetingInput = z.object({
  name: z.string().optional()
});

export const greetingOutput = z.string();

// No need to define here
// because thats the sole purpose of trpc-server
// that server will give contract to the client, which methods are availabel and all
// to make only single source of truth from server side only.
// Define your router type
// export type AppRouter = AnyRouter & {
//   greeting: {
//     _def: {
//       input: typeof greetingInput;
//       output: typeof greetingOutput;
//     };
//     // This matches tRPC's internal procedure type
//     (input: z.infer<typeof greetingInput>): Promise<z.infer<typeof greetingOutput>>;
//   };
// };