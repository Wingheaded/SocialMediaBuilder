import Papa from 'papaparse';
import fs from 'fs';
import path from 'path';

// Define the file path
const csvFilePath = 'd:\\Paulo\\SocialMediaTracker\\TracosInterioresSocialMedia - LinkedIn.csv';

// Helpers from our updated csvParser.ts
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
    'estado': 'status'
};

const normalizeKey = (key: string): string => {
    return key
        .toLowerCase()
        .trim()
        .replace(/^\ufeff/, '') // Strip BOM
        .replace(/^"|"$/g, ''); // Strip surrounding quotes
};

console.log(`Reading file: ${csvFilePath}`);

try {
    const fileContent = fs.readFileSync(csvFilePath, 'utf8');

    // Log first few chars to check for BOM
    console.log('First 10 bytes (hex):', Buffer.from(fileContent.substring(0, 10)).toString('hex'));
    console.log('First 20 chars:', JSON.stringify(fileContent.substring(0, 20)));

    Papa.parse(fileContent, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
            if (results.data.length === 0) {
                console.log('No data found.');
                return;
            }

            // Inspect the first row raw headers
            const firstRow = results.data[0] as Record<string, string>;
            console.log('\n--- RAW ROW KEYS ---');
            Object.keys(firstRow).forEach(key => {
                console.log(`Key: "${key}" (Hex: ${Buffer.from(key).toString('hex')})`);
            });

            console.log('\n--- NORMALIZED KEYS ---');
            Object.keys(firstRow).forEach(key => {
                const cleanKey = normalizeKey(key);
                const mappedKey = NORMALIZE_HEADERS[cleanKey] || cleanKey;
                console.log(`Original: "${key}" -> Clean: "${cleanKey}" -> Mapped: "${mappedKey}"`);
            });

            // Check validation logic
            const normalizedRow: Record<string, string> = {};
            Object.keys(firstRow).forEach(key => {
                const cleanKey = normalizeKey(key);
                const mappedKey = NORMALIZE_HEADERS[cleanKey] || cleanKey;
                normalizedRow[mappedKey] = firstRow[key];
            });

            if (!normalizedRow.title && !normalizedRow.copy) {
                console.error('\n❌ VALIDATION FAILED: Missing title or copy');
            } else {
                console.log('\n✅ VALIDATION PASSED');
                console.log('Title:', normalizedRow.title);
                console.log('Copy:', normalizedRow.copy?.substring(0, 20) + '...');
            }
        },
        error: (error: any) => {
            console.error('PapaParse Error:', error);
        }
    });

} catch (err) {
    console.error('File read error:', err);
}
