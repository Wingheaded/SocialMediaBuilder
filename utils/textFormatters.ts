const brandLinks: { [key: string]: string } = {
    'Vibia': 'https://vibia.com/en/int',
    'Kettal': 'https://www.kettal.com/living/en/',
    'Ecocero': 'https://ecocero.com/en/',
    'Greenarea': 'https://greenarea.es/en/home-en/',
};

/**
 * Scans the text for brand names and appends a formatted list of their URLs if found.
 * @param text The original post text.
 * @returns The text with appended brand links, or the original text if no brands are found.
 */
export const appendBrandLinks = (text: string): string => {
    if (!text) return '';

    const mentionedBrands = new Set<string>();
    const brandKeys = Object.keys(brandLinks);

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
        appendedText += `• ${brand}: ${brandLinks[brand]}\n`;
    });

    return text.trim() + appendedText;
};
