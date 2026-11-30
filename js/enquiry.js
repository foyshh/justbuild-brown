/* Contact page: each enquiry is saved to the studio's database, where
   Steve reads it under "View enquiries" in his dashboard. The public
   can only add an enquiry, never read one (supabase/setup.sql). */
(function () {
  const newId = () => (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  const cookie = (n) => { const m = document.cookie.match('(?:^|; )' + n + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; };
  // Meta's click id arrives as ?fbclid=; the Pixel normally saves it as the _fbc cookie.
  const fbcFromUrl = () => { const c = new URLSearchParams(location.search).get('fbclid'); return c ? 'fb.1.' + Date.now() + '.' + c : ''; };
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('enquiryForm');
    if (!form) return;
    const cfg = window.JB_SUPABASE || {};
    const ready = window.supabase && cfg.url && cfg.url.indexOf('http') === 0 && cfg.anonKey && cfg.anonKey.indexOf('PASTE') !== 0;
    const sb = ready ? window.supabase.createClient(cfg.url, cfg.anonKey, { auth: { persistSession: false } }) : null;
    const status = document.getElementById('enquiryStatus');
    const btn = form.querySelector('button[type="submit"]');
    const label = btn.textContent;
    const say = (msg, ok) => { status.textContent = msg; status.hidden = false; status.classList.toggle('is-ok', !!ok); };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!sb) { say('Sorry, the form isn’t working right now. Please email steve@justbuild.com.sg or call +65 6909 8134.'); return; }
      btn.disabled = true; btn.textContent = 'Sending…'; status.hidden = true;
      const id = newId();
      const phone = form.fphone ? form.fphone.value.trim() : '';
      const base = {
        id,
        name: form.fname.value.trim(),
        email: form.femail.value.trim(),
        project_type: form.ftype.value,
        message: form.fmsg.value.trim()
      };
      // Extra details for Meta's server-side lead feedback (supabase/meta-leads.sql).
      // If those columns aren't there yet, the enquiry is saved without them.
      const extra = { phone, fbc: cookie('_fbc') || fbcFromUrl(), fbp: cookie('_fbp'), user_agent: navigator.userAgent.slice(0, 500), source_url: location.href.slice(0, 1000) };
      let { error } = await sb.from('enquiries').insert(Object.assign({}, base, extra));
      if (error && (error.code === 'PGRST204' || error.code === '42703')) {
        if (phone) base.message = (base.message ? base.message + '\n\n' : '') + 'Phone: ' + phone;
        ({ error } = await sb.from('enquiries').insert(base));
      }
      btn.disabled = false; btn.textContent = label;
      if (error) {
        console.error(error);
        say('Sorry, your message didn’t send. Please try again, or email steve@justbuild.com.sg.');
        return;
      }
      if (window.jbTrack) window.jbTrack('generate_lead', { method: 'contact_form', project_type: form.ftype.value });
      if (window.jbMetaLead) window.jbMetaLead({ name: base.name, email: base.email, phone }, { content_category: form.ftype.value }, id);
      form.reset();
      say('Thank you. Your message has reached Steve, and he’ll be in touch shortly.', true);
    });
  });
})();
