import { EINE_STUNDE_BEHALTEN } from "@/lib/cachezeit";
import { queryOptions } from "@tanstack/react-query";

import { getSkiservicesPreise } from "@/lib/skiservicepreiseactions";


export const skiservicesPreiseOptions = queryOptions({
    queryKey: ["skiservicesPreise"],
    queryFn: () => getSkiservicesPreise(),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5,
});