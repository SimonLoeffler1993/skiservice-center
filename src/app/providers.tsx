// app/providers.tsx
"use client"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"

import { useState } from "react"

import { BackendUrlProvider } from "@/context/backend-context"
import { BenutzerProvider } from "@/context/benutzer-context"
import type { Ich } from "@/types/anmeldung"

export function Providers({ children, backendUrl, ich, sitzung, gastRechte, anmeldungErzwungen }: {
    children: React.ReactNode;
    backendUrl: string;
    ich: Ich;
    sitzung: { geraet: boolean; bediener: boolean };
    gastRechte: string[];
    anmeldungErzwungen: boolean;
}) {
    // Daten 1min im Cache behalten, damit nicht bei jedem Seitenwechsel neu geladen werden muss
    const [queryClient] = useState(() => new QueryClient({
        defaultOptions: {
            queries: { staleTime: 60 * 1000, retry: 2 }
        }
    }))
    // const queryClient = new QueryClient();

    return (
        <QueryClientProvider client={queryClient}>
            <BackendUrlProvider backendUrl={backendUrl}>
                <BenutzerProvider anfang={ich} sitzung={sitzung} gastRechte={gastRechte} anmeldungErzwungen={anmeldungErzwungen}>
                    {children}
                </BenutzerProvider>
            </BackendUrlProvider>
            <ReactQueryDevtools initialIsOpen={false} />
        </QueryClientProvider>
    )
}