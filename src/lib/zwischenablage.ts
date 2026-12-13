// Kopiert einen Text in die Zwischenablage und meldet, ob es geklappt hat.
// Die Zwischenablage-API gibt es nur über HTTPS und localhost, sonst über ein unsichtbares Textfeld.
export async function kopiereText(text: string): Promise<boolean> {
    if (navigator.clipboard) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch {
            // z.B. Berechtigung verweigert, dann der Ersatzweg
        }
    }

    const vorherFokus = document.activeElement;
    const feld = document.createElement("textarea");
    feld.value = text;
    feld.readOnly = true;
    feld.style.position = "fixed";
    feld.style.top = "0";
    feld.style.opacity = "0";
    document.body.appendChild(feld);
    try {
        feld.select();
        return document.execCommand("copy");
    } catch {
        return false;
    } finally {
        feld.remove();
        if (vorherFokus instanceof HTMLElement) vorherFokus.focus({ preventScroll: true });
    }
}
