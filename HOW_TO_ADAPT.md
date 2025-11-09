
# How to Adapt This Application for a New Company

This guide provides step-by-step instructions on how to re-brand and re-purpose this application for any company. The application is designed to be highly configurable, with all brand-specific logic and assets centralized in two main files.

By changing these files, you can modify:
- The visual identity (logo, colors, fonts).
- The AI's personality, tone of voice, and expertise for different platforms and marketing goals.
- The knowledge base and content sources used for inspiration.

---

## 1. The Core Configuration File: `config/brandConfig.ts`

This is the main control center for the application. Open this file and customize the `brandConfig` object and `getSystemInstruction` function to match the new company's identity.

### Basic Information
- **`brandConfig` object**:
  - `companyName`: Change this to the new company's name. This appears in the main header.
  - `pageTitle`: The text that will appear in the browser tab.
  - `slogan`: The subtitle displayed below the company name.
  - `logoUrl`: Replace the URL with a direct link to the new company's logo. Ensure the URL is publicly accessible.
  - `theme`: This object controls the application's color scheme.
    - `primary`: The main brand color used for buttons, links, and highlights (e.g., `'#007bff'`).
    - `background`: The main page background color.
    - `cardBackground`: The background color for input areas, cards, and modals.
  - `fonts`: Define the Google Fonts to be used. The app will automatically load them.
    - `display`: The font for large headings (`companyName`). Provide its `name` and the `weights` you need.
    - `body`: The font for all other text. Provide its `name` and `weights`.
  - `partnerBrands`: This is a key-value object where the key is the brand name (e.g., `'SaaSify'`) and the value is their URL. The application uses this to automatically append a "Mentioned Sources" section with links if a brand name is found in the generated text. Update this with the new company's products, partners, or key technologies.

### AI Persona and Rules
- **`getSystemInstruction` function**: **This is the most critical part.** This function is the AI's "brain" and defines its entire behavior based on the chosen platform and strategic goal. You must rewrite the text inside this function completely for the new brand.
  - **`getBasePrompt`**: Modify this to define the AI's core role. For a SaaS company, it might be a "witty, data-driven content marketer." For a fitness brand, it could be an "encouraging and knowledgeable fitness coach."
  - **`Strategic Goal Instructions`**: Inside the main function's `switch (goal)` statement, customize the instructions for each marketing objective (`thoughtLeadership`, `brandAwareness`, `leadGeneration`, `communityEngagement`). Define what each goal means for the new brand's voice and content style.
  - **`getPlatformRules`**: Inside this function's `switch (platform)` statement, define the specific formatting, length, and content rules for each social media platform (LinkedIn, Instagram, etc.) to match the new brand's strategy.

---

## 2. The Content Source File: `data/inspirationSources.ts`

This file provides the knowledge base for the "Inspiração Rápida" (Quick Inspiration) and "Plano Semanal" (Weekly Plan) features. The AI uses these links as the exclusive source material for generating posts in those modes.

### What to Change
You must **replace the entire `inspirationSources` array** with a new list of sources relevant to the new company's industry.

### Structure of an `InspirationSource` Object
Each object in the array has the following structure:
```typescript
{
  title: "Title of the article or resource",
  url: "The direct URL to the resource",
  publication: "The name of the website or publisher (e.g., 'TechCrunch', 'HubSpot Blog')",
  category: "A category string (e.g., 'SEO', 'NUTRITION', 'FINANCE')"
}
```

- **`title`**, **`url`**, **`publication`**: These are self-explanatory.
- **`category`**: This helps organize your sources. While it's a flexible string, it's good practice to use categories that align with the new company's core topics.

**Example for a SaaS Company:**
```typescript
export const inspirationSources: InspirationSource[] = [
  {
    title: "The Ultimate Guide to Product-Led Growth",
    url: "https://www.productled.org/guides/product-led-growth",
    publication: "ProductLed",
    category: "PRODUCT_MARKETING",
  },
  {
    title: "How to Reduce Customer Churn",
    url: "https://www.hubspot.com/service/customer-churn",
    publication: "HubSpot Blog",
    category: "CUSTOMER_SUCCESS",
  },
  // ... add 20-30 more high-quality sources
];
```

---

## 3. (Optional) Update Application Metadata

For a complete white-label solution, especially before deployment, you should update the application's metadata.

- **File to change**: `metadata.json`
- **What to change**:
  - `name`: A user-friendly name for the new application.
  - `description`: A brief summary of what the new application does.

---

## Final Checklist

To adapt the app for a new company, follow these steps:

1.  [ ] **Open `config/brandConfig.ts`:**
    - [ ] Update all fields within the `brandConfig` object.
    - [ ] **Completely rewrite the prompts** within the `getSystemInstruction` function to define the new AI persona and rules for each platform and goal.
2.  [ ] **Open `data/inspirationSources.ts`:**
    - [ ] Delete the existing content.
    - [ ] Add a new array of `InspirationSource` objects relevant to the new company's niche.
3.  [ ] **Open `metadata.json`:**
    - [ ] Update the `name` and `description` of the application.

Once these changes are saved, the application will instantly reflect the new brand's identity and purpose.
