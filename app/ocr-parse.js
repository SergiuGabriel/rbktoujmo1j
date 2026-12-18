// Parafă — extrage datele din textul citit de pe buletin (carte de identitate românească)
(function (root) {
  const W = '279146358279';
  function cnpOk(s) {
    if (!/^[1-9]\d{12}$/.test(s)) return false;
    let t = 0; for (let i = 0; i < 12; i++) t += +s[i] * +W[i];
    let c = t % 11; if (c === 10) c = 1; return c === +s[12];
  }
  const strip = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const title = (s) => s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  // cifre citite greșit ca litere
  const digitize = (s) => s.replace(/[Oo]/g, '0').replace(/[Il|]/g, '1').replace(/[Ss](?=\d)/g, '5').replace(/B(?=\d)/g, '8');

  function findCNP(text, mrz2) {
    const cands = [];
    const flat = text.replace(/\n/g, ' ');
    for (const m of flat.matchAll(/(?:CNP\s*[:.]?\s*)?([0-9OIl|SB][0-9OIl|SB\s]{11,20}[0-9OIl|SB])/g)) {
      const d = digitize(m[1]).replace(/\s/g, '');
      for (let i = 0; i + 13 <= d.length; i++) { const c = d.slice(i, i + 13); if (/^\d{13}$/.test(c)) cands.push(c); }
    }
    const ok = cands.filter(cnpOk);
    if (ok.length) return { cnp: ok[0], sigur: true };
    // din MRZ: data nașterii + sex + ultimele cifre pot reconstrui CNP-ul
    if (mrz2) {
      const m = /ROU(\d{6})\d([MF])\d{7}(\d{6})/.exec(mrz2);
      if (m) {
        const yy = +m[1].slice(0, 2), sex = m[2] === 'M' ? 1 : 2;
        const cent = yy > (new Date().getFullYear() % 100) ? 0 : 4; // 19xx → 1/2, 20xx → 5/6
        const first = cent ? sex + 4 : sex;
        const c = first + m[1] + m[3];
        if (cnpOk(c)) return { cnp: c, sigur: true };
      }
    }
    return cands[0] ? { cnp: cands[0], sigur: false } : null;
  }

  function parseCI(text) {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    const out = { nume: '', cnp: '', adresa: '', ci: '', cnpSigur: false };

    // MRZ (cele două rânduri de jos cu <<<)
    const mz = lines.map((l) => l.replace(/\s/g, '').replace(/[«‹]/g, '<').toUpperCase().replace(/R0U/g, 'ROU')).filter((l) => (l.match(/</g) || []).length >= 3 && l.length >= 25);
    let mrz1 = mz.find((l) => /^.{0,2}ROU[A-Z]/.test(l)) || mz.find((l) => /<<\w/.test(l) && !/\d{6}/.test(l));
    let mrz2 = mz.find((l) => /ROU\d{6}/.test(l)) || mz.find((l) => l !== mrz1 && /\d{6}/.test(l));
    let sur = '', giv = '';
    if (mrz1) {
      const body = mrz1.replace(/^.{0,2}ROU/, '').replace(/^[^A-Z]+/, '');
      const [a, b = ''] = body.split(/<<+/);
      sur = a.replace(/</g, ' ').replace(/[^A-Z -]/g, '').trim();
      giv = (body.slice(a.length).replace(/^<+/, '').split(/<<</)[0] || b).replace(/</g, ' ').replace(/[^A-Z -]/g, '').trim();
    }
    if (mrz2) {
      const m = /^([A-Z]{2})(\d{6})/.exec(mrz2.replace(/^([A-Z0-9]{2})/, (x) => x.replace(/0/g, 'O').replace(/5/g, 'S').replace(/8/g, 'B')));
      if (m) out.ci = m[1] + ' ' + m[2];
    }
    if (!out.ci) {
      const m = /SERIA\s*([A-Z]{2})\s*N[RŘ]\.?\s*([0-9OIl]{6})/i.exec(text);
      if (m) out.ci = m[1].toUpperCase() + ' ' + digitize(m[2]);
    }

    // numele cu diacritice din zona vizibilă, dacă se potrivește cu MRZ
    const after = (re) => { const i = lines.findIndex((l) => re.test(l)); return i >= 0 ? lines[i + 1] || '' : ''; };
    let vSur = after(/^Nume\b|Last\s*name/i).replace(/[^\p{L} -]/gu, '').trim();
    let vGiv = after(/^Prenume\b|First\s*name/i).replace(/[^\p{L} -]/gu, '').trim();
    const same = (a, b) => a && b && strip(a).replace(/[^A-Z]/g, '') === strip(b).replace(/[^A-Z]/g, '');
    if (sur) { if (!same(vSur, sur)) vSur = sur; } else if (!vSur) vSur = '';
    if (giv) { if (!same(vGiv, giv.replace(/ /g, '-')) && !same(vGiv, giv)) vGiv = giv.replace(/ /g, '-'); }
    if (vSur || vGiv) out.nume = title((vGiv + ' ' + vSur).trim());

    const c = findCNP(text, mrz2); if (c) { out.cnp = c.cnp; out.cnpSigur = c.sigur; }

    // domiciliul: rândurile de după eticheta „Domiciliu/Adresse/Address”, până la „Emisă de”
    const di = lines.findIndex((l) => /Domiciliu|Adresse|Address/i.test(l));
    if (di >= 0) {
      const ad = [];
      for (let i = di + 1; i < lines.length && ad.length < 3; i++) {
        const l = lines[i];
        if (/Emis|D[eé]livr|Issued|Valabil|Validit|<</i.test(l)) break;
        ad.push(l.replace(/^[^\p{L}\d]+/u, ''));
      }
      out.adresa = ad.join(', ')
        .replace(/\b(Mun|Jud|Str|Com|Sat|Ors|Oraș|Sect|Bd|Bdul|Cal|Aleea|Sos|Nr|Bl|Sc|Et|Ap)\.\s*/gi, (m, k) => k.toLowerCase() + '. ')
        .replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ').trim();
    }
    return out;
  }
  const api = { parseCI, cnpOk };
  if (typeof module !== 'undefined') module.exports = api; else root.OCRCI = api;
})(this);
