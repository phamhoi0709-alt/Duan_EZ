import { mediaUrl } from "../../../shared/config/media";


export function pickFileUrl(detail: any): string | null {
    const slug = detail?.payload?.slug || detail?.payload?.fileSlug || detail?.slug;
    if (slug) return mediaUrl(slug);

    const url = detail?.payload?.url || detail?.url;
    return url ?? null;
}
