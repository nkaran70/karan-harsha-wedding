/* RSVP: opens the pop-ups, then sends each reply to the couple's Google Form in the background.
   The form's Responses tab downloads as Excel. A reply that cannot be sent (no signal) is kept on this
   device and sent the next time the invitation is opened. See rsvp-setup.md. */
(() => {
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLScQal25o-G4m09Jz8Lu3wXzmp3Zx15VQc3foUTjwxI7CxmYHA/formResponse';
  const FIELD = {name: 'entry.524772068', attend: 'entry.877086558', party: 'entry.1498135098', comments: 'entry.2606285'};
  // these must match the form's choices character for character (the form's "Yes" has two spaces after the comma)
  const ATTEND = {yes: "Yes,  I'll be there", no: "Sorry, can't make it"};
  const QUEUE = 'kh-rsvp-queue';
  const $ = s => document.querySelector(s);
  const store = {
    get: () => { try { return JSON.parse(localStorage.getItem(QUEUE) || '[]'); } catch { return []; } },
    set: v => { try { localStorage.setItem(QUEUE, JSON.stringify(v)); } catch {} }
  };

  document.addEventListener('click', e => {
    const open = e.target.closest('[data-open]');
    if (open) {
      const d = document.getElementById(open.dataset.open);
      if (d && d.showModal) { d.showModal(); if (d.id === 'rsvp-dialog') fresh(); }
      return;
    }
    if (e.target.classList && e.target.classList.contains('sheet')) e.target.close();   // tap on the backdrop
  });

  const send = async rec => {
    const body = new URLSearchParams();
    body.set(FIELD.name, rec.name);
    body.set(FIELD.attend, ATTEND[rec.attend === 'no' ? 'no' : 'yes']);
    body.set(FIELD.party, rec.attend === 'no' ? 'Not attending' : (rec.party || 'Family'));
    if (rec.comments) body.set(FIELD.comments, rec.comments);
    body.set('fvv', '1');
    body.set('pageHistory', '0');
    try { await fetch(FORM, {method: 'POST', mode: 'no-cors', body}); return true; } catch { return false; }
  };
  const flush = async () => {
    const q = store.get(); if (!q.length) return;
    const left = [];
    for (const rec of q) if (!(await send(rec))) left.push(rec);
    store.set(left);
  };
  flush();

  const form = $('#rsvp-form'); if (!form) return;
  const err = form.querySelector('.rsvp-err'), done = $('.rsvp-done'), who = form.querySelector('.who');
  const attend = () => (form.querySelector('[name=attend]:checked') || {}).value;
  const syncWho = () => { who.hidden = attend() !== 'yes'; };
  form.addEventListener('change', e => { if (e.target.name === 'attend') { syncWho(); err.hidden = true; } });
  // Opened from "We'll be there": start on Yes; the guest can change it.
  function fresh() {
    if (!done.hidden || form.name.value) return;
    form.querySelector('[name=attend][value=yes]').checked = true;
    syncWho();
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const name = form.name.value.trim(), a = attend(), party = (form.querySelector('[name=party]:checked') || {}).value;
    const comments = form.comments.value.trim().slice(0, 500);
    err.hidden = true;
    if (!name) { err.textContent = 'Please tell us your name.'; err.hidden = false; form.name.focus(); return; }
    if (!a) { err.textContent = 'Please let us know if you can attend.'; err.hidden = false; return; }
    if (a === 'yes' && !party) { err.textContent = 'Please choose Family or Couple.'; err.hidden = false; return; }
    if (form.company.value) return;                                  // a bot filled the hidden field
    const rec = {name, attend: a, party: a === 'yes' ? party : '', comments, at: new Date().toISOString()};
    store.set(store.get().concat(rec));                               // kept on this device first
    const going = a === 'yes';
    done.querySelector('h3').textContent = going ? 'See you there!' : 'We will miss you';
    done.querySelector('p').innerHTML = going
      ? 'Thank you, <b></b>. We have noted you down and cannot wait to celebrate with you.'
      : 'Thank you for letting us know, <b></b>. You will be in our hearts on the day.';
    done.querySelector('b').textContent = name;
    form.hidden = true; done.hidden = false;
    if (going && window.KH) window.KH.celebrate();
    if (await send(rec)) store.set(store.get().filter(r => r.at !== rec.at));
  });
  $('#rsvp-dialog').addEventListener('close', () => {
    if (!done.hidden) { form.reset(); who.hidden = true; done.hidden = true; form.hidden = false; }
  });
})();
