# COSMOS admin guide

How to update the website without touching code. It works on a phone too, so you can post from an event.

> Screenshots will be added once the team's Sanity project is live. Until then the steps describe exactly what you will see.

## Log in
1. Go to **https://\<our-domain\>/admin**.
2. Choose **Google** and use the account you were invited with. If you see "not a member", ask a site admin to invite you (sanity.io/manage → Members).
3. The left menu shows: **Mission Log · Competitions · Gallery albums · Events · Team · Sponsors · Press mentions · Authors**. Site admins also see **Inbox** and **Site settings**.

Published changes reach the live site in about a minute. Posts with a future date go live after the nightly rebuild on that date.

## What you can change, and where

| On the website | In /admin |
|---|---|
| Home: label, intro text, buttons, "Next mission" card on/off, "Who we are" line, highlight numbers, which sections show, announcement bar | **Home page** |
| Home headline (tagline), member count ("80+"), email, social links, hashtags, brochure, default share image | **Site settings & navigation** (site admins) |
| Header menu: labels, links, order | **Site settings & navigation → Navigation menu** (site admins) |
| Mission Log posts and the build-timeline dots | **Mission Log** |
| Competitions, the "Next mission" countdown, showcase links | **Competitions** |
| Gallery albums, photos and videos | **Gallery albums** |
| Events, past and upcoming | **Events** |
| Org chart and member cards | **Team** |
| Sponsor logos and tiers | **Sponsors** |
| "COSMOS in the press" list | **Press mentions** |

## Edit the home page
1. Open **Home page**.
2. The **Hero** tab holds the small label, the intro text, both buttons (label plus link) and the "Next mission" card switch. The big headline is the **Tagline** in Site settings.
3. The **Sections** tab holds the "Who we are" second line, the highlight numbers (value, suffix and label; the members count is always first), and switches to hide or show the SPROS teaser, latest posts, sponsor strip and join section.
4. The **Announcement** tab holds a one-line banner at the top of the home page, such as "Recruitment for 2027 is open". Tick **Show it**, write the text, and optionally add a link.
5. **Publish**.

## Change the menu (site admins)
1. Open **Site settings & navigation**, then **Navigation menu**.
2. Edit a label or link, drag items to reorder, or **Add item**. Links start with `/` for pages on our site, or `https://` for other sites.
3. **Publish**. Keep it to 12 items or fewer so it fits on phones.

## Publish a Mission Log post
1. **Mission Log → ✎ (new)**.
2. **Content** tab:
   - **Title**.
   - **Slug**: press *Generate*.
   - **Excerpt**: one or two sentences.
   - **Cover**: drag a photo in, then fill in **Alt text**. It's required, because it describes the photo for blind visitors.
3. **Body**:
   - Type normally, and use **Heading** and **Subheading** to structure the post. Headings build the post's table of contents.
   - Use **+** to insert an **image**, a **code block** or a **video** (YouTube link or MP4).
4. **Details** tab:
   - **Author**.
   - **Publish date**: set a future date to schedule the post.
   - **Tags**.
   - **ISDC'27 build week** (1–21): puts the post on the build timeline.
   - **Subsystem**.
   - Tick **Feature** to pin it at the top.
5. **SEO** tab (optional): meta title, description and social image (1200 × 630).
6. Press **Publish**. To take a post down, open it, then **⋯ → Unpublish**. **Delete** removes it completely.

*Preview:* drafts are private until you publish. Ask a site admin if you need a preview link.

## Add a competition
1. **Competitions → ✎**.
2. Fill in:
   - **Name** and **Short name** (e.g. "ISDC'27"), then generate the **slug**;
   - **Status** (Upcoming / In progress / Completed) and the **Status note** (e.g. "Field testing");
   - **Dates**, **Venue**, **Organiser**, **Official website** and **Drone / robot used**;
   - the **Mission patch**;
   - the **Summary** and the **Write-up**;
   - **Results & awards**: one line per result.
3. **Gallery album**: link the album with the photos from this competition.
4. **Showcase page** (optional): if the web team has built a full page for this mission, such as `/isdc-2027` or `/iroc-u-2026`, enter its path. The competition's card and dossier then link to it. If you leave it empty, the standard competition page is used.
5. **Publish**.

## Set the "Next mission"
The home page's "Next mission" card and the pinned card on Competitions both show the competition marked *Next mission*.
1. Open the current next mission (e.g. ISDC'27), **untick Next mission**, and publish.
2. Open the new competition, **tick Next mission**, set the **Countdown target** (date and time, IST), and publish.

Only one competition can be the next mission. The Studio will tell you if another one is still ticked. When a mission ends, set its status to **Completed**, add results, and untick it.

## Upload a gallery album
1. **Gallery albums → ✎**, then enter the **Title**, generate the **slug**, set the **Date**, and optionally link a **Competition**.
2. **Photos and videos**: select many photos and **drag them all in at once**.
   - Upload originals. The website resizes them and serves AVIF/WebP automatically.
   - Drag thumbnails to **reorder**.
   - Click a photo to add **Alt text** (required), a **Caption** and a **Credit** (e.g. "Photo: Krishna Kanta Sahu").
   - For a **video**, use **Add item → Video**: add a poster image plus an MP4 file (max 50 MB) or a YouTube link.
3. Pick a **Cover**, or leave it empty to use the first photo.
4. **Publish**. The album appears on /gallery and at /gallery/\<slug\>.

## Update team, events and sponsors
- **Team:** edit people in place, add photos and LinkedIn links, and drag to reorder.
- **Events:**
  - set "Date" for sorting and "Date as shown" for the label (e.g. "Early Jan 2027");
  - tick **Upcoming** for future events;
  - add a headline number (e.g. "300+ participants") when the event is over.
- **Sponsors:**
  - upload the **official logo** from the sponsor's brand kit, as an SVG or a transparent PNG;
  - set the **Tier** and the **Sort order**.

## Add an editor (site admins)
1. Go to **sanity.io/manage → COSMOS → Members → Invite**, and enter the person's email.
2. Choose the role:
   - **Free plan:** choose **Administrator**. They will see the content-only Studio unless their email is in the site-admin list (`PUBLIC_SANITY_STUDIO_ADMINS` in Vercel).
   - **Growth plan:** choose **Editor**.
3. When someone leaves the team, remove them there. Their access ends immediately.

## Contact inbox (site admins)
Messages from the website's contact form appear under **Inbox**, newest first. Reply by email. The inbox is read-only.
