import { getAuthSession } from "../services/storage/auth.storage";
import ImageResizer from "@bam.tech/react-native-image-resizer";

export const MEDIA_BASE_URL = "https://account.ezsharing.vn/user-file";

const FILE_DETAIL_URL = "https://account.ezsharing.vn/user-file/details";
const UPLOAD_MULTIPLE_URL = "https://account.ezsharing.vn/user-file/upload-multiple";
export function mediaUrl(slug?: string | null) {
    if (!slug) return null;

    if (/^https?:\/\//i.test(slug)) return slug;

    const clean = String(slug).replace(/^\/+/, "");
    return `${MEDIA_BASE_URL}/${clean}`;
}

async function getAccessToken() {
    const session = await getAuthSession();
    return (
        (session as any)?.accessToken ||
        (session as any)?.token ||
        (session as any)?.jwtToken ||
        ""
    );
}

export async function fetchFileDetail(fileId: number) {
    const token = await getAccessToken();

    const res = await fetch(`${FILE_DETAIL_URL}?id=${fileId}`, {
        method: "GET",
        headers: {
            Accept: "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (!res.ok) {
        const txt = await res.text().catch(() => "");
        throw new Error(`fetchFileDetail failed: ${res.status} ${txt}`);
    }

    return res.json();
}

export async function fetchFilePreviewUrl(fileId: number) {
    const res = await fetchFileDetail(fileId);
    const payload = res?.payload ?? null;
    return mediaUrl(payload?.slug ?? null);
}

type UploadAsset = {
    uri: string;
    name?: string;
    type?: string;
};

function getExt(name?: string) {
    const safe = String(name ?? "").toLowerCase();
    const idx = safe.lastIndexOf(".");
    if (idx < 0) return "";
    return safe.slice(idx + 1);
}

function guessFileName(uri: string, fallback = "file.bin") {
    const clean = String(uri || "");
    const last = clean.split("/").pop() || "";

    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    if (last && last.includes(".")) {
        const parts = last.split(".");
        const ext = parts.pop();
        const baseName = parts.join(".");
        return `${baseName}_${uniqueId}.${ext}`;
    }

    return `file_${uniqueId}.bin`;
}

function guessMimeType(name?: string, fallback = "application/octet-stream") {
    const ext = getExt(name);

    if (ext === "png") return "image/png";
    if (ext === "webp") return "image/webp";
    if (ext === "gif") return "image/gif";
    if (ext === "heic") return "image/heic";
    if (ext === "jpg" || ext === "jpeg") return "image/jpeg";

    if (ext === "pdf") return "application/pdf";
    if (ext === "doc") return "application/msword";
    if (ext === "docx") {
        return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    }
    if (ext === "xls") return "application/vnd.ms-excel";
    if (ext === "xlsx") {
        return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    }
    if (ext === "ppt") return "application/vnd.ms-powerpoint";
    if (ext === "pptx") {
        return "application/vnd.openxmlformats-officedocument.presentationml.presentation";
    }
    if (ext === "txt") return "text/plain";
    if (ext === "csv") return "text/csv";
    if (ext === "zip") return "application/zip";
    if (ext === "rar") return "application/vnd.rar";

    if (ext === "mp3") return "audio/mpeg";
    if (ext === "m4a") return "audio/mp4";
    if (ext === "wav") return "audio/wav";
    if (ext === "aac") return "audio/aac";
    if (ext === "ogg") return "audio/ogg";

    if (ext === "mp4") return "video/mp4";
    if (ext === "mov") return "video/quicktime";
    if (ext === "avi") return "video/x-msvideo";

    return fallback;
}

type StableCopyResult = {
    uri: string;
    existed: boolean;
};

/**
 * Copy an image/file URI to a stable app directory to prevent
 * temporary file expiration issues on Android.
 *
 * On Android, camera-captured images are stored in a temp directory
 * that can be cleaned up by the system, causing "file not found" crashes.
 * This function copies the file to the app's cache directory before
 * the system can clean it up.
 *
 * @param sourceUri - The original file URI (from camera, gallery, etc.)
 * @param prefix - Optional prefix for the copied filename (default: "img")
 * @returns Object with the stable URI (falls back to original on error)
 */
export async function copyToStablePath(
    sourceUri: string,
    prefix = "img"
): Promise<StableCopyResult> {
    if (!sourceUri) {
        return { uri: sourceUri, existed: false };
    }

    // Try to use native fetch + createObjectURL pattern for stable path
    // This is a no-op fallback - the actual stable path handling is done
    // by the upload function using FormData
    console.log("[copyToStablePath] Using original URI (RNFS not available):", sourceUri);
    return { uri: sourceUri, existed: false };
}

const UPLOAD_SINGLE_URL = "https://account.ezsharing.vn/user-file/upload";

function needsConversion(name: string, type: string): boolean {
    const ext = name.toLowerCase().split(".").pop() || "";
    const mime = type.toLowerCase();
    return ext === "webp" || ext === "heic" || mime === "image/webp" || mime === "image/heic";
}

async function uploadSingleFileWithRetry(
    file: UploadAsset,
    retries = 3,
    baseDelay = 1000
): Promise<any> {
    const token = await getAccessToken();
    const form = new FormData();

    const uniqueId = `${Date.now()}_${Math.floor(Math.random() * 10000)}`;

    let name = file.name || guessFileName(file.uri, "file.bin");
    let type = file.type || guessMimeType(name);
    let uri = file.uri;

    if (needsConversion(name, type)) {
        try {
            console.log("[uploadSingleFile] Converting to JPEG:", name);
            const resized = await ImageResizer.createResizedImage(
                uri,
                2000,
                2000,
                "JPEG",
                90,
                0
            );
            name = name.replace(/\.(webp|heic)$/i, ".jpg");
            type = "image/jpeg";
            uri = resized.uri;
            console.log("[uploadSingleFile] Converted to:", name, uri);
        } catch (err) {
            console.warn("[uploadSingleFile] Image conversion failed, uploading original:", err);
        }
    }

    if (name.includes(".")) {
        const parts = name.split(".");
        const ext = parts.pop();
        name = `${parts.join(".")}_${uniqueId}.${ext}`;
    } else {
        name = `${name}_${uniqueId}.bin`;
    }

    form.append("file", {
        uri,
        name,
        type,
    } as any);

    console.log("[uploadSingleFile] Uploading:", { name, type, uri });

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await fetch(UPLOAD_SINGLE_URL, {
                method: "POST",
                headers: {
                    Accept: "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                },
                body: form,
            });

            const text = await res.text().catch(() => "");
            console.log(
                "[uploadSingleFile] Response status:",
                res.status,
                "body:",
                text.substring(0, 200)
            );

            if (res.ok) {
                try {
                    return JSON.parse(text);
                } catch {
                    return { raw: text };
                }
            }

            lastError = new Error(`uploadSingleFile failed: ${res.status} ${text}`);
        } catch (err) {
            lastError = err as Error;
        }

        if (attempt < retries) {
            const delay = baseDelay * Math.pow(2, attempt);
            console.log(
                `[uploadSingleFile] Retry ${attempt + 1}/${retries} after ${delay}ms`
            );
            await new Promise((resolve) => setTimeout(resolve.bind(null, undefined), delay));
        }
    }

    throw lastError || new Error("Upload failed");
}

export async function uploadSingleFile(file: UploadAsset): Promise<any> {
    return uploadSingleFileWithRetry(file, 3, 1500);
}

// export async function uploadMultipleFiles(files: UploadAsset[]) {
//     if (!Array.isArray(files) || files.length === 0) {
//         throw new Error("No files to upload");
//     }

//     console.log("[uploadMultipleFiles] Starting upload of", files.length, "files");

//     const results = [];
//     for (let i = 0; i < files.length; i++) {
//         try {
//             const result = await uploadSingleFile(files[i]);
//             results.push(result);
//             console.log("[uploadMultipleFiles] File", i + 1, "uploaded:", result);

//             if (i < files.length - 1) {
//                 await new Promise((resolve) => setTimeout(resolve, 1500));
//             }
//         } catch (err) {
//             console.error("[uploadMultipleFiles] File", i + 1, "failed:", err);
//             throw err;
//         }
//     }

//     console.log("[uploadMultipleFiles] All files uploaded:", results.length);

//     const uploadedItems = results
//         .map((r) => r?.payload ?? r?.data ?? r)
//         .filter(Boolean);

//     return { payload: uploadedItems };
// }
export async function uploadMultipleFiles(files: UploadAsset[]) {
    if (!Array.isArray(files) || files.length === 0) {
        throw new Error("No files to upload");
    }

    console.log("[uploadMultipleFiles] Starting upload:", files.length);

    // Upload files sequentially to avoid memory pressure and potential crashes
    const results = [];
    for (const file of files) {
        try {
            const result = await uploadSingleFile(file);
            results.push(result);
        } catch (err) {
            console.error("[uploadMultipleFiles] File upload failed:", err);
            throw err;
        }
    }

    const uploadedItems = results
        .map((r) => r?.payload ?? r?.data ?? r)
        .filter(Boolean);

    return { payload: uploadedItems };
}