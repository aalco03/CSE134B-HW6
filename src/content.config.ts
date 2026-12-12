import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Content collection that backs the Research & Projects pages.
// Each Markdown file in src/content/research/ is one entry: it shows up on the
// /research.html index and generates its own detail page at /research/<slug>.html.
const research = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/research' }),
  schema: z.object({
    title: z.string(),
    // Which group the entry appears under on the index page.
    category: z.enum(['current', 'project', 'past']),
    // One-line teaser shown on the index listing.
    summary: z.string(),
    role: z.string().optional(),
    dates: z.string(),
    // Path to a logo in /public/images (served from the site root).
    logo: z.string().optional(),
    logoAlt: z.string().optional(),
    // Optional progress bar, e.g. { label: 'Project status: Ideating', value: 7 }.
    status: z.object({ label: z.string(), value: z.number() }).optional(),
    links: z.array(z.object({ href: z.string().url(), label: z.string() })).optional(),
    // Sort order within a category (lower first).
    order: z.number().default(0),
  }),
});

export const collections = { research };
