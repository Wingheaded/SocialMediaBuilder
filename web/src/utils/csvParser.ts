import Papa from 'papaparse';
import { parse } from 'date-fns';
import { MONTHS } from '../types/index.ts';
import type { Post, Platform, PostStatus, PostFormat } from '../types/index.ts';

export interface CsvRow {
    [key: string]: string;
}

export interface ParseResult {
    data: Partial<Post>[];
    errors: string[];
    headers: string[];
}

const NORMALIZE_HEADERS: Record<string, string> = {
    'título': 'title',
    'titulo': 'title',
    'title': 'title',
    'post copy': 'copy',
    'copy': 'copy',
    'data': 'date',
    'date': 'date',
    'scheduledfor': 'date',
    'scheduled for': 'date',
    'formato': 'format',
    'format': 'format',
    'plataforma': 'platform',
    'platform': 'platform',
    'status': 'status',
    'estado': 'status',
    'brand id': 'brandId',
    'brandname': 'brandId',
    'brand name': 'brandId',
    'brand': 'brandId',
    'marca': 'brandId',
    'brandid': 'brandId',
    'brand_id': 'brandId',
    'id da marca': 'brandId',
    'postid': 'postId',
    'post id': 'postId',
    'month': 'month',
    'mês': 'month',
    'mes': 'month',
    'linkedinurl': 'publishedUrl',
    'publishedurl': 'publishedUrl',
    'published url': 'publishedUrl',
    'url': 'publishedUrl',
    'link': 'publishedUrl',
    'error': 'error',
    'erro': 'error',
};

const FORMAT_MAPPING: Record<string, PostFormat> = {
    'imagem': 'image',
    'image': 'image',
    'video': 'video',
    'vídeo': 'video',
    'reel': 'reel',
    'reels': 'reel',
    'story': 'story',
    'stories': 'story',
    'carrossel': 'carousel',
    'carousel': 'carousel',
    'texto': 'text',
    'text': 'text'
};

const STATUS_MAPPING: Record<string, PostStatus> = {
    'postado': 'posted',
    'publicado': 'posted',
    'posted': 'posted',
    'agendado': 'scheduled',
    'scheduled': 'scheduled',
    'rascunho': 'draft',
    'draft': 'draft',
    'aprovado': 'approved',
    'approved': 'approved',
    'pending approval': 'pending_approval',
    'pending_approval': 'pending_approval',
    'em aprovação': 'pending_approval',
    'em aprovacao': 'pending_approval',
    'rejected': 'rejected',
    'rejeitado': 'rejected',
    'ready': 'ready',
    'erro': 'error',
    'error': 'error'
};

const PLATFORM_MAPPING: Record<string, Platform> = {
    'linkedin': 'linkedin',
    'instagram': 'instagram',
    'facebook': 'facebook',
    'tiktok': 'tiktok',
    'tik tok': 'tiktok',
    'youtube': 'youtube',
};

function normalizeKey(key: string): string {
    return key
        .toLowerCase()
        .trim()
        .replace(/^\ufeff/, '')
        .replace(/^"|"$/g, '');
}

function parseDateValue(value: string): Date | null {
    const parsedDate = parse(value, 'dd/MM/yyyy', new Date());
    if (!Number.isNaN(parsedDate.getTime())) return parsedDate;

    const standardDate = new Date(value);
    if (!Number.isNaN(standardDate.getTime())) return standardDate;

    return null;
}

export const parsePostCsv = (file: File): Promise<ParseResult> => {
    return new Promise((resolve) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            encoding: 'UTF-8', // Enforce UTF-8 to handle accented characters like 'Título'
            complete: (results) => {
                const parsedPosts: Partial<Post>[] = [];
                const errors: string[] = [];
                const headers = (results.meta.fields || []).map((header) => {
                    const cleanHeader = normalizeKey(header);
                    return NORMALIZE_HEADERS[cleanHeader] || cleanHeader;
                });

                (results.data as CsvRow[]).forEach((row, index) => {
                    const rowNumber = index + 2;
                    const rowErrors: string[] = [];

                    const normalizedRow: CsvRow = {};
                    Object.keys(row).forEach((key) => {
                        const cleanKey = normalizeKey(key);
                        const mappedKey = NORMALIZE_HEADERS[cleanKey] || cleanKey;
                        normalizedRow[mappedKey] = row[key]?.trim();
                    });

                    const hasAnyValue = Object.values(normalizedRow).some(value => Boolean(value));
                    if (!hasAnyValue) return;

                    if (!normalizedRow.title && !normalizedRow.copy) {
                        rowErrors.push('missing title (or copy fallback)');
                    }

                    let platform: Platform | null = null;
                    if (!normalizedRow.platform) {
                        rowErrors.push('missing platform');
                    } else {
                        const mappedPlatform = PLATFORM_MAPPING[normalizedRow.platform.toLowerCase()];
                        if (!mappedPlatform) {
                            rowErrors.push(`invalid platform "${normalizedRow.platform}"`);
                        } else {
                            platform = mappedPlatform;
                        }
                    }

                    let format: PostFormat = 'image';
                    if (normalizedRow.format) {
                        const mappedFormat = FORMAT_MAPPING[normalizedRow.format.toLowerCase()];
                        if (!mappedFormat) {
                            rowErrors.push(`invalid format "${normalizedRow.format}"`);
                        } else {
                            format = mappedFormat;
                        }
                    }

                    let status: PostStatus = 'draft';
                    if (normalizedRow.status) {
                        const mappedStatus = STATUS_MAPPING[normalizedRow.status.toLowerCase()];
                        if (!mappedStatus) {
                            rowErrors.push(`invalid status "${normalizedRow.status}"`);
                        } else {
                            status = mappedStatus;
                        }
                    }

                    let scheduledFor: Date | undefined;
                    if (normalizedRow.date) {
                        const parsed = parseDateValue(normalizedRow.date);
                        if (!parsed) {
                            rowErrors.push(`invalid date "${normalizedRow.date}" (use DD/MM/YYYY)`);
                        } else {
                            scheduledFor = parsed;
                        }
                    }

                    if (status === 'scheduled' && !scheduledFor) {
                        rowErrors.push('status "scheduled" requires a valid date');
                    }

                    if (status === 'posted' && !normalizedRow.publishedUrl) {
                        rowErrors.push('status "posted" requires publishedUrl');
                    }

                    if (status === 'error' && !normalizedRow.error) {
                        rowErrors.push('status "error" requires error description');
                    }

                    if (rowErrors.length > 0 || !platform) {
                        errors.push(`Row ${rowNumber}: ${rowErrors.join(', ')}`);
                        return;
                    }

                    const monthFromDate = (scheduledFor || new Date()).getMonth();
                    const month = normalizedRow.month || MONTHS[monthFromDate];

                    parsedPosts.push({
                        title: normalizedRow.title || normalizedRow.copy || 'Untitled Post',
                        copy: normalizedRow.copy || '',
                        platform,
                        format,
                        status,
                        brandId: normalizedRow.brandId,
                        month,
                        postId: normalizedRow.postId,
                        scheduledFor,
                        publishedUrl: normalizedRow.publishedUrl || undefined,
                        error: normalizedRow.error || undefined,
                    });
                });

                resolve({ data: parsedPosts, errors, headers });
            },
            error: (error) => {
                resolve({ data: [], errors: [error.message], headers: [] });
            }
        });
    });
};
