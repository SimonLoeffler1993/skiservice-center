import jsQR from "jsqr";
import { BinaryBitmap, Code128Reader, DecodeHintType, HybridBinarizer, RGBLuminanceSource } from "@zxing/library";

export type EtikettTreffer =
    | { art: "service"; id: number; skiId: number | null }
    | { art: "verleih"; id: number; materialId: number | null };

function zahl(wert: string | null | undefined): number | null {
    return wert && /^\d+$/.test(wert) ? Number(wert) : null;
}

// Kurzcode vom Barcode-Etikett, wie skiserviceapi/app/services/etikettcode.py
const KURZCODE = /^SK([SV])-(\d+)(?:-(\d+))?$/i;

/**
 * Wertet den Inhalt eines Etiketts aus, QR-Code oder Barcode:
 * .../skiservice/anzeigen/{id}?ski={skiId}, .../saisonverleih/anzeigen/{id}?material={materialId}
 * (Host egal) oder SKS-{id}-{skiId} / SKV-{id}-{materialId}.
 * Andere Inhalte ergeben null.
 */
export function etikettAuswerten(text: string): EtikettTreffer | null {
    const kurz = text.trim().match(KURZCODE);
    if (kurz) {
        const id = Number(kurz[2]);
        const position = zahl(kurz[3]);
        return kurz[1].toUpperCase() === "S" ? { art: "service", id, skiId: position } : { art: "verleih", id, materialId: position };
    }

    let url: URL;
    try {
        url = new URL(text.trim());
    } catch {
        return null;
    }
    const treffer = url.pathname.match(/\/(skiservice|saisonverleih)\/anzeigen\/(\d+)\/?$/);
    if (!treffer) return null;
    const id = Number(treffer[2]);
    if (treffer[1] === "skiservice") {
        return { art: "service", id, skiId: zahl(url.searchParams.get("ski")) };
    }
    return { art: "verleih", id, materialId: zahl(url.searchParams.get("material")) };
}

// Nur Code 128 (Etiketten). Direkt der Code128Reader: MultiFormatReader schreibt bei jedem Bild
// ohne Barcode eine Warnung in die Konsole
let barcodeLeser: Code128Reader | null = null;
const GRUENDLICH = new Map<DecodeHintType, unknown>([[DecodeHintType.TRY_HARDER, true]]);

function barcodeLesen(grau: Uint8ClampedArray, breite: number, hoehe: number, gruendlich: boolean): string | null {
    const leser = (barcodeLeser ??= new Code128Reader());
    try {
        const quelle = new RGBLuminanceSource(grau, breite, hoehe);
        return leser.decode(new BinaryBitmap(new HybridBinarizer(quelle)), gruendlich ? GRUENDLICH : undefined).getText();
    } catch {
        // NotFoundException u.ä.: kein Barcode im Bild
        return null;
    }
}

// Um 90° gedreht, für Fotos mit quer liegendem Etikett (der Leser sucht nur waagerecht)
function gedreht(grau: Uint8ClampedArray, breite: number, hoehe: number): Uint8ClampedArray {
    const neu = new Uint8ClampedArray(grau.length);
    for (let y = 0; y < hoehe; y++) {
        for (let x = 0; x < breite; x++) {
            neu[x * hoehe + (hoehe - 1 - y)] = grau[y * breite + x];
        }
    }
    return neu;
}

function barcodeSuchen(bild: ImageData, gruendlich: boolean): string | null {
    // Graustufen für zxing
    const grau = new Uint8ClampedArray(bild.width * bild.height);
    for (let i = 0, j = 0; i < grau.length; i++, j += 4) {
        grau[i] = (bild.data[j] * 299 + bild.data[j + 1] * 587 + bild.data[j + 2] * 114) / 1000;
    }
    return barcodeLesen(grau, bild.width, bild.height, gruendlich)
        ?? (gruendlich ? barcodeLesen(gedreht(grau, bild.width, bild.height), bild.height, bild.width, true) : null);
}

/**
 * QR-Code oder Barcode im Bild suchen, große Bilder werden vorher verkleinert.
 * gruendlich: zusätzlich invertierte QR-Codes und gründlichere Barcode-Suche (für Fotos).
 */
export function codeAusCanvas(quelle: CanvasImageSource, breite: number, hoehe: number, canvas: HTMLCanvasElement, maxBreite: number, gruendlich = false): string | null {
    const faktor = Math.min(1, maxBreite / breite);
    canvas.width = Math.round(breite * faktor);
    canvas.height = Math.round(hoehe * faktor);
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx || canvas.width === 0 || canvas.height === 0) return null;
    ctx.drawImage(quelle, 0, 0, canvas.width, canvas.height);
    const bild = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(bild.data, bild.width, bild.height, { inversionAttempts: gruendlich ? "attemptBoth" : "dontInvert" });
    return code?.data ?? barcodeSuchen(bild, gruendlich);
}

// Foto aus der Kamera-App auswerten (funktioniert auch ohne HTTPS)
export async function codeAusDatei(datei: File): Promise<string | null> {
    const bitmap = await createImageBitmap(datei);
    try {
        const canvas = document.createElement("canvas");
        // Erst verkleinert (schnell), dann in voller Größe für kleine Codes im Bild
        return codeAusCanvas(bitmap, bitmap.width, bitmap.height, canvas, 1280, true)
            ?? codeAusCanvas(bitmap, bitmap.width, bitmap.height, canvas, 2560, true);
    } finally {
        bitmap.close();
    }
}
