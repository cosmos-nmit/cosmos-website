import { defineField, defineType, defineArrayMember } from 'sanity';

/** Image with the fields every public image needs. */
export const imageFields = [
  defineField({ name: 'alt', title: 'Alt text', type: 'string', description: 'Describe the image for screen readers. Required.', validation: (r) => r.required().max(160) }),
  defineField({ name: 'caption', type: 'string' }),
  defineField({ name: 'credit', type: 'string', description: 'e.g. "Photo: Krishna Kanta Sahu"' }),
];

export const accessibleImage = defineType({
  name: 'accessibleImage',
  title: 'Image',
  type: 'image',
  options: { hotspot: true },
  fields: imageFields,
});

export const codeBlock = defineType({
  name: 'code',
  title: 'Code block',
  type: 'object',
  fields: [
    defineField({ name: 'language', type: 'string', options: { list: ['text', 'python', 'cpp', 'c', 'javascript', 'typescript', 'bash', 'lua', 'json', 'yaml'] }, initialValue: 'text' }),
    defineField({ name: 'code', type: 'text', rows: 10, validation: (r) => r.required() }),
  ],
  preview: { select: { title: 'language', subtitle: 'code' }, prepare: ({ title, subtitle }) => ({ title: `Code (${title ?? 'text'})`, subtitle }) },
});

export const videoEmbed = defineType({
  name: 'video',
  title: 'Video',
  type: 'object',
  fields: [
    defineField({ name: 'url', title: 'YouTube or MP4 URL', type: 'url', validation: (r) => r.required() }),
    defineField({ name: 'title', type: 'string', description: 'Used as the accessible name of the player' }),
  ],
  preview: { select: { title: 'title', subtitle: 'url' }, prepare: ({ title, subtitle }) => ({ title: title || 'Video', subtitle }) },
});

/** Rich text used by posts and competitions. */
export const richText = defineType({
  name: 'richText',
  title: 'Rich text',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [
        { title: 'Normal', value: 'normal' },
        { title: 'Heading', value: 'h2' },
        { title: 'Subheading', value: 'h3' },
        { title: 'Quote', value: 'blockquote' },
      ],
      marks: {
        decorators: [{ title: 'Bold', value: 'strong' }, { title: 'Italic', value: 'em' }, { title: 'Code', value: 'code' }],
        annotations: [{ name: 'link', type: 'object', title: 'Link', fields: [{ name: 'href', type: 'url', title: 'URL', validation: (r: any) => r.uri({ allowRelative: true, scheme: ['http', 'https', 'mailto'] }) }] }],
      },
    }),
    defineArrayMember({ type: 'image', options: { hotspot: true }, fields: imageFields }),
    defineArrayMember({ type: 'code' }),
    defineArrayMember({ type: 'video' }),
  ],
});

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({ name: 'title', title: 'Meta title', type: 'string', validation: (r) => r.max(60).warning('Keep under 60 characters') }),
    defineField({ name: 'description', title: 'Meta description', type: 'text', rows: 3, validation: (r) => r.max(160).warning('Keep under 160 characters') }),
    defineField({ name: 'image', title: 'Social image (1200 × 630)', type: 'image', fields: imageFields }),
  ],
});

export const member = defineType({
  name: 'member',
  title: 'Person',
  type: 'object',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'role', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'photo', type: 'image', options: { hotspot: true }, fields: imageFields }),
    defineField({ name: 'linkedin', title: 'LinkedIn URL', type: 'url' }),
  ],
  preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } },
});
