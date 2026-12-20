/* AskLien.ai — bouwdag: plaatsenteller ("nog X van de 15 plaatsen vrij") en een
   melding linksonder wanneer iemand zich recent inschreef.
   Bron: RPC bouwdag_status() in Supabase, gevuld door echte Stripe-betalingen.
   Enkel het aantal, de voornaam en het tijdstip: geen achternaam of woonplaats.
   Geeft de bron niets, dan blijft alles zoals het in de HTML staat (max 15). */
(function () {
  var BRON = 'https://vgrlwcocnveysurkahuz.supabase.co/rest/v1/rpc/bouwdag_status';
  var SLEUTEL = 'sb_publishable_KhneoLkf0_X66zrIvwkDcA_FVKE-XZS';
  var EERSTE_NA_MS = 3000, TONEN_MS = 6500, PAUZE_MS = 7000, MAX_MELDINGEN = 5;
  if (!window.fetch) return;

  var gesloten = false;
  try { gesloten = sessionStorage.getItem('asklien-bd-melding-weg') === '1'; } catch (e) {}

  function schoon(t) { return String(t || '').replace(/[<>&"]/g, '').trim(); }

  function geleden(iso) {
    var min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 60) return min <= 1 ? 'net' : min + ' minuten geleden';
    var uur = Math.round(min / 60);
    if (uur < 24) return uur === 1 ? '1 uur geleden' : uur + ' uur geleden';
    var dag = Math.round(uur / 24);
    if (dag === 1) return 'gisteren';
    if (dag < 7) return dag + ' dagen geleden';
    return Math.round(dag / 7) === 1 ? 'vorige week' : Math.round(dag / 7) + ' weken geleden';
  }

  function zet(sel, tekst) {
    var els = document.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) { els[i].textContent = tekst; els[i].hidden = false; }
  }

  function teller(vrij, max) {
    var lang = vrij <= 0 ? 'Volzet' : vrij === 1 ? 'Nog 1 plaats vrij van de ' + max : 'Nog ' + vrij + ' van de ' + max + ' plaatsen vrij';
    var kort = vrij <= 0 ? 'volzet' : vrij === 1 ? 'nog 1 plaats' : 'nog ' + vrij + ' plaatsen';
    zet('[data-bd-plaatsen]', lang);
    zet('[data-bd-kort]', kort);
    zet('[data-bd-hoofd]', kort.toUpperCase());
    return kort;
  }

  function maak() {
    var el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9000;max-width:310px;' +
      'background:#fff;color:#1c1a1f;border:1px solid #e6ddcb;border-radius:14px;' +
      'padding:12px 36px 12px 14px;box-shadow:0 8px 28px rgba(0,0,0,.14);' +
      "font-family:'Schibsted Grotesk',system-ui,sans-serif;font-size:14px;line-height:1.45;" +
      'display:flex;gap:11px;align-items:center;opacity:0;transform:translateY(10px);' +
      'transition:opacity .35s ease,transform .35s ease;pointer-events:none;';
    el.innerHTML =
      '<span style="flex:none;width:34px;height:34px;border-radius:50%;background:#ff4d24;color:#fff;' +
      'display:flex;align-items:center;justify-content:center;font-size:17px;">🛠️</span>' +
      '<span data-tekst></span>' +
      '<button aria-label="Sluiten" style="position:absolute;top:6px;right:6px;width:28px;height:28px;' +
      'border:none;background:none;color:#6b6459;font-size:18px;line-height:1;cursor:pointer;">×</button>';
    el.querySelector('button').addEventListener('click', function () {
      try { sessionStorage.setItem('asklien-bd-melding-weg', '1'); } catch (e) {}
      gesloten = true; el.remove();
    });
    document.body.appendChild(el);
    return el;
  }

  function hindert() {
    if (document.querySelector('[aria-label="Cookievoorkeuren"]')) return true;
    var m = document.getElementById('gal-modal');
    return !!(m && !m.hidden);
  }

  function meldingen(recent, kort) {
    var el = null, i = 0, n = Math.min(recent.length, MAX_MELDINGEN);
    function volgende() {
      if (gesloten || i >= n) return;
      if (hindert()) { setTimeout(volgende, 3000); return; }
      if (!el) el = maak();
      var r = recent[i++];
      var naam = schoon(r.voornaam).split(/\s+/)[0];
      var wie = '<strong>' + (naam || 'Iemand') + '</strong>';
      el.querySelector('[data-tekst]').innerHTML = wie + ' schreef zich in voor de bouwdag' +
        '<br><span style="color:#6b6459;font-size:13px;">' + geleden(r.at) +
        (kort ? ' · <strong style="color:#ff4d24;">' + kort + '</strong>' : '') + '</span>';
      el.style.opacity = '1'; el.style.transform = 'none'; el.style.pointerEvents = 'auto';
      setTimeout(function () {
        if (!el) return;
        el.style.opacity = '0'; el.style.transform = 'translateY(10px)'; el.style.pointerEvents = 'none';
        setTimeout(volgende, PAUZE_MS);
      }, TONEN_MS);
    }
    setTimeout(volgende, EERSTE_NA_MS);
  }

  fetch(BRON, { method: 'POST', headers: { apikey: SLEUTEL, 'Content-Type': 'application/json' }, body: '{}' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (d) {
      if (!d || typeof d.aantal !== 'number' || typeof d.max !== 'number') return;
      var kort = teller(Math.max(0, d.max - d.aantal), d.max);
      if (!gesloten && d.recent && d.recent.length) meldingen(d.recent, kort);
    }).catch(function () {});
})();
