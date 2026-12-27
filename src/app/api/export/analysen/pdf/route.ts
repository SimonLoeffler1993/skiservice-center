import { NextRequest } from "next/server";

import { apiFetch } from "@/lib/apianfrage";
import { config } from "@/lib/config";
import { dateiAntwort } from "@/lib/dateiantwort";

// Die gezeigte Analyse als PDF mit der Anmeldung aus dem Cookie von der API zeichnen lassen. Den Inhalt prüft die API
export async function POST(request: NextRequest) {
    return dateiAntwort(await apiFetch(`${config.backendUrl}/api/v1/analysen/pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text(),
        cache: "no-store",
    }));
}
