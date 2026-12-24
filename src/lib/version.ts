import paket from "../../package.json";

export type Version = {
    version: string;
    // Kurzer Commit-Hash, nur im Image aus GitHub Actions gesetzt
    commit: string | null;
};

/** Installierte Version des Centers: Nummer aus package.json (gemeinsam mit der API erhöht), Commit vom Docker-Build. */
export function centerVersion(): Version {
    return { version: paket.version, commit: process.env.APP_COMMIT?.trim() || null };
}
