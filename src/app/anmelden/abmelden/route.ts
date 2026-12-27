// Löscht ungültige Anmelde-Cookies (Gerät abgelaufen oder vom Admin abgemeldet) und geht zur Anmeldung.
// ?nur=bediener löscht nur den abgelaufenen Bediener, das Gerät bleibt angemeldet (Bedienerauswahl).
// Ist die Anmeldung nicht erzwungen, geht es stattdessen direkt zurück auf die Seite.
// Server Components dürfen keine Cookies löschen, deshalb dieser Route Handler.

import { NextRequest, NextResponse } from "next/server";

import { sicheresZiel } from "@/components/anmeldung/anmeldeziel";
import { holeStatus } from "@/lib/anmeldungactions";
import { loescheAlles, loescheBediener } from "@/lib/sitzung";

export async function GET(request: NextRequest) {
    const { origin, searchParams } = request.nextUrl;
    const nurBediener = searchParams.get("nur") === "bediener";
    if (nurBediener) await loescheBediener();
    else await loescheAlles();

    // Nur innerhalb des Centers (new URL macht aus "/\\host" sonst eine fremde Adresse)
    const zurueck = new URL(sicheresZiel(searchParams.get("zurueck")), origin);
    const pfad = zurueck.origin === origin ? zurueck.pathname + zurueck.search : "/";

    const status = await holeStatus();
    if (status.success && !status.data.anmeldung_erzwungen) return NextResponse.redirect(new URL(pfad, origin));

    const ziel = new URL(nurBediener ? "/anmelden/bediener" : "/anmelden", origin);
    if (pfad !== "/") ziel.searchParams.set("zurueck", pfad);
    return NextResponse.redirect(ziel);
}
