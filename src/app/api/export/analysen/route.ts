import { NextRequest, NextResponse } from "next/server";

import { apiFetch } from "@/lib/apianfrage";
import { config } from "@/lib/config";
import { PivotAnfrageSchema } from "@/types/analysentypes";

function leseAnfrage(text: string | null) {
    try {
        return PivotAnfrageSchema.safeParse(JSON.parse(text ?? "")).data;
    } catch {
        return undefined;
    }
}

// Pivot-Auswertung als Excel mit der Anmeldung aus dem Cookie von der API holen. k = Anfrage als JSON
export async function GET(request: NextRequest) {
    const anfrage = leseAnfrage(request.nextUrl.searchParams.get("k"));
    if (!anfrage) return new NextResponse("Ungültige Auswertung", { status: 400 });

    const antwort = await apiFetch(`${config.backendUrl}/api/v1/analysen/pivot/xlsx`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(anfrage),
        cache: "no-store",
    });
    if (antwort.status === 401) {
        return NextResponse.redirect(new URL("/anmelden", request.nextUrl.origin));
    }
    const kopf = new Headers();
    for (const name of ["content-type", "content-disposition", "content-length"]) {
        const wert = antwort.headers.get(name);
        if (wert) kopf.set(name, wert);
    }
    return new NextResponse(antwort.body, { status: antwort.status, headers: kopf });
}
