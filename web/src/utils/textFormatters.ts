import { brandConfig } from '../config/brandConfig';

/**
 * Appends standard formatted brand links (like website, schedule, newsletter)
 * to the end of a LinkedIn post for generic consistency.
 * Uses brandConfig for actual URLs.
 */
export const appendBrandLinks = (content: string): string => {
    // If no links configured or missing, return content as is
    if (!brandConfig.links || brandConfig.links.length === 0) return content;

    const linksSection = brandConfig.links
        .map(link => `👉 ${link.label}: ${link.url}`)
        .join('\n');

    // Typically we want a separator before standard links
    return `${content}\n\n---\n${linksSection}`;
};
