import { EINE_STUNDE_BEHALTEN } from "@/lib/cachezeit";
import { queryOptions } from "@tanstack/react-query";
import { getSaisonVerleihPreis } from "@/lib/saisonverleihactions";

export const saisonverleihPreiseOptions = queryOptions({
    queryKey: ["saisonverleihPreise"],
    queryFn: () => getSaisonVerleihPreis(),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5,
});