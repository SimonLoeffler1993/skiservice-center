import { EINE_STUNDE_BEHALTEN } from "@/lib/cachezeit";
import { queryOptions } from "@tanstack/react-query";
import { getSkiHersteller, getSchuhModelle, getSkiSchuhe, getSkiStoecke } from "@/lib/materialactions";

export const schuhHerstellerOptions = queryOptions({
    queryKey: ["schuhHersteller"],
    queryFn: () => getSkiHersteller(true),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5, // 5 Minuten
});

export const schuModelleOptions = queryOptions({
    queryKey: ["schuhModelle"],
    queryFn: () => getSchuhModelle(),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5, // 5 Minuten
})

export const skiSchuheOptions = queryOptions({
    queryKey: ["skischuhe"],
    queryFn: () => getSkiSchuhe(),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5, // 5 Minuten
})

// Nur verleihbare Stöcke, für die Auswahl im Verleih
export const skiStoeckeOptions = queryOptions({
    queryKey: ["skistoecke"],
    queryFn: () => getSkiStoecke(),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5, // 5 Minuten
})

// Alle Stöcke inkl. ausgemusterter, für die Materialverwaltung.
// Der Key beginnt mit "skistoecke", invalidateQueries(["skistoecke"]) erfasst beide Listen.
export const skiStoeckeVerwaltungOptions = queryOptions({
    queryKey: ["skistoecke", "verwaltung"],
    queryFn: () => getSkiStoecke(true),
    gcTime: EINE_STUNDE_BEHALTEN,
    staleTime: 1000 * 60 * 5, // 5 Minuten
})