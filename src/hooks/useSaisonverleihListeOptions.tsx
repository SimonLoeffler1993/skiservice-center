import { EINE_STUNDE_BEHALTEN } from "@/lib/cachezeit";
import { infiniteQueryOptions } from "@tanstack/react-query";
import { getSaisonVerleihList } from "@/lib/saisonverleihactions";
import { ListenSortierung } from "@/types/liste";
import { VerleihArt, VerleihListenFilter } from "@/types/saisonverleihtypes";

// art: nur Saison- oder nur Tagesverleihe, ohne Angabe alle
export const saisonverleihListOptions = (saisonID: number, art?: VerleihArt, sortierung: ListenSortierung = "aelteste", suche: string = "", filter: VerleihListenFilter = {}) =>
    infiniteQueryOptions({
        queryKey: ["saisonverleihList", saisonID, art ?? "alle", sortierung, suche, filter],
        queryFn: async ({ pageParam }) => {
            const seite = await getSaisonVerleihList(15, pageParam, saisonID, art, sortierung, suche, filter);
            // Fehler werfen, sonst sähe ein Ausfall wie eine leere Liste aus
            if (!seite) throw new Error("Verleihe konnten nicht geladen werden");
            return seite;
        },

        // undefined = kein last_id beim ersten Aufruf
        initialPageParam: undefined as number | undefined,

        getNextPageParam: (lastPage, allPages) => {
            // console.log("lastPage:", lastPage);
            // console.log("lastPage.at(-1):", lastPage?.at(-1));
            // console.log("allPages:", allPages);
            if (lastPage.length === 0) return undefined;
            return lastPage.at(-1)?.ID
        },

        gcTime: EINE_STUNDE_BEHALTEN,
        staleTime: 1000 * 60 * 5,
    });