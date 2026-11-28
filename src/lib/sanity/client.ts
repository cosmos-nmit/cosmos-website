/* Sanity read client. Returns null when no project is configured, so the site falls back to seed content. */
import { createClient, type SanityClient } from '@sanity/client';

const projectId = import.meta.env.PUBLIC_SANITY_PROJECT_ID as string | undefined;
const dataset = (import.meta.env.PUBLIC_SANITY_DATASET as string | undefined) || 'production';

export const sanityEnabled = Boolean(projectId);

export const client: SanityClient | null = projectId
  ? createClient({ projectId, dataset, apiVersion: '2026-11-01', useCdn: true, perspective: 'published' })
  : null;

export async function fetchSanity<T>(query: string, params: Record<string, unknown> = {}): Promise<T | null> {
  if (!client) return null;
  try {
    return await client.fetch<T>(query, params);
  } catch (err) {
    console.warn('[sanity] query failed, using seed content:', (err as Error).message);
    return null;
  }
}
