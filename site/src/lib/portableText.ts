/* Renders Portable Text (Sanity rich text) to HTML: headings get ids for the table of contents,
   plus images, code blocks and video embeds. */
import { toHTML, escapeHTML } from '@portabletext/to-html';
import type { PortableText, Img } from './types';
import { imgUrl, imgSrcset } from './content';

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 64);

const blockText = (b: any) => (b?.children ?? []).map((c: any) => c.text ?? '').join('');

export interface TocItem { id: string; text: string; level: 2 | 3 }

export function toc(body: PortableText = []): TocItem[] {
  return body
    .filter((b) => b?._type === 'block' && (b.style === 'h2' || b.style === 'h3'))
    .map((b) => ({ id: slugify(blockText(b)), text: blockText(b), level: b.style === 'h2' ? 2 : 3 }));
}

function youTubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  return m ? m[1] : null;
}

export function renderPortableText(body: PortableText = []): string {
  return toHTML(body, {
    components: {
      block: {
        h2: ({ children, value }) => `<h2 id="${slugify(blockText(value))}">${children}</h2>`,
        h3: ({ children, value }) => `<h3 id="${slugify(blockText(value))}">${children}</h3>`,
        blockquote: ({ children }) => `<blockquote>${children}</blockquote>`,
      },
      marks: {
        link: ({ children, value }) => {
          const href = String(value?.href ?? '#');
          const ext = /^https?:\/\//.test(href);
          return `<a href="${escapeHTML(href)}"${ext ? ' rel="noopener" target="_blank"' : ''}>${children}</a>`;
        },
      },
      types: {
        image: ({ value }) => {
          const img = value as Img;
          if (!img?.src) return '';
          const srcset = imgSrcset(img);
          return `<figure><img src="${escapeHTML(imgUrl(img, 1200))}"${srcset ? ` srcset="${srcset}" sizes="(min-width: 900px) 720px, 100vw"` : ''} alt="${escapeHTML(img.alt ?? '')}" width="${img.w}" height="${img.h}" loading="lazy" decoding="async">${
            img.caption || img.credit ? `<figcaption>${escapeHTML([img.caption, img.credit].filter(Boolean).join(' · '))}</figcaption>` : ''
          }</figure>`;
        },
        code: ({ value }) =>
          `<pre${value?.language ? ` data-lang="${escapeHTML(value.language)}"` : ''}><code>${escapeHTML(value?.code ?? '')}</code></pre>`,
        video: ({ value }) => {
          const url = String(value?.url ?? '');
          const id = youTubeId(url);
          if (id)
            return `<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="${escapeHTML(value?.title ?? 'Video')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
          return url ? `<video src="${escapeHTML(url)}" controls preload="metadata" playsinline></video>` : '';
        },
      },
    },
  });
}

/** Approximate reading time for seed content (Sanity computes it in GROQ). */
export const readingMinutes = (body: PortableText = []) =>
  Math.max(1, Math.round(body.filter((b) => b?._type === 'block').map(blockText).join(' ').split(/\s+/).length / 220));
