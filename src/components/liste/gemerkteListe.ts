"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";

import { ANSICHT_PARAMETER } from "./listenAnsicht";

// Zuletzt genutzte Filter einer Liste (Saison, Suche, Status, ...) für die Sitzung im Tab.
// Nur der Zurück-Link der Detailseite und die Weiterleitung nach dem Löschen nutzen sie, das Menü öffnet die Liste ungefiltert.
const PRAEFIX = "liste-filter:";
const EREIGNIS = "liste-filter";

function schluessel(pfad: string) {
    return PRAEFIX + pfad;
}

function lesen(pfad: string): string {
    try {
        return sessionStorage.getItem(schluessel(pfad)) ?? "";
    } catch {
        return "";
    }
}

// Query-String der Liste merken, ohne Ansicht (die ist eigens gemerkt). Leer = keine Filter
export function listeMerken(pfad: string, query: string) {
    const parameter = new URLSearchParams(query);
    parameter.delete(ANSICHT_PARAMETER);
    const neu = parameter.toString();
    try {
        if (neu) sessionStorage.setItem(schluessel(pfad), neu);
        else sessionStorage.removeItem(schluessel(pfad));
    } catch {
        // Ohne Speicher führt der Zurück-Link auf die ungefilterte Liste
    }
    window.dispatchEvent(new Event(EREIGNIS));
}

// Adresse der Liste mit den gemerkten Filtern, z.B. für router.push
export function gemerkteListenUrl(pfad: string): string {
    const query = lesen(pfad);
    return query ? `${pfad}?${query}` : pfad;
}

function abonnieren(neu: () => void) {
    window.addEventListener(EREIGNIS, neu);
    return () => window.removeEventListener(EREIGNIS, neu);
}

// Dasselbe als Hook; auf dem Server die ungefilterte Liste
export function useGemerkteListenUrl(pfad: string): string {
    return useSyncExternalStore(abonnieren, () => gemerkteListenUrl(pfad), () => pfad);
}

// Merkt bei jeder Änderung der URL die Filter der Liste. Braucht eine Suspense-Grenze (useSearchParams)
export function ListeMerken({ pfad }: { pfad: string }) {
    const query = useSearchParams().toString();
    useEffect(() => {
        listeMerken(pfad, query);
    }, [pfad, query]);
    return null;
}
