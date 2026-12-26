// Wie lange TanStack Query unbenutzte Daten behält (gcTime), bei Daten, die im Browser eine Stunde bleiben sollen.
// Auf dem Server Infinity: jeder andere Wert startet einen Timer, der die Daten jeder vorgeladenen Seite so lange
// im Speicher hält. Ohne Timer verschwinden sie mit dem QueryClient der Anfrage.
export const EINE_STUNDE_BEHALTEN = typeof window === "undefined" ? Infinity : 1000 * 60 * 60;
