import { EINE_STUNDE_BEHALTEN } from "@/lib/cachezeit";
import { queryOptions } from "@tanstack/react-query";

import { getQuittung } from "@/lib/quittungactions";

export const quittungOptions =  (quittungID: number) => queryOptions({
    queryKey: ["quittung", quittungID],
    queryFn: () => getQuittung(quittungID),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5,
});