import { accessibleImage, codeBlock, videoEmbed, richText, seo, member } from './objects';
import { homePage, siteSettings, author, post, pressMention, competition, album, event, teamPage, sponsor, contactMessage } from './documents';

export const schemaTypes = [
  // objects
  accessibleImage, codeBlock, videoEmbed, richText, seo, member,
  // documents
  homePage, siteSettings, author, post, pressMention, competition, album, event, teamPage, sponsor, contactMessage,
];

/** Documents that exist exactly once (no "create new", no delete). */
export const SINGLETONS = ['siteSettings', 'teamPage', 'homePage'];
/** Only Administrators see these in the Studio. Editors manage content only. */
export const ADMIN_ONLY = ['siteSettings', 'contactMessage'];
