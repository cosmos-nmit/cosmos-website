/* /rss.xml: every Mission Log post, newest first, with the excerpt as the description. */
import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { getPosts } from '@/lib/content';

export async function GET(context: APIContext) {
  const posts = await getPosts();
  const site = context.site ?? new URL('https://cosmos-nmit.vercel.app');
  return rss({
    title: 'Team COSMOS · Mission Log',
    description: 'Build notes, event recaps and research from Team COSMOS, the NMIT Space Robotics Society, Bengaluru.',
    site,
    items: posts.map((p) => ({
      title: p.title,
      link: `/blog/${p.slug}`,
      pubDate: new Date(p.publishedAt),
      description: p.excerpt,
      categories: [...p.tags],
    })),
    customData: '<language>en-in</language>',
    trailingSlash: false,
  });
}
