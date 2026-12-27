import { NextRequest, NextResponse } from "next/server";

import { apiFetch } from "@/lib/apianfrage";
import { config } from "@/lib/config";
import { dateiAntwort } from "@/lib/dateiantwort";

// Saisonvergleich als Excel. saisons = IDs von links nach rechts, stichtag = 1
export async function GET(request: NextRequest) {
    const eingang = request.nextUrl.searchParams;
    const saisons = eingang.get("saisons") ?? "";
    if (!/^\d+(,\d+){0,4}$/.test(saisons)) return NextResponse.json({ detail: "Ungültige Saisons" }, { status: 400 });

    const abfrage = new URLSearchParams({ stichtag: String(eingang.get("stichtag") === "1") });
    for (const saison of saisons.split(",")) abfrage.append("saison", saison);
    return dateiAntwort(await apiFetch(`${config.backendUrl}/api/v1/analysen/vergleich/xlsx?${abfrage}`, { cache: "no-store" }));
}
