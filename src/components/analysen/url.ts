// Parameter in der Adresse setzen (null = entfernen), ohne die Seite neu vom Server zu laden
export function urlSetzen(werte: Record<string, string | null>) {
    const parameter = new URLSearchParams(window.location.search);
    for (const [name, wert] of Object.entries(werte)) {
        if (wert === null) parameter.delete(name);
        else parameter.set(name, wert);
    }
    const text = parameter.toString();
    window.history.replaceState(null, "", text ? `${window.location.pathname}?${text}` : window.location.pathname);
}
