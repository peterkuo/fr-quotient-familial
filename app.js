'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const qfCalcModule = isNodeCjs
  ? require('./calc.js')
  : (typeof QFCalc !== 'undefined' ? QFCalc : null);

if (!qfCalcModule) {
  throw new Error('QFCalc (calc.js) must be loaded before app.js');
}

const {
  LAW_META,
  isLawReviewDue,
  MAX_INCOME_EUR,
  MAX_CHILDREN,
  COLLECTION_THRESHOLD_EUR,
  BAREME_2026,
  PLAFOND_2026,
  DEFAULT_STATE,
  parseIncomeStrict,
  parseIncome,
  sanitizeState,
  computeBareme,
  evaluateStrictRaw,
  projectSnapshotToResult,
  computeQuotientFamilial
} = qfCalcModule;

// Browser UI mounted declaratively via CalculatorKit.mountCalculatorWorkbench (zero hand-duplicated storage/history/action plumbing!).
if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  function normalizeFrState(raw) {
    const s = sanitizeState(raw);
    return {
      income: s.income,
      status: s.status,
      children: s.children,
      sharedChildren: s.sharedChildren,
      isolated: s.isolated,
      invalidity: s.invalidity
    };
  }

  // P1-03: Strict schema validator rejects malformed v1 values ("1bad", "false") cleanly without corrupting storage!
  const stateSchema = CalculatorKit.createStrictStateSchema({
    income: { type: 'int', min: 0, max: MAX_INCOME_EUR, default: DEFAULT_STATE.income, v2String: true },
    status: { type: 'enum', options: ['single', 'couple', 'widowed'], default: DEFAULT_STATE.status },
    children: { type: 'int', min: 0, max: MAX_CHILDREN, default: DEFAULT_STATE.children, v2String: false },
    sharedChildren: { type: 'int', min: 0, max: MAX_CHILDREN, default: DEFAULT_STATE.sharedChildren, v2String: false },
    isolated: { type: 'boolean', default: DEFAULT_STATE.isolated },
    invalidity: { type: 'boolean', default: DEFAULT_STATE.invalidity }
  }, { normalizeState: normalizeFrState });

  function parseHashScenario() {
    if (!location.hash || location.hash.length < 2) return null;
    try {
      const p = new URLSearchParams(location.hash.slice(1));
      if (!p.has('r') && !p.has('s')) return null;
      const rRaw = p.get('r');
      let parsedIncome = DEFAULT_STATE.income;
      if (rRaw !== null) {
        if (!/^\d+$/.test(rRaw)) return null;
        const incCheck = parseIncomeStrict(rRaw, 'fr');
        if (!incCheck.ok) return null;
        parsedIncome = incCheck.value;
      }
      const sRaw = p.get('s');
      if (sRaw !== null && !['single', 'couple', 'widowed'].includes(sRaw)) return null;
      const cRaw = p.get('c');
      if (cRaw !== null && (!/^\d+$/.test(cRaw) || Number(cRaw) > MAX_CHILDREN)) return null;
      const scRaw = p.get('sc');
      if (scRaw !== null && (!/^\d+$/.test(scRaw) || Number(scRaw) > MAX_CHILDREN)) return null;
      return normalizeFrState({
        income: parsedIncome,
        status: sRaw ?? DEFAULT_STATE.status,
        children: cRaw !== null ? Number(cRaw) : DEFAULT_STATE.children,
        sharedChildren: scRaw !== null ? Number(scRaw) : DEFAULT_STATE.sharedChildren,
        isolated: p.get('t') === '1',
        invalidity: p.get('h') === '1'
      });
    } catch {
      return null;
    }
  }

  const fmtGroupedEuro = (n, lang) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', { maximumFractionDigits: 0 }).format(Math.round(n));
  const fmtEuro = (n, lang) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-IE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(Math.round(n));
  const fmtParts = (n, lang) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  const fmtPct = (n, lang, decimals = 0) => new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n) + (lang === 'fr' ? ' %' : '%');

  function setRetractedDom(retracted, errorMessage = '') {
    el('incomeInput').setAttribute('aria-invalid', String(retracted));
    el('incomeError').textContent = retracted ? errorMessage : '';
    document.body.classList.toggle('invalid-income', retracted);
    if (retracted) {
      for (const id of ['partsOut', 'taxOut', 'tmiOut', 'rateOut', 'savingsOut', 'quotientOut']) el(id).textContent = '';
      el('tmiNote').hidden = true;
      el('tmiNote').textContent = '';
      el('extraNote').hidden = true;
      el('extraNote').textContent = '';
      el('bracketsBody').replaceChildren();
      el('liquidationList').replaceChildren();
    }
  }

  function buildScenarioUrl(cleanState) {
    const p = new URLSearchParams({
      r: String(cleanState.income),
      s: cleanState.status,
      c: String(cleanState.children),
      sc: String(cleanState.sharedChildren),
      t: cleanState.isolated ? '1' : '0',
      h: cleanState.invalidity ? '1' : '0'
    });
    if (location.protocol === 'file:') return '#' + p.toString();
    const url = new URL(location.href);
    url.hash = p.toString();
    return url.href;
  }

  function buildPublicAppUrl() {
    if (location.protocol === 'file:') return '';
    const url = new URL(location.href);
    url.hash = '';
    url.search = '';
    return url.href;
  }

  CalculatorKit.mountCalculatorWorkbench({
    appId: 'fr-quotient-familial',
    release: typeof RELEASE === 'string' ? RELEASE : '',
    messages,
    matchLanguage,
    detectLanguage,
    stateSchema,
    normalizeState: normalizeFrState,
    parseHashState: parseHashScenario,
    isLawReviewDue,
    inputs: [
      {
        id: 'incomeInput',
        field: 'income',
        parse: (raw, { lang }) => parseIncomeStrict(raw, lang),
        formatDisplay: (val, { lang }) => fmtGroupedEuro(val, lang),
        formatFocus: val => String(val),
        selectOnFocus: true,
        mergeKey: 'income-typing'
      }
    ],
    presets: [
      { selector: '.preset-chip', datasetKey: 'preset', field: 'income' }
    ],
    segmented: [
      {
        selector: '.seg-btn',
        datasetKey: 'status',
        field: 'status',
        ariaMode: 'radio',
        onSelectPatch: (nextStatus, st) => ({
          status: nextStatus,
          isolated: nextStatus === 'single' ? st.isolated : false
        })
      }
    ],
    counters: [
      {
        field: 'children',
        decId: 'childrenDec',
        incId: 'childrenInc',
        outId: 'childrenOut',
        min: 0,
        max: MAX_CHILDREN,
        onStepPatch: (nextVal, st) => ({
          children: nextVal,
          isolated: (nextVal + st.sharedChildren) > 0 ? st.isolated : false
        })
      },
      {
        field: 'sharedChildren',
        decId: 'sharedDec',
        incId: 'sharedInc',
        outId: 'sharedOut',
        min: 0,
        max: MAX_CHILDREN,
        onStepPatch: (nextVal, st) => ({
          sharedChildren: nextVal,
          isolated: (st.children + nextVal) > 0 ? st.isolated : false
        })
      }
    ],
    toggles: [
      {
        id: 'caseTBtn',
        field: 'isolated',
        isEnabled: st => st.status === 'single' && (st.children + st.sharedChildren) > 0
      },
      {
        id: 'invalidityBtn',
        field: 'invalidity'
      }
    ],
    renderView({ state, hasDraftError, lang, t }) {
      if (hasDraftError) {
        setRetractedDom(true, t.incomeError);
        return { actionsAllowed: false, snapshot: null };
      }
      const strictCheck = evaluateStrictRaw({ ...state, income: String(state.income) }, { lang: 'fr' });
      if (!strictCheck.evalRes.actionsAllowed || !strictCheck.evalRes.snapshot) {
        const errMsg = strictCheck.evalRes.status === 'notApplicable' ? t.dateNotApplicableHint : t.incomeError;
        setRetractedDom(true, errMsg);
        return { actionsAllowed: false, snapshot: null };
      }

      const res = projectSnapshotToResult(state, strictCheck.evalRes.snapshot, strictCheck.dateCtx);
      setRetractedDom(false);

      const traceBadge = el('traceRuleVal');
      if (traceBadge) traceBadge.textContent = res.snapshot.ruleSetId + ' · ' + res.snapshot.evaluationDate;

      el('partsOut').textContent = fmtParts(res.totalParts, lang);
      el('taxOut').textContent = fmtEuro(res.netTax, lang);
      el('tmiOut').textContent = fmtPct(res.baremeTmi * 100, lang, 0);

      const tmiNote = el('tmiNote');
      if (res.isCapped && res.effectiveTmi !== res.baremeTmi) {
        tmiNote.hidden = false;
        tmiNote.textContent = t.tmiCappedNote
          .replace('{baremeTmi}', fmtPct(res.baremeTmi * 100, lang, 0))
          .replace('{baseTmi}', fmtPct(res.effectiveTmi * 100, lang, 0));
      } else {
        tmiNote.hidden = true;
        tmiNote.textContent = '';
      }

      el('rateOut').textContent = fmtPct(res.effectiveRate, lang, 1);
      el('savingsOut').textContent = fmtEuro(res.qfSavings, lang);
      el('quotientOut').textContent = fmtEuro(res.quotientEur, lang);

      const plafBanner = el('plafBanner');
      const plafText = el('plafText');
      if (res.extraParts <= 0) {
        plafBanner.dataset.tone = 'neutral';
        plafText.textContent = t.plafStatusNone;
      } else if (res.isCapped) {
        plafBanner.dataset.tone = 'hit';
        plafText.textContent = t.plafStatusHit
          .replace('{cap}', fmtEuro(res.maxAdvantage, lang))
          .replace('{impact}', fmtEuro(res.plafondImpact, lang));
      } else {
        plafBanner.dataset.tone = 'ok';
        plafText.textContent = t.plafStatusOk.replace('{savings}', fmtEuro(res.qfSavings, lang));
      }

      const extraNote = el('extraNote');
      const notes = [];
      if (res.decote > 0) notes.push(t.decoteNote.replace('{decote}', fmtEuro(res.decote, lang)));
      if (res.belowCollectionThreshold && res.netTax < COLLECTION_THRESHOLD_EUR) {
        notes.push(t.collectionThresholdNote);
      }
      extraNote.hidden = notes.length === 0;
      extraNote.textContent = notes.join(' ');

      const tbody = el('bracketsBody');
      tbody.replaceChildren();
      for (const sl of res.slices) {
        const tr = document.createElement('tr');
        if (sl.rate === res.baremeTmi && (res.quotient > 0 || sl.min === 0)) tr.className = 'is-marginal';
        const rangeTd = document.createElement('td');
        rangeTd.dir = 'ltr';
        rangeTd.textContent = sl.max === Infinity ? `> ${fmtEuro(sl.min, lang)}` : `${fmtEuro(sl.min, lang)} – ${fmtEuro(sl.max, lang)}`;
        const rateTd = document.createElement('td');
        rateTd.dir = 'ltr';
        rateTd.textContent = fmtPct(sl.rate * 100, lang, 0);
        const baseTd = document.createElement('td');
        baseTd.dir = 'ltr';
        baseTd.textContent = fmtEuro(sl.base, lang);
        const taxTd = document.createElement('td');
        taxTd.dir = 'ltr';
        taxTd.textContent = fmtEuro(sl.householdTaxEur, lang);
        tr.append(rangeTd, rateTd, baseTd, taxTd);
        tbody.append(tr);
      }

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
      addLiqRow(t.liqBase.replace('{refParts}', fmtParts(res.refParts, lang)).replace('{refPlural}', refPlural), fmtEuro(res.baseTax, lang));
      addLiqRow(t.liqUnplaf.replace('{parts}', fmtParts(res.totalParts, lang)).replace('{plural}', plural), fmtEuro(res.unplafTax, lang));
      if (res.extraParts > 0) {
        addLiqRow(t.liqMaxAdv, fmtEuro(res.maxAdvantage, lang));
        if (res.isCapped) addLiqRow(t.liqPlafImpact, '+' + fmtEuro(res.plafondImpact, lang));
      }
      if (res.decote > 0) addLiqRow(t.liqDecote, '−' + fmtEuro(res.decote, lang));
      addLiqRow(t.liqFinal, fmtEuro(res.netTax, lang), true);

      return res;
    },
    // P1-01 & P2-03: Default-deny privacy! Zero personal figures, zero TMI/effective rates, and zero #r=... URL unless user explicitly opted in!
    buildSharePayload({ evalResult: res, lang, t, includePrivateScenario }) {
      if (!includePrivateScenario) {
        const publicUrl = buildPublicAppUrl();
        const publicText = t.sharePublicBody;
        const copyText = publicUrl ? `${publicText}\n${publicUrl}` : publicText;
        return {
          title: t.shareTitle,
          text: publicText,
          url: publicUrl,
          copyText,
          copiedMessage: publicUrl ? t.copiedSuccess : t.summaryCopied
        };
      }
      const plafLine = res.extraParts <= 0
        ? t.plafStatusNone
        : res.isCapped
          ? t.plafStatusHit.replace('{cap}', fmtEuro(res.maxAdvantage, lang)).replace('{impact}', fmtEuro(res.plafondImpact, lang))
          : t.plafStatusOk.replace('{savings}', fmtEuro(res.qfSavings, lang));
      const summary = t.shareBody
        .replace('{income}', fmtEuro(res.state.income, lang))
        .replace('{parts}', fmtParts(res.totalParts, lang))
        .replace('{quotient}', fmtEuro(res.quotientEur, lang))
        .replace('{tax}', fmtEuro(res.netTax, lang))
        .replace('{tmi}', fmtPct(res.baremeTmi * 100, lang, 0))
        .replace('{rate}', fmtPct(res.effectiveRate, lang, 1))
        .replace('{plaf}', plafLine);
      const shareUrl = buildScenarioUrl(res.state);
      return {
        title: t.shareTitle,
        text: summary,
        url: location.protocol === 'file:' ? '' : shareUrl,
        copyText: location.protocol === 'file:' ? summary : `${summary}\n${shareUrl}`,
        copiedMessage: location.protocol === 'file:' ? t.summaryCopied : t.copiedSuccess
      };
    },
    buildCsvRows({ evalResult: res, lang, t }) {
      const refPlural = res.refParts > 1 ? 's' : '';
      const plural = res.totalParts > 1 ? 's' : '';
      const rows = [
        [{ kind: 'text', value: t.csvColItem }, { kind: 'text', value: t.csvColValue }, { kind: 'text', value: t.csvColUnit }],
        [{ kind: 'text', value: t.incomeLabel }, { kind: 'validated-number', minor: BigInt(res.state.income), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.partsTitle }, { kind: 'validated-number', minor: BigInt(Math.round(res.totalParts * 100)), digits: 2 }, { kind: 'text', value: res.totalParts > 1 ? t.unitParts : t.unitPart }],
        [{ kind: 'text', value: t.quotientTitle }, { kind: 'validated-number', minor: BigInt(res.quotientEur), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.tmiTitle }, { kind: 'validated-number', minor: BigInt(Math.round(res.baremeTmi * 100)), digits: 0 }, { kind: 'text', value: '%' }],
        [{ kind: 'text', value: t.liqBase.replace('{refParts}', fmtParts(res.refParts, lang)).replace('{refPlural}', refPlural) }, { kind: 'validated-number', minor: BigInt(res.baseTax), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.liqUnplaf.replace('{parts}', fmtParts(res.totalParts, lang)).replace('{plural}', plural) }, { kind: 'validated-number', minor: BigInt(res.unplafTax), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.liqMaxAdv }, { kind: 'validated-number', minor: BigInt(res.maxAdvantage), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.liqPlafImpact }, { kind: 'validated-number', minor: BigInt(res.plafondImpact), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.qfSavingsTitle }, { kind: 'validated-number', minor: BigInt(res.qfSavings), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.liqDecote }, { kind: 'validated-number', minor: BigInt(res.decote), digits: 0 }, { kind: 'text', value: 'EUR' }],
        [{ kind: 'text', value: t.liqFinal }, { kind: 'validated-number', minor: BigInt(res.netTax), digits: 0 }, { kind: 'text', value: 'EUR' }]
      ];
      for (const sl of res.slices) {
        const rangeLabel = sl.max === Infinity
          ? `${t.colBracket} > ${sl.min} EUR (${Math.round(sl.rate * 100)}%)`
          : `${t.colBracket} ${sl.min}–${sl.max} EUR (${Math.round(sl.rate * 100)}%)`;
        rows.push([
          { kind: 'text', value: rangeLabel },
          { kind: 'validated-number', minor: BigInt(sl.householdTaxEur), digits: 0 },
          { kind: 'text', value: 'EUR' }
        ]);
      }
      return rows;
    }
  });
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    isLawReviewDue,
    BAREME_2026,
    PLAFOND_2026,
    DEFAULT_STATE,
    sanitizeState,
    computeBareme,
    parseIncome,
    computeQuotientFamilial
  };
}
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  const L = {en:'Share this app','zh-TW':'分享這個 App','zh-CN':'分享这个 App',ja:'このアプリを共有',ko:'이 앱 공유하기',es:'Compartir esta app',pt:'Compartilhar este app',fr:'Partager cette app',de:'Diese App teilen',it:'Condividi questa app',ru:'Поделиться приложением',tr:'Bu uygulamayı paylaş',ar:'شارك هذا التطبيق',hi:'यह ऐप शेयर करें',bn:'এই অ্যাপটি শেয়ার করুন',id:'Bagikan aplikasi ini',vi:'Chia sẻ ứng dụng này',th:'แชร์แอปนี้',da:'Del denne app',fi:'Jaa tämä sovellus',nl:'Deel deze app',no:'Del denne appen',nb:'Del denne appen',pl:'Udostępnij tę aplikację',sv:'Dela den här appen',ms:'Kongsi aplikasi ini',tl:'Ibahagi ang app na ito',fil:'Ibahagi ang app na ito'};
  const syncLabel = () => {
    const lang = (document.documentElement.lang || 'en').trim();
    b.textContent = L[lang] || L[lang.split('-')[0]] || L.en;
  };
  syncLabel();
  if (typeof MutationObserver !== 'undefined') {
    new MutationObserver(syncLabel).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
