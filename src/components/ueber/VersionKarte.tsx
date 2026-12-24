import { GitCommitHorizontal } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Version } from "@/lib/version";

type VersionKarteProps = {
    titel: string;
    // Name des GitHub-Repos für den Commit-Link
    repo: string;
    // null = nicht erreichbar
    version: Version | null;
    fehler?: React.ReactNode;
};

const GITHUB = "https://github.com/SimonLoeffler1993";

export default function VersionKarte({ titel, repo, version, fehler }: VersionKarteProps) {
    return (
        <Card>
            <CardHeader>
                <CardTitle>{titel}</CardTitle>
                <CardDescription>{repo}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1">
                {version ? (
                    <>
                        <p className="text-3xl font-semibold tabular-nums">{version.version}</p>
                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <GitCommitHorizontal className="h-4 w-4" />
                            {version.commit && /^[0-9a-f]{7,40}$/i.test(version.commit) ? (
                                <a
                                    href={`${GITHUB}/${repo}/commit/${version.commit}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-mono underline underline-offset-2"
                                >
                                    {version.commit}
                                </a>
                            ) : (
                                <span>{version.commit ?? "lokaler Build"}</span>
                            )}
                        </p>
                    </>
                ) : (
                    <div className="text-sm text-red-700">{fehler}</div>
                )}
            </CardContent>
        </Card>
    );
}
