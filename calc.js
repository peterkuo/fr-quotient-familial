'use strict';

// Single-source-of-truth adapter delegating all French Quotient Familial (CGI art. 193, 194, 195, 197, 1657)
// progressive brackets, family shares, plafonnement double liquidation, and décote to calculator-kit + descriptor.
const QFCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const FR_PARAMS = DESCRIPTOR.params.fr2026;
const ACTIVE_RULESET = DESCRIPTOR.ruleSets[0];

// Annual data checkpoint, not a statutory sunset (R130/R196).
const LAW_META = Object.freeze({
  region: DESCRIPTOR.LAW_META.region,
  taxYear: DESCRIPTOR.LAW_META.taxYear,
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  reviewDue: ACTIVE_RULESET.toExclusive,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  const day = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  return day >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const MAX_INCOME_EUR = Number(FR_PARAMS.maxIncomeEur);
const MAX_CHILDREN = Number(FR_PARAMS.maxChildren);
const COLLECTION_THRESHOLD_EUR = Number(FR_PARAMS.collectionThresholdEur);

const BAREME_2026 = Object.freeze(
  FR_PARAMS.baremeTiers.map((tier, idx, arr) => {
    const prevUpTo = idx === 0 ? 0 : Number(arr[idx - 1].upTo);
    return Object.freeze({
      min: prevUpTo,
      max: tier.upTo === null ? Infinity : Number(tier.upTo),
      rate: Number(tier.rateNum) / 100
    });
  })
);

const PLAFOND_2026 = Object.freeze({
  halfPart: Number(FR_PARAMS.halfPartCapEur),
  caseTFirstChild: Number(FR_PARAMS.caseTFirstChildEur),
  caseTFirstShared: Number(FR_PARAMS.caseTFirstSharedEur),
  widowBonus: Number(FR_PARAMS.widowBonusEur),
  invalidityBonus: Number(FR_PARAMS.invalidityBonusEur),
  decoteSingleThreshold: Number(FR_PARAMS.decoteSingleThresholdEur),
  decoteSingleBase: Number(FR_PARAMS.decoteSingleBaseEur),
  decoteCoupleThreshold: Number(FR_PARAMS.decoteCoupleThresholdEur),
  decoteCoupleBase: Number(FR_PARAMS.decoteCoupleBaseEur),
  decoteRate: Number(FR_PARAMS.decoteRateBps) / 10000
});

const DEFAULT_INP_MAP = Object.fromEntries(DESCRIPTOR.inputs.map(inp => [inp.id, inp.default]));
const DEFAULT_STATE = Object.freeze({
  schemaVersion: 1,
  income: Number(DEFAULT_INP_MAP.income),
  status: String(DEFAULT_INP_MAP.status),
  children: Number(DEFAULT_INP_MAP.children),
  sharedChildren: Number(DEFAULT_INP_MAP.sharedChildren),
  isolated: Boolean(DEFAULT_INP_MAP.isolated),
  invalidity: Boolean(DEFAULT_INP_MAP.invalidity)
});

function clampStrictInt(val, min, max, fallback) {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return fallback;
    return Math.min(max, Math.max(min, Math.trunc(val)));
  }
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!/^-?\d+$/.test(trimmed)) return fallback;
    const n = Number(trimmed);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }
  return fallback;
}

// Whole euros only, sharing CalculatorKit.parseStrictInputNumber with descriptor.json (P2-02 unified contract).
function parseIncomeStrict(raw, code = 'fr') {
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw)) {
      return { ok: false, status: 'invalid', reason: 'non-integer-number', value: null };
    }
  } else if (typeof raw !== 'string' && typeof raw !== 'bigint') {
    return { ok: false, status: 'invalid', reason: 'not-string', value: null };
  }
  const str = typeof raw === 'bigint' ? raw.toString() : String(raw);
  const isEn = code === 'en';
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: isEn ? '.' : ',',
    group: isEn ? ',' : '.',
    allowGrouping: isEn,
    allowSpaceGrouping: true,
    signed: false,
    min: 0n,
    max: BigInt(MAX_INCOME_EUR)
  });
  if (parsed.status !== 'ok') {
    return { ok: false, status: parsed.status, reason: parsed.reason || parsed.status, value: null };
  }
  return {
    ok: true,
    status: 'ok',
    reason: null,
    value: CK.toSafeIntegerOrThrow(parsed.value)
  };
}

function parseIncome(raw, code) {
  const res = parseIncomeStrict(raw, code);
  return res.ok ? res.value : null;
}

// P2-02: Never truncate "65,000" -> 65 via parseInt! Parse strings strictly with parseIncomeStrict.
function sanitizeState(raw) {
  const inputObj = raw && typeof raw === 'object' ? raw : {};
  const status = ['single', 'couple', 'widowed'].includes(inputObj.status) ? inputObj.status : DEFAULT_STATE.status;
  const children = clampStrictInt(inputObj.children, 0, MAX_CHILDREN, DEFAULT_STATE.children);
  const sharedChildren = clampStrictInt(inputObj.sharedChildren, 0, MAX_CHILDREN, DEFAULT_STATE.sharedChildren);
  let income = DEFAULT_STATE.income;
  if (typeof inputObj.income === 'string') {
    const pFr = parseIncomeStrict(inputObj.income, 'fr');
    income = pFr.ok ? pFr.value : DEFAULT_STATE.income;
  } else {
    income = clampStrictInt(inputObj.income, 0, MAX_INCOME_EUR, DEFAULT_STATE.income);
  }
  const hasAnyChild = (children + sharedChildren) > 0;
  const isolated = status === 'single' && hasAnyChild ? Boolean(inputObj.isolated) : false;
  const invalidity = Boolean(inputObj.invalidity);
  return { schemaVersion: 1, income, status, children, sharedChildren, isolated, invalidity };
}

function computeBareme(quotient) {
  const q = Math.max(0, Number(quotient) || 0);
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

function evaluateStrictRaw(rawInput = {}, options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const lang = options.lang === 'en' ? 'en' : 'fr';
  const dateCtx = CK.resolveUiEvaluationDate(DESCRIPTOR, rawInput.evaluationDate, now);
  if (dateCtx.status === 'notApplicable') {
    return {
      evalRes: {
        status: 'notApplicable',
        errorField: 'evaluationDate',
        reason: dateCtx.reason,
        actionsAllowed: false,
        ruleSetId: null,
        evaluationDate: dateCtx.evaluationDate,
        evaluationDateSource: dateCtx.source,
        reviewNotice: { due: Boolean(dateCtx.reviewDue), localDate: dateCtx.localDate },
        outputs: {},
        snapshot: null
      },
      dateCtx
    };
  }
  const incCheck = parseIncomeStrict(rawInput.income, lang);
  const evalRes = kitEngine.evaluate({
    income: incCheck.ok ? String(incCheck.value) : '__INVALID_INCOME__',
    status: ['single', 'couple', 'widowed'].includes(rawInput.status) ? rawInput.status : DEFAULT_STATE.status,
    children: rawInput.children !== undefined ? String(rawInput.children) : String(DEFAULT_STATE.children),
    sharedChildren: rawInput.sharedChildren !== undefined ? String(rawInput.sharedChildren) : String(DEFAULT_STATE.sharedChildren),
    isolated: Boolean(rawInput.isolated),
    invalidity: Boolean(rawInput.invalidity)
  }, {
    evaluationDate: dateCtx.evaluationDate,
    now
  });
  return { evalRes, dateCtx };
}

function projectSnapshotToResult(sanitizedState, snapshot, dateCtx) {
  const out = snapshot.outputs;
  const totalQ = CK.toSafeIntegerOrThrow(out.totalQuarters);
  const refQ = CK.toSafeIntegerOrThrow(out.refQuarters);
  const extraQ = CK.toSafeIntegerOrThrow(out.extraQuarters);
  const totalParts = totalQ / 4;
  const refParts = refQ / 4;
  const extraParts = extraQ / 4;
  const netTax = CK.toSafeIntegerOrThrow(out.netTaxEur);
  const effectiveRate = sanitizedState.income > 0 ? (netTax / sanitizedState.income) * 100 : 0;
  const baremeTmi = CK.toSafeIntegerOrThrow(out.baremeTmiPct) / 100;
  const effectiveTmi = CK.toSafeIntegerOrThrow(out.effectiveTmiPct) / 100;

  const slices = (out.bracketSlices || []).map(sl => {
    const min = CK.toSafeIntegerOrThrow(sl.from);
    const max = sl.upTo === null ? Infinity : CK.toSafeIntegerOrThrow(sl.upTo);
    const rate = CK.toSafeIntegerOrThrow(sl.rateNum) / 100;
    const scaledTaxable = CK.toSafeIntegerOrThrow(sl.taxable);
    const unroundedNum = sl.unroundedNum;
    const base = scaledTaxable / totalQ;
    const householdTax = Number(unroundedNum) / 400;
    const householdTaxEur = CK.toSafeIntegerOrThrow(CK.divRoundBigInt(unroundedNum, 400n, 'HALF_UP'));
    const taxPerPart = householdTax / totalParts;
    return {
      min,
      max,
      rate,
      base,
      taxPerPart,
      householdTax,
      householdTaxEur
    };
  });

  return {
    state: sanitizedState,
    status: 'ok',
    actionsAllowed: true,
    snapshot,
    dateCtx,
    refParts,
    totalParts,
    extraParts,
    quotient: sanitizedState.income / totalParts,
    quotientEur: CK.toSafeIntegerOrThrow(out.quotientEur),
    baseTax: CK.toSafeIntegerOrThrow(out.baseTaxEur),
    unplafTax: CK.toSafeIntegerOrThrow(out.unplafTaxEur),
    maxAdvantage: CK.toSafeIntegerOrThrow(out.maxAdvantageEur),
    isCapped: Boolean(out.isCapped),
    plafondImpact: CK.toSafeIntegerOrThrow(out.plafondImpactEur),
    qfSavings: CK.toSafeIntegerOrThrow(out.qfSavingsEur),
    decote: CK.toSafeIntegerOrThrow(out.decoteEur),
    netTax,
    belowCollectionThreshold: Boolean(out.belowCollectionThreshold),
    effectiveRate,
    baremeTmi,
    effectiveTmi,
    slices
  };
}

function computeQuotientFamilial(input = {}, options = {}) {
  const s = sanitizeState(input);
  const hasExplicitDateOrClock = input?.evaluationDate !== undefined || options.evaluationDate !== undefined || options.now !== undefined;
  const { evalRes, dateCtx } = evaluateStrictRaw({
    ...s,
    income: String(s.income),
    evaluationDate: input?.evaluationDate ?? options.evaluationDate ?? (hasExplicitDateOrClock ? undefined : DESCRIPTOR.LAW_META.effectiveFrom)
  }, {
    now: options.now,
    lang: 'fr'
  });
  if (!evalRes.actionsAllowed || !evalRes.snapshot) {
    return {
      state: s,
      status: evalRes.status,
      reason: evalRes.reason,
      actionsAllowed: false,
      snapshot: null,
      dateCtx
    };
  }
  return projectSnapshotToResult(s, evalRes.snapshot, dateCtx);
}

return Object.freeze({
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
});
})();

if (typeof module !== 'undefined') {
  module.exports = QFCalc;
}
