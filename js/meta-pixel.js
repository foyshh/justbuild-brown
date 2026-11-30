/* Meta Pixel for justbuild.com.sg (Facebook and Instagram ads).
   Counts page views, a "Contact" when a visitor taps WhatsApp or phone,
   and a "Lead" when the enquiry form is sent (called from enquiry.js).
   On a Lead, the form's email, name and phone are passed to Meta as
   advanced matching: the Pixel hashes them (SHA-256) in the browser
   before anything leaves the page. Explained in privacy-policy.html. */
(function () {
  var ID = '2307084156528892';
  if (!/^\d+$/.test(ID)) return;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;

  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', ID);
  fbq('track', 'PageView');

  // Singapore numbers: keep digits only, add 65 to an 8-digit local number.
  function phone(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (d.length === 8) d = '65' + d;
    return d.length >= 8 ? d : '';
  }

  // Called by enquiry.js after the enquiry is saved. eventId is the
  // enquiry's own id, so a later server-side copy of the same Lead is
  // counted once. external_id lets Meta tie this lead to its later outcome.
  window.jbMetaLead = function (user, params, eventId) {
    var parts = String(user.name || '').trim().toLowerCase().split(/\s+/);
    var am = { em: String(user.email || '').trim().toLowerCase(), external_id: eventId };
    if (parts[0]) am.fn = parts[0];
    if (parts.length > 1) am.ln = parts[parts.length - 1];
    var ph = phone(user.phone);
    if (ph) am.ph = ph;
    fbq('init', ID, am);
    fbq('track', 'Lead', params || {}, { eventID: eventId });
  };

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/wa\.me|whatsapp/i.test(h)) fbq('track', 'Contact', { content_name: 'whatsapp' });
    else if (h.indexOf('tel:') === 0) fbq('track', 'Contact', { content_name: 'phone' });
  }, true);
})();
