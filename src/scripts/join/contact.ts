/* Progressive enhancement for the contact form: inline validation, an aria-live status, JSON POST to
   /api/contact, and a mailto fallback when the endpoint answers 503 (no write token configured). */

type Field = 'name' | 'email' | 'interest' | 'message';
const INTERESTS = ['Join', 'Sponsor', 'Media', 'Other'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validate(v: Record<Field, string>): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (v.name.trim().length < 2) e.name = 'Please enter your name (at least 2 characters).';
  else if (v.name.length > 100) e.name = 'Please keep your name under 100 characters.';
  if (!EMAIL_RE.test(v.email.trim()) || v.email.length > 200) e.email = 'Please enter a valid email address, like name@example.com.';
  if (!INTERESTS.includes(v.interest)) e.interest = 'Please choose what you are interested in.';
  if (v.message.trim().length < 10) e.message = 'Please write a message of at least 10 characters.';
  else if (v.message.length > 4000) e.message = 'Please keep your message under 4,000 characters.';
  return e;
}

const form = document.querySelector<HTMLFormElement>('[data-contact]');
if (form) enhance(form);

function enhance(form: HTMLFormElement) {
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const fallback = form.querySelector<HTMLElement>('[data-fallback]')!;
  const mailto = form.querySelector<HTMLAnchorElement>('[data-mailto]')!;
  const email = form.dataset.email ?? '';
  const inputs: Record<Field, HTMLElement> = {
    name: form.elements.namedItem('name') as HTMLInputElement,
    email: form.elements.namedItem('email') as HTMLInputElement,
    interest: form.querySelector('fieldset')!,
    message: form.elements.namedItem('message') as HTMLTextAreaElement,
  };
  let touched = false;

  const values = (): Record<Field, string> => {
    const fd = new FormData(form);
    return { name: String(fd.get('name') ?? ''), email: String(fd.get('email') ?? ''), interest: String(fd.get('interest') ?? ''), message: String(fd.get('message') ?? '') };
  };
  function show(errs: Partial<Record<Field, string>>) {
    (Object.keys(inputs) as Field[]).forEach((k) => {
      const el = form.querySelector<HTMLElement>(`[data-err="${k}"]`)!;
      el.textContent = errs[k] ?? '';
      if (k === 'interest') return;
      if (errs[k]) inputs[k].setAttribute('aria-invalid', 'true'); else inputs[k].removeAttribute('aria-invalid');
    });
  }
  function say(msg: string, tone: 'info' | 'ok' | 'error' = 'info') { status.textContent = msg; status.dataset.tone = tone; }

  // re-validate as people fix things, once they have tried to submit
  form.addEventListener('input', () => { if (touched) show(validate(values())); });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    touched = true;
    const v = values();
    const errs = validate(v);
    show(errs);
    const first = (Object.keys(errs) as Field[])[0];
    if (first) {
      say(`Please fix ${Object.keys(errs).length === 1 ? 'the highlighted field' : 'the highlighted fields'}.`, 'error');
      const target = first === 'interest' ? inputs.interest.querySelector('input') : inputs[first];
      (target as HTMLElement | null)?.focus();
      return;
    }
    submit.disabled = true;
    say('Sending…');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ ...v, company: String(new FormData(form).get('company') ?? '') }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; errors?: Partial<Record<Field, string>>; error?: string };
      if (res.ok && body.ok) {
        form.reset();
        touched = false;
        show({});
        fallback.hidden = true;
        say("Thanks! Your message is with the team, and we'll reply by email.", 'ok');
      } else if (res.status === 400 && body.errors) {
        show(body.errors);
        say('Please fix the highlighted fields.', 'error');
      } else if (res.status === 429) {
        say('You have sent several messages in a short time. Please try again later, or email us.', 'error');
        offerMail(v);
      } else {
        // 503 (form not configured) or any other failure: fall back to email
        say('The online form is unavailable right now. Please send your message by email instead.', 'error');
        offerMail(v);
      }
    } catch {
      say('We could not reach the server. Please check your connection, or email us instead.', 'error');
      offerMail(v);
    } finally {
      submit.disabled = false;
    }
  });

  function offerMail(v: Record<Field, string>) {
    const subject = `[${v.interest}] Message from ${v.name}`.slice(0, 120);
    mailto.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(v.message)}`;
    mailto.textContent = `Email ${email} (your message is filled in)`;
    fallback.hidden = false;
  }
}
