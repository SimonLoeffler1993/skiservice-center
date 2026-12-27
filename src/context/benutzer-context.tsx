"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import { bedienerAbmelden, holeIch } from "@/lib/anmeldungactions";
import type { Ich, IchBenutzer, IchGeraet } from "@/types/anmeldung";

type BenutzerKontext = {
    benutzer: IchBenutzer | null;
    geraet: IchGeraet | null;
    // Angemeldet, die API konnte die Sitzung beim Laden der Seite aber noch nicht prüfen
    unklar: boolean;
    // Recht vorhanden? Ohne Anmeldung zählen die Rechte der Gruppe "Ohne Anmeldung" (im Übergang alles)
    darf: (recht: string) => boolean;
    aktualisieren: () => Promise<void>;
};

const Kontext = createContext<BenutzerKontext>({
    benutzer: null, geraet: null, unklar: false, darf: () => true, aktualisieren: async () => {},
});

export function useBenutzer() {
    return useContext(Kontext);
}

// Seiten, auf denen keine Weiterleitung zur Anmeldung passieren darf
function istAnmeldeSeite(pfad: string) {
    return pfad.startsWith("/anmelden") || pfad.startsWith("/einrichtung");
}

// Prüft regelmäßig, ob die Sitzung in der API noch gilt (z.B. vom Admin abgemeldet)
const PRUEF_MS = 60_000;
// Solange die API beim Laden der Seite nicht prüfen konnte, schneller nachfragen
const PRUEF_UNKLAR_MS = 5_000;
const AKTIVITAET = ["pointerdown", "keydown", "touchstart", "wheel"] as const;

export function BenutzerProvider({ anfang, sitzung, gastRechte, anmeldungErzwungen, children }: {
    anfang: Ich;
    // Rechte ohne Anmeldung (Gruppe "Ohne Anmeldung"), im Übergang ["*"]
    gastRechte: string[];
    // false = Übergang: ohne Bediener geht es ohne Anmeldung weiter
    anmeldungErzwungen: boolean;
    // Welche Anmelde-Cookies der Browser mitgeschickt hat
    sitzung: { geraet: boolean; bediener: boolean };
    children: React.ReactNode;
}) {
    const [ich, setIch] = useState<Ich>(anfang);
    const pfad = usePathname();
    const pfadRef = useRef(pfad);
    useEffect(() => {
        pfadRef.current = pfad;
    }, [pfad]);

    const zurBedienerauswahl = useCallback(() => {
        const zurueck = window.location.pathname + window.location.search;
        window.location.href = `/anmelden/bediener?zurueck=${encodeURIComponent(zurueck)}`;
    }, []);

    const aktualisieren = useCallback(async () => {
        const neu = await holeIch();
        // API gerade nicht erreichbar oder überlastet: niemanden abmelden, die nächste Prüfung entscheidet
        if (neu.unklar) return;
        setIch((alt) => {
            if (!istAnmeldeSeite(pfadRef.current)) {
                // Bediener weg (Timeout in der API, anderes Gerät, deaktiviert): zur Auswahl bzw. Anmeldung
                if ((alt.benutzer || (alt.unklar && sitzung.bediener)) && !neu.benutzer) {
                    if (!anmeldungErzwungen) window.location.reload();
                    else if (neu.geraet?.dauerhaft) zurBedienerauswahl();
                    else window.location.href = "/anmelden";
                }
            }
            return neu;
        });
    }, [zurBedienerauswahl, sitzung.bediener, anmeldungErzwungen]);

    // Cookies, die die API nicht mehr kennt (Gerät vom Admin abgemeldet, Bediener abgelaufen)
    useEffect(() => {
        if (anfang.unklar || istAnmeldeSeite(pfadRef.current)) return;
        const zurueck = encodeURIComponent(window.location.pathname + window.location.search);
        if ((sitzung.geraet || sitzung.bediener) && !anfang.geraet) {
            window.location.href = `/anmelden/abmelden?zurueck=${zurueck}`;
        } else if (sitzung.bediener && !anfang.benutzer) {
            // Löscht nur den abgelaufenen Bediener: danach Bedienerauswahl bzw. im Übergang zurück auf diese Seite
            window.location.href = `/anmelden/abmelden?nur=bediener&zurueck=${zurueck}`;
        }
    }, [sitzung.geraet, sitzung.bediener, anfang.geraet, anfang.benutzer, anfang.unklar]);

    // Beim Laden der Seite nicht prüfbar: wiederholen, bis die API antwortet
    useEffect(() => {
        if (!ich.unklar) return;
        let aktiv = true;
        let timer = 0;
        const spaeter = () => {
            timer = window.setTimeout(async () => {
                await aktualisieren().catch(() => {});
                if (aktiv) spaeter();
            }, PRUEF_UNKLAR_MS);
        };
        spaeter();
        return () => {
            aktiv = false;
            window.clearTimeout(timer);
        };
    }, [ich.unklar, aktualisieren]);

    // Regelmäßig und beim Zurückkehren zum Tab prüfen
    useEffect(() => {
        if (!ich.geraet) return;
        const timer = window.setInterval(aktualisieren, PRUEF_MS);
        const beiSichtbar = () => {
            if (document.visibilityState === "visible") void aktualisieren();
        };
        document.addEventListener("visibilitychange", beiSichtbar);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", beiSichtbar);
        };
    }, [ich.geraet, aktualisieren]);

    // Passwort muss nach dem Anlegen bzw. Zurücksetzen geändert werden
    useEffect(() => {
        if (ich.benutzer?.passwort_aendern && !pfad.startsWith("/konto") && !istAnmeldeSeite(pfad)) {
            window.location.href = "/konto?pflicht=1";
        }
    }, [ich.benutzer?.passwort_aendern, pfad]);

    // Inaktivität: nach der eingestellten Zeit abmelden (0 = nie)
    const minuten = ich.benutzer && ich.geraet ? ich.geraet.bediener_timeout_minuten : 0;
    useEffect(() => {
        if (!minuten || istAnmeldeSeite(pfad)) return;
        let letzte = Date.now();
        const aktiv = () => {
            letzte = Date.now();
        };
        AKTIVITAET.forEach((art) => window.addEventListener(art, aktiv, { passive: true }));
        const timer = window.setInterval(async () => {
            if (Date.now() - letzte >= minuten * 60_000) {
                window.clearInterval(timer);
                // Persönliche Anmeldung: wieder Benutzername und Passwort, sonst Bedienerauswahl
                // Ohne Pflicht: dieselbe Seite ohne Bediener
                const geraetWeg = await bedienerAbmelden();
                if (!anmeldungErzwungen) window.location.reload();
                else if (geraetWeg) window.location.href = "/anmelden";
                else zurBedienerauswahl();
            }
        }, 5_000);
        return () => {
            window.clearInterval(timer);
            AKTIVITAET.forEach((art) => window.removeEventListener(art, aktiv));
        };
    }, [minuten, pfad, zurBedienerauswahl, anmeldungErzwungen]);

    const wert: BenutzerKontext = {
        benutzer: ich.benutzer,
        geraet: ich.geraet,
        unklar: Boolean(ich.unklar),
        darf: (recht: string) => {
            // Nicht prüfbar: alles zeigen, die API prüft jedes Recht selbst
            if (ich.unklar) return true;
            const rechte = ich.benutzer ? ich.benutzer.rechte : gastRechte;
            return rechte.includes("*") || rechte.includes(recht);
        },
        aktualisieren,
    };
    return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}
