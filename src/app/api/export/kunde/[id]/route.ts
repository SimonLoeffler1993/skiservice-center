import { NextRequest, NextResponse } from "next/server";
import { apiFetch } from "@/lib/apianfrage";
import { config } from "@/lib/config";

const DATUM = /^\d{4}-\d{2}-\d{2}$/;

// Kundenbericht (PDF oder Excel) mit der Anmeldung aus dem Cookie von der API holen
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const eingang = request.nextUrl.searchParams;
    const format = eingang.get("format") ?? "pdf";
    const von = eingang.get("von");
    const bis = eingang.get("bis");
    if (!/^\d+$/.test(id) || !["pdf", "xlsx"].includes(format) || (von && !DATUM.test(von)) || (bis && !DATUM.test(bis))) {
        return new NextResponse("Nicht gefunden", { status: 404 });
    }

    const abfrage = new URLSearchParams({ format });
    if (von) abfrage.set("von", von);
    if (bis) abfrage.set("bis", bis);
    const antwort = await apiFetch(`${config.backendUrl}/api/v1/kunden/${id}/bericht?${abfrage}`, { cache: "no-store" });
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
