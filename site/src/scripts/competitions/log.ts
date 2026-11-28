/* Mission log timeline: the vertical hairline draws with scroll progress and each node lights
   as the line reaches it. Reduced motion: the line is drawn and every node lit from the start. */
import { ORB, gsap, ScrollTrigger } from '@/scripts/runtime';

const log = document.querySelector<HTMLElement>('[data-cx-log]');
const fill = log?.querySelector<HTMLElement>('[data-cx-fill]');
const entries = Array.from(log?.querySelectorAll<HTMLElement>('.cx-entry') ?? []);

if (log && fill) {
  if (ORB.rm) {
    entries.forEach((e) => e.classList.add('is-lit'));
  } else {
    log.classList.add('is-anim');
    gsap.fromTo(fill, { scaleY: 0 }, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: log, start: 'top 70%', end: 'bottom 70%', scrub: 0.4 },
    });
    entries.forEach((e) => {
      ScrollTrigger.create({
        trigger: e,
        start: 'top 70%',
        onEnter: () => e.classList.add('is-lit'),
        onLeaveBack: () => e.classList.remove('is-lit'),
      });
    });
  }
}
