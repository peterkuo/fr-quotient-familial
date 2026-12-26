'use strict';

// Barème 2026 (revenus 2025) — CGI art. 194, 195, 197
const BAREME_2026 = [
  { min: 0, max: 11600, rate: 0 },
  { min: 11600, max: 29579, rate: 0.11 },
  { min: 29579, max: 84577, rate: 0.30 },
  { min: 84577, max: 181917, rate: 0.41 },
  { min: 181917, max: Infinity, rate: 0.45 }
];

const PLAFOND_2026 = {
  halfPart: 1807,
  caseTFirstChild: 4262,
  caseTFirstShared: 2131,
  widowBonus: 2011,
  invalidityBonus: 1801,
  decoteSingleThreshold: 1982,
  decoteSingleBase: 897,
  decoteCoupleThreshold: 3277,
  decoteCoupleBase: 1483,
  decoteRate: 0.4525
};

const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  income: 65000,
  status: 'couple',
  children: 0,
  sharedChildren: 0,
  isolated: false,
  invalidity: false
});

function clampInt(val, min, max, fallback) {
  const n = Number.parseInt(val, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function sanitizeState(raw) {
  const inputObj = raw && typeof raw === 'object' ? raw : {};
  const status = ['single', 'couple', 'widowed'].includes(inputObj.status) ? inputObj.status : DEFAULT_STATE.status;
  const children = clampInt(inputObj.children, 0, 12, DEFAULT_STATE.children);
  const sharedChildren = clampInt(inputObj.sharedChildren, 0, 12, DEFAULT_STATE.sharedChildren);
  const income = clampInt(inputObj.income, 0, 50000000, DEFAULT_STATE.income);
  const hasAnyChild = (children + sharedChildren) > 0;
  const isolated = status === 'single' && hasAnyChild ? Boolean(inputObj.isolated) : false;
  const invalidity = Boolean(inputObj.invalidity);
  return { schemaVersion: 1, income, status, children, sharedChildren, isolated, invalidity };
}

function computeBareme(quotient) {
  const q = Math.max(0, quotient);
  const slices = [];
  let taxPerPart = 0;
  let marginalRate = 0;
  for (const b of BAREME_2026) {
    const base = Math.max(0, Math.min(q, b.max) - b.min);
    const tax = base * b.rate;
    taxPerPart += tax;
    if (q > b.min || (b.min === 0 && q === 0)) marginalRate = b.rate;
    slices.push({ min: b.min, max: b.max, rate: b.rate, base, taxPerPart: tax });
  }
  return { taxPerPart, marginalRate, slices };
}

function computeQuotientFamilial(input) {
  const s = sanitizeState(input);
  const hasAnyChild = (s.children + s.sharedChildren) > 0;

  // Base shares & reference shares for double liquidation
  const refParts = s.status === 'couple' ? 2 : 1;
  const widowChildParts = (s.status === 'widowed' && hasAnyChild) ? 1 : 0;
  const baseParts = refParts + widowChildParts;

  // Children parts (exclusive ranked first, then shared custody)
  let childParts = 0;
  for (let r = 1; r <= s.children; r++) {
    childParts += r <= 2 ? 0.5 : 1.0;
  }
  for (let r = s.children + 1; r <= s.children + s.sharedChildren; r++) {
    childParts += r <= 2 ? 0.25 : 0.5;
  }

  // Case T bonus (single parent raising child alone)
  let caseTBonusParts = 0;
  if (s.status === 'single' && s.isolated && hasAnyChild) {
    caseTBonusParts = s.children > 0 ? 0.5 : 0.25;
  }

  const invalidityParts = s.invalidity ? 0.5 : 0;
  const totalParts = baseParts + childParts + caseTBonusParts + invalidityParts;
  const extraParts = totalParts - refParts;

  // Plafonnement max advantage calculation
  let maxAdvantage = 0;
  if (s.status === 'single' && s.isolated && hasAnyChild) {
    if (s.children > 0) {
      maxAdvantage += PLAFOND_2026.caseTFirstChild;
      const remainingParts = childParts - 0.5;
      maxAdvantage += remainingParts * 2 * PLAFOND_2026.halfPart;
    } else {
      maxAdvantage += PLAFOND_2026.caseTFirstShared;
      const remainingParts = childParts - 0.25;
      maxAdvantage += remainingParts * 2 * PLAFOND_2026.halfPart;
    }
  } else if (s.status === 'widowed' && hasAnyChild) {
    maxAdvantage += (widowChildParts + childParts) * 2 * PLAFOND_2026.halfPart + PLAFOND_2026.widowBonus;
  } else {
    maxAdvantage += childParts * 2 * PLAFOND_2026.halfPart;
  }

  if (s.invalidity) {
    maxAdvantage += PLAFOND_2026.halfPart + PLAFOND_2026.invalidityBonus;
  }

  // Double liquidation
  const quotient = s.income / totalParts;
  const realBareme = computeBareme(quotient);
  const unplafTax = realBareme.taxPerPart * totalParts;

  const refQuotient = s.income / refParts;
  const refBareme = computeBareme(refQuotient);
  const baseTax = refBareme.taxPerPart * refParts;

  const cappedFloorTax = Math.max(0, baseTax - maxAdvantage);
  const isCapped = extraParts > 0 && unplafTax < cappedFloorTax - 0.5;
  const taxAfterPlaf = isCapped ? cappedFloorTax : unplafTax;
  const plafondImpact = isCapped ? Math.max(0, Math.round(taxAfterPlaf - unplafTax)) : 0;
  const qfSavings = Math.max(0, Math.round(baseTax - taxAfterPlaf));

  // Décote 2026
  const decoteThreshold = s.status === 'couple'
    ? PLAFOND_2026.decoteCoupleThreshold
    : PLAFOND_2026.decoteSingleThreshold;
  const decoteBase = s.status === 'couple'
    ? PLAFOND_2026.decoteCoupleBase
    : PLAFOND_2026.decoteSingleBase;

  let decote = 0;
  if (taxAfterPlaf > 0 && taxAfterPlaf < decoteThreshold) {
    decote = Math.min(taxAfterPlaf, Math.max(0, decoteBase - PLAFOND_2026.decoteRate * taxAfterPlaf));
  }

  const netTax = Math.max(0, Math.round(taxAfterPlaf - decote));
  const effectiveRate = s.income > 0 ? (netTax / s.income) * 100 : 0;
  const baremeTmi = realBareme.marginalRate;
  const effectiveTmi = isCapped ? refBareme.marginalRate : baremeTmi;

  return {
    state: s,
    refParts,
    totalParts,
    extraParts,
    quotient,
    baseTax: Math.round(baseTax),
    unplafTax: Math.round(unplafTax),
    maxAdvantage: Math.round(maxAdvantage),
    isCapped,
    plafondImpact,
    qfSavings,
    decote: Math.round(decote),
    netTax,
    effectiveRate,
    baremeTmi,
    effectiveTmi,
    slices: realBareme.slices.map(sl => ({
      ...sl,
      householdTax: sl.taxPerPart * totalParts
    }))
  };
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const langKey = 'fr-quotient-familial.language';
  const stateKey = 'fr-quotient-familial.state.v1';
  const dialog = document.querySelector('dialog');
  const language = el('language');
  const toast = el('toast');
  let toastTimer = 0;
  let undoSnapshot = null;

  function showToast(message, durationMs = 2000, onUndo = null) {
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.replaceChildren();
    const span = document.createElement('span');
    span.textContent = String(message ?? '');
    toast.append(span);
    if (typeof onUndo === 'function') {
      const code = getLang();
      const undoBtn = document.createElement('button');
      undoBtn.type = 'button';
      undoBtn.textContent = messages[code].undoBtn;
      undoBtn.onclick = () => {
        clearTimeout(toastTimer);
        hideToast();
        onUndo();
      };
      toast.append(undoBtn);
    }
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  function hideToast() {
    if (!toast) return;
    toast.classList.remove('show');
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try { choice ||= matchLanguage(localStorage.getItem(langKey)); } catch {}

  function getLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }

  el('version').textContent = RELEASE;
  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    language.add(new Option(text.name, code));
  }

  function parseHashState() {
    if (!location.hash || location.hash.length < 2) return null;
    try {
      const p = new URLSearchParams(location.hash.slice(1));
      if (!p.has('r') && !p.has('s')) return null;
      return sanitizeState({
        income: p.get('r'),
        status: p.get('s'),
        children: p.get('c'),
        sharedChildren: p.get('sc'),
        isolated: p.get('t') === '1',
        invalidity: p.get('h') === '1'
      });
    } catch { return null; }
  }

  function loadStoredState() {
    const fromHash = parseHashState();
    if (fromHash) return fromHash;
    try {
      const raw = localStorage.getItem(stateKey);
      if (raw) return sanitizeState(JSON.parse(raw));
    } catch {}
    return sanitizeState(DEFAULT_STATE);
  }

  let state = loadStoredState();

  function saveState() {
    try {
      localStorage.setItem(stateKey, JSON.stringify(state));
    } catch {}
  }

  function buildScenarioUrl() {
    const p = new URLSearchParams({
      r: String(state.income),
      s: state.status,
      c: String(state.children),
      sc: String(state.sharedChildren),
      t: state.isolated ? '1' : '0',
      h: state.invalidity ? '1' : '0'
    });
    if (location.protocol === 'file:') return '#' + p.toString();
    const url = new URL(location.href);
    url.hash = p.toString();
    return url.href;
  }

  function fmtEuro(n, lang) {
    return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-IE', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0
    }).format(Math.round(n));
  }

  function fmtParts(n, lang) {
    return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(n);
  }

  function fmtPct(n, lang, decimals = 0) {
    return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    }).format(n) + (lang === 'fr' ? ' %' : '%');
  }

  function render() {
    const code = getLang();
    const t = messages[code];
    const res = computeQuotientFamilial(state);
    state = res.state;

    // Sync inputs
    const incomeEl = el('incomeInput');
    if (document.activeElement !== incomeEl) {
      incomeEl.value = new Intl.NumberFormat(code === 'fr' ? 'fr-FR' : 'en-US', {
        maximumFractionDigits: 0
      }).format(state.income);
    }

    for (const btn of document.querySelectorAll('.preset-chip')) {
      btn.classList.toggle('is-active', Number(btn.dataset.preset) === state.income);
    }

    for (const btn of document.querySelectorAll('.seg-btn')) {
      const active = btn.dataset.status === state.status;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-checked', String(active));
    }

    el('childrenOut').textContent = String(state.children);
    el('sharedOut').textContent = String(state.sharedChildren);
    el('childrenDec').disabled = state.children <= 0;
    el('childrenInc').disabled = state.children >= 12;
    el('sharedDec').disabled = state.sharedChildren <= 0;
    el('sharedInc').disabled = state.sharedChildren >= 12;

    const canCaseT = state.status === 'single' && (state.children + state.sharedChildren) > 0;
    const caseTBtn = el('caseTBtn');
    caseTBtn.disabled = !canCaseT;
    caseTBtn.setAttribute('aria-pressed', String(canCaseT && state.isolated));

    el('invalidityBtn').setAttribute('aria-pressed', String(state.invalidity));

    // Sync hero results
    el('partsOut').textContent = fmtParts(res.totalParts, code);
    el('taxOut').textContent = fmtEuro(res.netTax, code);
    el('tmiOut').textContent = fmtPct(res.baremeTmi * 100, code, 0);

    const tmiNote = el('tmiNote');
    if (res.isCapped && res.effectiveTmi !== res.baremeTmi) {
      tmiNote.hidden = false;
      tmiNote.textContent = t.tmiCappedNote
        .replace('{baremeTmi}', fmtPct(res.baremeTmi * 100, code, 0))
        .replace('{baseTmi}', fmtPct(res.effectiveTmi * 100, code, 0));
    } else {
      tmiNote.hidden = true;
      tmiNote.textContent = '';
    }

    el('rateOut').textContent = fmtPct(res.effectiveRate, code, 1);
    el('savingsOut').textContent = fmtEuro(res.qfSavings, code);
    el('quotientOut').textContent = fmtEuro(res.quotient, code);

    const plafBanner = el('plafBanner');
    const plafText = el('plafText');
    if (res.extraParts <= 0) {
      plafBanner.dataset.tone = 'neutral';
      plafText.textContent = t.plafStatusNone;
    } else if (res.isCapped) {
      plafBanner.dataset.tone = 'hit';
      plafText.textContent = t.plafStatusHit
        .replace('{cap}', fmtEuro(res.maxAdvantage, code))
        .replace('{impact}', fmtEuro(res.plafondImpact, code));
    } else {
      plafBanner.dataset.tone = 'ok';
      plafText.textContent = t.plafStatusOk.replace('{savings}', fmtEuro(res.qfSavings, code));
    }

    const extraNote = el('extraNote');
    const notes = [];
    if (res.decote > 0) notes.push(t.decoteNote.replace('{decote}', fmtEuro(res.decote, code)));
    if (res.netTax > 0 && res.netTax < 61) notes.push(t.collectionThresholdNote);
    extraNote.hidden = notes.length === 0;
    extraNote.textContent = notes.join(' ');

    // Brackets table
    const tbody = el('bracketsBody');
    tbody.replaceChildren();
    for (const sl of res.slices) {
      const tr = document.createElement('tr');
      if (sl.rate === res.baremeTmi && (res.quotient > 0 || sl.min === 0)) {
        tr.className = 'is-marginal';
      }
      const rangeTd = document.createElement('td');
      rangeTd.dir = 'ltr';
      rangeTd.textContent = sl.max === Infinity
        ? `> ${fmtEuro(sl.min, code)}`
        : `${fmtEuro(sl.min, code)} – ${fmtEuro(sl.max, code)}`;

      const rateTd = document.createElement('td');
      rateTd.dir = 'ltr';
      rateTd.textContent = fmtPct(sl.rate * 100, code, 0);

      const baseTd = document.createElement('td');
      baseTd.dir = 'ltr';
      baseTd.textContent = fmtEuro(sl.base, code);

      const taxTd = document.createElement('td');
      taxTd.dir = 'ltr';
      taxTd.textContent = fmtEuro(sl.householdTax, code);

      tr.append(rangeTd, rateTd, baseTd, taxTd);
      tbody.append(tr);
    }

    // Liquidation summary
    const liq = el('liquidationList');
    liq.replaceChildren();
    const addLiqRow = (label, value, isTotal = false) => {
      const row = document.createElement('div');
      row.className = isTotal ? 'liq-row is-total' : 'liq-row';
      const dt = document.createElement('dt');
      dt.textContent = label;
      const dd = document.createElement('dd');
      dd.dir = 'ltr';
      dd.textContent = value;
      row.append(dt, dd);
      liq.append(row);
    };

    const refPlural = res.refParts > 1 ? 's' : '';
    const plural = res.totalParts > 1 ? 's' : '';
    addLiqRow(
      t.liqBase.replace('{refParts}', fmtParts(res.refParts, code)).replace('{refPlural}', refPlural),
      fmtEuro(res.baseTax, code)
    );
    addLiqRow(
      t.liqUnplaf.replace('{parts}', fmtParts(res.totalParts, code)).replace('{plural}', plural),
      fmtEuro(res.unplafTax, code)
    );
    if (res.extraParts > 0) {
      addLiqRow(t.liqMaxAdv, fmtEuro(res.maxAdvantage, code));
      if (res.isCapped) {
        addLiqRow(t.liqPlafImpact, '+' + fmtEuro(res.plafondImpact, code));
      }
    }
    if (res.decote > 0) {
      addLiqRow(t.liqDecote, '−' + fmtEuro(res.decote, code));
    }
    addLiqRow(t.liqFinal, fmtEuro(res.netTax, code), true);
  }

  function translate() {
    const code = getLang();
    const t = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = 'ltr';
    document.title = t.appTitle;
    language.options[0].textContent = t.auto;
    language.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      el(id)?.setAttribute('aria-label', t[id]);
    }
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (t[key]) node.textContent = t[key];
    }
    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : '';
      const params = new URLSearchParams({ app: 'fr-quotient-familial', v: ver, lang: code });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }
    render();
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(langKey, choice);
      else localStorage.removeItem(langKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };

  window.addEventListener('languagechange', () => { if (!choice) translate(); });
  el('help').onclick = () => dialog.showModal();

  // Input listeners
  const incomeInput = el('incomeInput');
  incomeInput.addEventListener('focus', () => {
    incomeInput.value = String(state.income);
    incomeInput.select();
  });
  incomeInput.addEventListener('input', () => {
    const digits = incomeInput.value.replace(/[^\d]/g, '');
    state.income = clampInt(digits || '0', 0, 50000000, 0);
    saveState();
    render();
  });
  incomeInput.addEventListener('blur', () => render());

  for (const btn of document.querySelectorAll('.preset-chip')) {
    btn.onclick = () => {
      state.income = Number(btn.dataset.preset);
      saveState();
      render();
    };
  }

  for (const btn of document.querySelectorAll('.seg-btn')) {
    btn.onclick = () => {
      state.status = btn.dataset.status;
      if (state.status !== 'single') state.isolated = false;
      saveState();
      render();
    };
  }

  const stepField = (field, delta) => {
    state[field] = clampInt(state[field] + delta, 0, 12, state[field]);
    if (state.children + state.sharedChildren === 0) state.isolated = false;
    saveState();
    render();
  };
  el('childrenDec').onclick = () => stepField('children', -1);
  el('childrenInc').onclick = () => stepField('children', 1);
  el('sharedDec').onclick = () => stepField('sharedChildren', -1);
  el('sharedInc').onclick = () => stepField('sharedChildren', 1);

  el('caseTBtn').onclick = () => {
    if (el('caseTBtn').disabled) return;
    state.isolated = !state.isolated;
    saveState();
    render();
  };

  el('invalidityBtn').onclick = () => {
    state.invalidity = !state.invalidity;
    saveState();
    render();
  };

  function performReset() {
    undoSnapshot = { ...state };
    state = sanitizeState(DEFAULT_STATE);
    saveState();
    render();
    const code = getLang();
    showToast(messages[code].resetDone, 4500, () => {
      if (!undoSnapshot) return;
      state = sanitizeState(undoSnapshot);
      undoSnapshot = null;
      saveState();
      render();
    });
  }

  el('resetBtn').onclick = performReset;
  el('errorReset').onclick = () => {
    el('errorBanner').hidden = true;
    performReset();
  };

  el('shareBtn').onclick = async () => {
    const code = getLang();
    const t = messages[code];
    const res = computeQuotientFamilial(state);
    const plafLine = res.extraParts <= 0
      ? t.plafStatusNone
      : res.isCapped
        ? t.plafStatusHit.replace('{cap}', fmtEuro(res.maxAdvantage, code)).replace('{impact}', fmtEuro(res.plafondImpact, code))
        : t.plafStatusOk.replace('{savings}', fmtEuro(res.qfSavings, code));
    const summary = t.shareBody
      .replace('{income}', fmtEuro(res.state.income, code))
      .replace('{parts}', fmtParts(res.totalParts, code))
      .replace('{quotient}', fmtEuro(res.quotient, code))
      .replace('{tax}', fmtEuro(res.netTax, code))
      .replace('{tmi}', fmtPct(res.baremeTmi * 100, code, 0))
      .replace('{rate}', fmtPct(res.effectiveRate, code, 1))
      .replace('{plaf}', plafLine);
    const shareUrl = buildScenarioUrl();

    if (navigator.share) {
      try {
        await navigator.share({
          title: t.shareTitle,
          text: summary,
          url: location.protocol === 'file:' ? undefined : shareUrl
        });
        showToast(t.shareSuccess);
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }

    const fullText = location.protocol === 'file:' ? summary : `${summary}\n${shareUrl}`;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(fullText);
        showToast(t.copiedSuccess);
        return;
      } catch {}
    }
    showToast(t.copyFallback, 3000);
  };

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === '?' && !['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      if (!dialog.open) dialog.showModal();
    }
  });

  window.addEventListener('error', () => {
    el('errorBanner').hidden = false;
  });
  window.addEventListener('unhandledrejection', () => {
    el('errorBanner').hidden = false;
  });

  translate();
}

if (typeof module !== 'undefined') {
  module.exports = {
    BAREME_2026,
    PLAFOND_2026,
    DEFAULT_STATE,
    sanitizeState,
    computeBareme,
    computeQuotientFamilial
  };
}
