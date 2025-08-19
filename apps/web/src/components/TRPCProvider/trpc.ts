import { createTRPCProxyClient, createTRPCReact, httpBatchLink } from '@trpc/react-query';
import type {AppRouter} from "@woolf/server"; // import server type


export const trpc = createTRPCReact<AppRouter>();

export const trpcClient = createTRPCProxyClient<AppRouter>({
    links: [
        httpBatchLink({
            url: 'http://localhost:3000/trpc',
        }),
    ],
});
