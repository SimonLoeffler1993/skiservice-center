import Link from "next/link";
import { ChevronRight, Loader2, Plus, ServerCrash, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Raster der Listen: Handy 1, Tablet 2, ab xl 3 Spalten
export const LISTEN_RASTER = "grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3";

const KARTE = "rounded-xl border bg-card transition-colors hover:border-foreground/20 hover:bg-muted/40";

// Ganze Karte antippbar, Chevron rechts als Hinweis.
// aktion = Knopf rechts neben dem Link, nicht darin: Knöpfe in einem Link sind ungültig und würden die Seite wechseln
export function ListenKarte({ href, children, className, aktion }: { href: string; children: React.ReactNode; className?: string; aktion?: React.ReactNode }) {
    const karte = (
        <Link
            href={href}
            className={cn(
                "group flex items-stretch gap-2 rounded-xl p-4 active:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                aktion ? "min-w-0 flex-1" : KARTE,
                !aktion && className,
            )}
        >
            <div className="min-w-0 flex-1 space-y-2">{children}</div>
            <ChevronRight className="h-5 w-5 shrink-0 self-center text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </Link>
    );
    if (!aktion) return karte;
    return (
        <div className={cn("flex items-center", KARTE, className)}>
            {karte}
            {aktion}
        </div>
    );
}

// Ende der Liste: Sentinel fürs Nachladen und dezenter Status
export function ListenFuss({ sentinel, laedt, alleGeladen, anzahl, einheit, fehler = false, nochmal }: {
    sentinel: (element: Element | null) => void;
    laedt: boolean;
    alleGeladen: boolean;
    anzahl: number;
    einheit: string;
    // Nachladen gescheitert
    fehler?: boolean;
    nochmal?: () => unknown;
}) {
    return (
        <div ref={sentinel} className="flex min-h-12 items-center justify-center text-sm text-muted-foreground">
            {fehler ? (
                <span className="flex items-center gap-3">
                    Weitere {einheit} konnten nicht geladen werden.
                    <Button variant="outline" onClick={() => nochmal?.()}>Erneut versuchen</Button>
                </span>
            ) : laedt ? (
                <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /> Weitere werden geladen...</span>
            ) : alleGeladen && anzahl > 0 ? (
                <span>Alle {anzahl} {einheit} geladen</span>
            ) : null}
        </div>
    );
}

// Laden gescheitert: nicht mit einer leeren Liste verwechseln
export function ListenFehler({ titel, laedt, nochmal }: { titel: string; laedt: boolean; nochmal: () => unknown }) {
    return (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-destructive/40 bg-muted/30 px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background shadow-sm">
                <ServerCrash className="h-7 w-7 text-destructive" />
            </span>
            <p className="text-lg font-medium">{titel}</p>
            <Button variant="outline" className="h-10" disabled={laedt} onClick={() => nochmal()}>
                {laedt ? "Versuche erneut..." : "Erneut versuchen"}
            </Button>
        </div>
    );
}

// Leerzustand mit Button zum Anlegen
export function ListenLeer({ icon: Icon, titel, neuHref, neuText }: { icon: LucideIcon; titel: string; neuHref: string; neuText: string }) {
    return (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-background shadow-sm">
                <Icon className="h-7 w-7 text-muted-foreground" />
            </span>
            <p className="text-lg font-medium">{titel}</p>
            <Button asChild variant="outline" className="h-10">
                <Link href={neuHref}>
                    <Plus className="h-4 w-4" />
                    {neuText}
                </Link>
            </Button>
        </div>
    );
}

// Platzhalter beim ersten Laden
export function ListenSkeleton({ ansicht = "kacheln" }: { ansicht?: "kacheln" | "liste" }) {
    if (ansicht === "liste") {
        return (
            <div className="divide-y overflow-hidden rounded-lg border bg-card">
                {Array.from({ length: 10 }, (_, index) => (
                    <div key={index} className="flex h-12 items-center gap-4 px-3">
                        <Skeleton className="h-5 w-24" />
                        <Skeleton className="h-5 w-40" />
                        <Skeleton className="ml-auto h-5 w-24" />
                        <Skeleton className="h-5 w-16" />
                    </div>
                ))}
            </div>
        );
    }
    return (
        <div className={LISTEN_RASTER}>
            {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="space-y-3 rounded-xl border p-4">
                    <div className="flex justify-between">
                        <Skeleton className="h-6 w-28" />
                        <Skeleton className="h-6 w-24" />
                    </div>
                    <Skeleton className="h-5 w-40" />
                    <Skeleton className="h-4 w-52" />
                    <div className="flex justify-between">
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-6 w-16" />
                    </div>
                </div>
            ))}
        </div>
    );
}
