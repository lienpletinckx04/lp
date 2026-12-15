/* Formulieren: eerst opslaan in de Hub-database, daarna (als het lukt) ook een mail via FormSubmit. */
(function () {
  var DB = 'https://vgrlwcocnveysurkahuz.supabase.co/rest/v1/formulier_inzendingen';
  var KEY = 'sb_publishable_KhneoLkf0_X66zrIvwkDcA_FVKE-XZS';
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  document.querySelectorAll('form[data-formulier]').forEach(function (f) {
    var knop = f.querySelector('button[type=submit]');
    var knoptekst = knop.textContent;
    var fout = document.createElement('p');
    fout.style.cssText = 'margin:0; color:#b3261e; font-size:14.5px; display:none;';
    knop.parentNode.insertBefore(fout, knop.nextSibling);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var honey = f.querySelector('[name=_honey]');
      if (honey && honey.value) return;
      var fd = new FormData(f), ant = {}, naam = '', email = '';
      fd.forEach(function (v, k) {
        if (k.charAt(0) === '_' || !v) return;
        if (k === 'Naam' || k === 'Name') naam = v;
        if (k === 'Email') email = v;
        if (ant[k] === undefined) ant[k] = v;
        else ant[k] = [].concat(ant[k], v);
      });
      knop.disabled = true; knop.textContent = en ? 'Sending...' : 'Bezig...'; fout.style.display = 'none';
      var verder = function () { location.href = f.getAttribute('data-bedankt'); };
      fetch(DB, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': KEY, 'Prefer': 'return=minimal' },
        body: JSON.stringify({ formulier: f.getAttribute('data-onderwerp') || f.getAttribute('data-formulier'), pagina: location.pathname, naam: naam || null, email: email || null, antwoorden: ant })
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        var mail = { _subject: f.getAttribute('data-onderwerp') || 'Nieuw formulier via asklien.ai', _template: 'table' };
        Object.keys(ant).forEach(function (k) { mail[k] = [].concat(ant[k]).join(', '); });
        var melding = fetch('https://formsubmit.co/ajax/hello@asklien.ai', {
          method: 'POST', keepalive: true,
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(mail)
        }).catch(function () {});
        var wacht = new Promise(function (ok) { setTimeout(ok, 3000); });
        Promise.race([melding, wacht]).then(verder, verder);
      }).catch(function () {
        knop.disabled = false; knop.textContent = knoptekst;
        fout.textContent = en
          ? 'Sending did not work. Please try again in a moment, or email me at hello@asklien.ai.'
          : 'Versturen is niet gelukt. Probeer het zo meteen nog eens, of stuur me een mail via hello@asklien.ai.';
        fout.style.display = 'block';
      });
    });
  });
})();
