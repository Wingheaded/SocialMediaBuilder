import Papa from 'papaparse';
import { parse } from 'date-fns';
import type { Post, PostStatus, PostFormat } from '../types/index.ts';

export interface CsvRow {
    [key: string]: string;
}

export interface ParseResult {
    data: Partial<Post>[];
    errors: string[];
}

const NORMALIZE_HEADERS: Record<string, string> = {
    'título': 'title',
    'titulo': 'title',
    'post copy': 'copy',
    'copy': 'copy',
    'data': 'date',
    'date': 'date',
    'formato': 'format',
    'format': 'format',
    'status': 'status',
    'estado': 'status',
    'linkedinurl': 'publishedUrl',
    'url': 'publishedUrl',
    'link': 'publishedUrl'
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
    'aprovado': 'ready',
    'ready': 'ready',
    'erro': 'error',
    'error': 'error'
};

export const parsePostCsv = (file: File): Promise<ParseResult> => {
    return new Promise((resolve) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            encoding: 'UTF-8', // Enforce UTF-8 to handle accented characters like 'Título'
            complete: (results) => {
                const parsedPosts: Partial<Post>[] = [];
                const errors: string[] = [];

                (results.data as CsvRow[]).forEach((row, index) => {
                    try {
                        // Helper: Robust key normalization
                        const normalizeKey = (key: string): string => {
                            return key
                                .toLowerCase()
                                .trim()
                                .replace(/^\ufeff/, '') // Strip BOM
                                .replace(/^"|"$/g, ''); // Strip surrounding quotes
                        };

                        // Normalize keys (lowercase and map)
                        const normalizedRow: CsvRow = {};
                        Object.keys(row).forEach(key => {
                            const cleanKey = normalizeKey(key);
                            const mappedKey = NORMALIZE_HEADERS[cleanKey] || cleanKey;

                            // Debugging log (temporary, can be removed later)
                            // console.log(`Original: "${key}" -> Clean: "${cleanKey}" -> Mapped: "${mappedKey}"`);

                            normalizedRow[mappedKey] = row[key]?.trim();
                        });


                        // Validation: Check for Title OR Copy
                        if (!normalizedRow.title && !normalizedRow.copy) {
                            // If the row is essentially empty (no title, copy, or date), just skip it
                            // This handles "ghost rows" at the end of CSVs (like P077,,,,,,)
                            if (!normalizedRow.date && !normalizedRow.status) {
                                return;
                            }

                            errors.push(`Row ${index + 2}: Missing title or copy`);
                            return;
                        }

                        // Map Format
                        let format: PostFormat = 'image'; // Default to image
                        if (normalizedRow.format) {
                            const lowerFormat = normalizedRow.format.toLowerCase();
                            format = FORMAT_MAPPING[lowerFormat] || (lowerFormat as PostFormat) || 'image';
                        }

                        // Map Status
                        let status: PostStatus = 'draft'; // Default to draft
                        if (normalizedRow.status) {
                            const lowerStatus = normalizedRow.status.toLowerCase();
                            status = STATUS_MAPPING[lowerStatus] || (lowerStatus as PostStatus) || 'draft';
                        }

                        const post: Partial<Post> = {
                            title: normalizedRow.title || 'Untitled Post',
                            copy: normalizedRow.copy || '',
                            format: format,
                            status: status,
                            brandId: normalizedRow.brandId || '',
                            publishedUrl: normalizedRow.publishedUrl || undefined,
                        };

                        // Handle Date (Support DD/MM/YYYY)
                        if (normalizedRow.date) {
                            try {
                                // Try parsing DD/MM/YYYY
                                const parsedDate = parse(normalizedRow.date, 'dd/MM/yyyy', new Date());
                                if (!isNaN(parsedDate.getTime())) {
                                    post.scheduledFor = parsedDate;
                                } else {
                                    // Fallback to standard date parser
                                    const standardDate = new Date(normalizedRow.date);
                                    if (!isNaN(standardDate.getTime())) {
                                        post.scheduledFor = standardDate;
                                    }
                                }
                            } catch (e) {
                                console.warn(`Failed to parse date: ${normalizedRow.date}`, e);
                            }
                        }

                        parsedPosts.push(post);
                    } catch (err) {
                        errors.push(`Row ${index + 2}: Failed to parse - ${err}`);
                    }
                });

                resolve({ data: parsedPosts, errors });
            },
            error: (error) => {
                resolve({ data: [], errors: [error.message] });
            }
        });
    });
};
