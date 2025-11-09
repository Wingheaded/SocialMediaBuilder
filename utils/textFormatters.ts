import { brandConfig } from "../config/brandConfig";

/**
 * Scans the text for brand names and appends a formatted list of their URLs if found.
 * @param text The original post text.
 * @returns The text with appended brand links, or the original text if no brands are found.
 */
export const appendBrandLinks = (text: string): string => {
    if (!text) return '';

    const mentionedBrands = new Set<string>();
    const brandKeys = Object.keys(brandConfig.partnerBrands);

    brandKeys.forEach(brand => {
        // Use a case-insensitive regex with word boundaries to find the brand name
        const regex = new RegExp(`\\b${brand}\\b`, 'gi');
        if (regex.test(text)) {
            mentionedBrands.add(brand);
        }
    });

    if (mentionedBrands.size === 0) {
        return text;
    }

    let appendedText = '\n\n---\n\nFontes Mencionadas:\n';
    mentionedBrands.forEach(brand => {
        appendedText += `• ${brand}: ${brandConfig.partnerBrands[brand]}\n`;
    });

    return text.trim() + appendedText;
};
