"use client";

import { useEffect, useRef } from "react";

// Ein USB-Handscanner tippt wie eine Tastatur, aber viel schneller als ein Mensch
const MAX_PAUSE_MS = 60;
const MAX_SCHNITT_MS = 40;

function istEingabe(ziel: EventTarget | null): boolean {
    if (!(ziel instanceof HTMLElement)) return false;
    return ziel.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(ziel.tagName);
}

/**
 * Erkennt Codes eines USB-Handscanners (Tastatur-Modus) außerhalb von Eingabefeldern:
 * schnell hintereinander getippte Zeichen, abgeschlossen mit Enter.
 * Normales Tippen und Tastenkürzel bleiben unberührt, nur das Enter am Ende eines Scans wird abgefangen.
 * Mit aktiv=false ist kein Listener angemeldet.
 */
export function useUsbScanner(onCode: (code: string) => void, aktiv: boolean) {
    // Aktuellen Callback merken, ohne den Listener neu anzumelden
    const codeRef = useRef(onCode);
    useEffect(() => {
        codeRef.current = onCode;
    }, [onCode]);

    useEffect(() => {
        if (!aktiv) return;
        let puffer = "";
        let erstes = 0;
        let letztes = 0;

        function zuruecksetzen() {
            puffer = "";
        }

        function taste(e: KeyboardEvent) {
            if (e.ctrlKey || e.altKey || e.metaKey || istEingabe(e.target)) {
                zuruecksetzen();
                return;
            }
            const jetzt = e.timeStamp;
            if (e.key === "Enter") {
                // Vom ersten Zeichen bis Enter, so zählen auch einstellige Nummern (z.B. Schuh-Nr. 1)
                const schnitt = puffer ? (jetzt - erstes) / puffer.length : Infinity;
                const code = puffer.trim();
                zuruecksetzen();
                if (code && schnitt < MAX_SCHNITT_MS && jetzt - letztes < MAX_PAUSE_MS) {
                    // Sonst löst Enter z.B. einen fokussierten Button aus
                    e.preventDefault();
                    e.stopPropagation();
                    codeRef.current(code);
                }
                return;
            }
            // Umschalt-, Pfeiltasten usw. haben längere Namen und zählen nicht als Zeichen
            if (e.key.length !== 1) return;
            if (!puffer || jetzt - letztes > MAX_PAUSE_MS) {
                puffer = "";
                erstes = jetzt;
            }
            puffer += e.key;
            letztes = jetzt;
        }

        window.addEventListener("keydown", taste, true);
        return () => window.removeEventListener("keydown", taste, true);
    }, [aktiv]);
}
