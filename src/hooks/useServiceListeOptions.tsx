import { EINE_STUNDE_BEHALTEN } from "@/lib/cachezeit";
import { getSkiserviceListe } from "@/lib/auftragaction";
import { ListenSortierung } from "@/types/liste";
import { ServiceListenFilter } from "@/types/skiservicetypes";
import { infiniteQueryOptions } from "@tanstack/react-query";

export const serviceListeOptions = (saisonID: number, sortierung: ListenSortierung = "neueste", suche: string = "", filter: ServiceListenFilter = {}) =>
    infiniteQueryOptions({
        queryKey: ["skiserviceList", saisonID, sortierung, suche, filter],
        queryFn: async ({ pageParam }) => {
            const seite = await getSkiserviceListe(25, pageParam, saisonID, sortierung, suche, filter);
            // Fehler werfen, sonst sähe ein Ausfall wie eine leere Liste aus
            if (!seite) throw new Error("Aufträge konnten nicht geladen werden");
            return seite;
        },

        // undefined = kein last_id beim ersten Aufruf
        initialPageParam: undefined as number | undefined,

        getNextPageParam: (lastPage, allPages) => {
            // console.log("lastPage:", lastPage);
            // console.log("lastPage.at(-1):", lastPage?.at(-1));
            // console.log("allPages:", allPages);
            // Leere Seite oder weniger als pageSize = kein nächster Cursor
            if (lastPage.length < 25) return undefined;
            return lastPage.at(-1)?.id
        },

        gcTime: EINE_STUNDE_BEHALTEN,
        staleTime: 1000 * 60 * 5,
    })