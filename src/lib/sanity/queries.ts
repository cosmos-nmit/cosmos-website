/* GROQ queries. Each projection returns the shapes in src/lib/types.ts. */

// Normalised image projection: matches the Img type.
export const IMG = `{
  "src": asset->url,
  "alt": coalesce(alt, ""),
  "w": asset->metadata.dimensions.width,
  "h": asset->metadata.dimensions.height,
  "lqip": asset->metadata.lqip,
  caption, credit,
  "sanity": true
}`;

export const SETTINGS = `*[_type == "siteSettings"][0]{
  title, tagline, description, email, instagram, linkedin, research, hashtags,
  "brochureUrl": brochure.asset->url,
  "ogImage": ogImage${IMG}
}`;

const COMPETITION_FIELDS = `
  "slug": slug.current, name, shortName, organiser, url, "patch": patch${IMG},
  startDate, endDate, countdownTo, venue, status, statusNote, vehicle, summary, results,
  "albumSlug": album->slug.current, isNextMission`;

export const COMPETITIONS = `*[_type == "competition"] | order(startDate desc){ ${COMPETITION_FIELDS} }`;
export const COMPETITION = `*[_type == "competition" && slug.current == $slug][0]{ ${COMPETITION_FIELDS}, body[]{..., _type == "image" => ${IMG}} }`;

const POST_FIELDS = `
  "slug": slug.current, title, excerpt, "cover": cover${IMG},
  "author": author->{ name, role, "avatar": avatar${IMG} },
  publishedAt, tags, featured, buildWeek, subsystem,
  "readingMinutes": coalesce(round(length(pt::text(body)) / 5 / 220), 1),
  "seo": seo{ title, description, "image": image${IMG} }`;

export const POSTS = `*[_type == "post" && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc){ ${POST_FIELDS} }`;
export const POST = `*[_type == "post" && slug.current == $slug && publishedAt <= now()][0]{ ${POST_FIELDS}, body[]{..., _type == "image" => ${IMG}} }`;

export const PRESS = `*[_type == "pressMention"] | order(date desc){ title, outlet, url, date }`;

export const ALBUMS = `*[_type == "album"] | order(date desc){ "slug": slug.current, title, date, description, "cover": cover${IMG}, "competitionSlug": competition->slug.current }`;

export const GALLERY_ITEMS = `*[_type == "album"] | order(date desc){
  "album": slug.current,
  "items": items[]{
    "id": _key, "type": coalesce(type, "photo"), "videoUrl": video.asset->url,
    ...(image${IMG})
  }
}`;

export const TEAM = `*[_type == "teamPage"][0]{
  "advisor": advisor{ name, role, "photo": photo${IMG}, linkedin },
  "captain": captain{ name, role, "photo": photo${IMG}, linkedin },
  "vice": vice{ name, role, "photo": photo${IMG}, linkedin },
  "groups": groups[]{ name, "members": members[]{ name, role, "photo": photo${IMG}, linkedin } }
}`;

export const EVENTS = `*[_type == "event"] | order(isoDate desc){ "slug": slug.current, name, date, isoDate, metric, metricLabel, summary, "albumSlug": album->slug.current, upcoming }`;

export const SPONSORS = `*[_type == "sponsor"] | order(order asc){ name, tier, url, "logo": logo${IMG} }`;
