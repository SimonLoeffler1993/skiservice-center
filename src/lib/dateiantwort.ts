import { NextResponse } from "next/server";

// Datei der API weiterreichen, mit Status und Dateinamen. Auch Fehler gehen so mit ihrem Text an den Browser
export function dateiAntwort(antwort: Response) {
    const kopf = new Headers();
    for (const name of ["content-type", "content-disposition", "content-length"]) {
        const wert = antwort.headers.get(name);
        if (wert) kopf.set(name, wert);
    }
    return new NextResponse(antwort.body, { status: antwort.status, headers: kopf });
}
