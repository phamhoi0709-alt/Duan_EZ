export function resolveStoredAppDomain(inputDomain: any): string | null {
    if (!inputDomain || typeof inputDomain !== "object") return null;

    const candidates = [
        inputDomain
    ];

    for (const value of candidates) {
        if (typeof value === "string" && value.trim()) {
            return value.trim();
        }
    }

    return null;
}

export function normalizeBaseDomain(input?: string | null): string {
    const raw = String(input ?? "").trim();

    if (!raw) return "https://ezsharing.vn";

    const noTrailing = raw.replace(/\/+$/, "");

    if (/^https?:\/\//i.test(noTrailing)) {
        return noTrailing;
    }

    return `https://${noTrailing}`;
}

export function buildBioLinkPublicUrl(baseDomain?: string | null, slug?: string | null) {
    const base = normalizeBaseDomain(baseDomain);
    const safeSlug = String(slug ?? "").trim().replace(/^\/+/, "");
    return `${base}/link/${safeSlug}`;
}