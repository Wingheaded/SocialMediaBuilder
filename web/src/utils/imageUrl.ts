export function toEmbeddableImageUrl(url?: unknown): string {
    if (typeof url !== 'string') return '';

    const trimmed = url.trim();
    if (!trimmed) return '';

    if (trimmed.startsWith('data:image/')) {
        return trimmed;
    }

    const fileId = extractGoogleDriveFileId(trimmed);
    if (fileId) {
        return `https://lh3.googleusercontent.com/d/${fileId}=w1000`;
    }

    return trimmed;
}

function extractGoogleDriveFileId(url: string): string | null {
    try {
        const parsedUrl = new URL(url);
        if (!isGoogleDriveHost(parsedUrl.hostname)) {
            return null;
        }

        const pathMatch = parsedUrl.pathname.match(/\/(?:file\/d|d)\/([a-zA-Z0-9_-]+)/);
        if (pathMatch?.[1]) {
            return pathMatch[1];
        }

        const idParam = parsedUrl.searchParams.get('id');
        if (idParam) {
            return idParam;
        }

        const segments = parsedUrl.pathname.split('/').filter(Boolean);
        const fileSegment = segments.findIndex((segment) => segment === 'd');
        if (fileSegment >= 0 && segments[fileSegment + 1]) {
            return segments[fileSegment + 1];
        }

        const downloadSegment = segments.findIndex((segment) => segment === 'download');
        if (downloadSegment >= 0) {
            const altIdParam = parsedUrl.searchParams.get('id');
            if (altIdParam) {
                return altIdParam;
            }
        }
    } catch {
        return null;
    }

    return null;
}

function isGoogleDriveHost(hostname: string): boolean {
    return hostname.includes('drive.google.com')
        || hostname.includes('drive.usercontent.google.com')
        || hostname.includes('lh3.googleusercontent.com');
}
