import { trpc } from "./components/TRPCProvider";

export default function Hello() {
    const { data } = trpc.greeting.useQuery({ name: "James" })

    return <div>
        {data}
    </div>


}