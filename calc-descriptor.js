'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "fr-quotient-familial",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "D"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "FR",
    "jurisdiction": "FR-National",
    "taxYear": "2026 (revenus 2025)",
    "effectiveFrom": "2026-02-21",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2026-12-31",
    "authority": "Légifrance – CGI art. 197",
    "officialUrl": "https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053542636/2026-08-26",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Paris",
    "sources": [
      "Code général des impôts (CGI) art. 193, 194, 195 et 197 — Barème 2026 sur les revenus de 2025",
      "CGI art. 1649 undecies, 1657 et 1724 — Arrondi à l'euro le plus proche (0,50 € compté pour 1) et seuil de recouvrement de 61 €"
    ],
    "exclusions": [
      "N'inclut pas les réductions/crédits d'impôt, la CEHR ni la régularisation du prélèvement à la source"
    ],
    "assumptions": [
      "Revenu net imposable annuel du foyer en euros entiers après abattement de 10 % ou frais réels"
    ]
  },
  "ruleSets": [
    {
      "id": "fr-ir-2026-rev2025",
      "from": "2026-02-21",
      "toExclusive": "2027-01-01",
      "paramsRef": "fr2026"
    }
  ],
  "format": {
    "currency": "EUR",
    "moneyDigits": 0,
    "decimal": ",",
    "group": ".",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "income",
      "type": "money",
      "min": "0",
      "max": "50000000",
      "default": "65000",
      "allowGrouping": false,
      "allowSpaceGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "status",
      "type": "enum",
      "options": [
        "single",
        "couple",
        "widowed"
      ],
      "default": "couple",
      "privacy": "public",
      "required": true
    },
    {
      "id": "children",
      "type": "integer",
      "min": "0",
      "max": "12",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "sharedChildren",
      "type": "integer",
      "min": "0",
      "max": "12",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "isolated",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "invalidity",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "couple-default-65k",
      "kind": "synthetic",
      "values": {
        "income": "65000",
        "status": "couple",
        "children": "0",
        "sharedChildren": "0",
        "isolated": false,
        "invalidity": false
      }
    },
    {
      "id": "couple-2kids-capped-120k",
      "kind": "synthetic",
      "values": {
        "income": "120000",
        "status": "couple",
        "children": "2",
        "sharedChildren": "0",
        "isolated": false,
        "invalidity": false
      }
    }
  ],
  "params": {
    "fr2026": {
      "maxIncomeEur": "50000000",
      "maxChildren": "12",
      "collectionThresholdEur": "61",
      "baremeTiers": [
        {
          "upTo": "11600",
          "rateNum": "0"
        },
        {
          "upTo": "29579",
          "rateNum": "11"
        },
        {
          "upTo": "84577",
          "rateNum": "30"
        },
        {
          "upTo": "181917",
          "rateNum": "41"
        },
        {
          "upTo": null,
          "rateNum": "45"
        }
      ],
      "halfPartCapEur": "1807",
      "caseTFirstChildEur": "4262",
      "caseTFirstSharedEur": "2131",
      "widowBonusEur": "2011",
      "invalidityBonusEur": "1801",
      "decoteSingleThresholdEur": "1982",
      "decoteSingleBaseEur": "897",
      "decoteCoupleThresholdEur": "3277",
      "decoteCoupleBaseEur": "1483",
      "quarterPartCap400": "361400",
      "caseTFirstChildCap400": "1704800",
      "caseTFirstSharedCap400": "852400",
      "widowBonusCap400": "804400",
      "invalidityTotalCap400": "1443200",
      "decoteSingleThreshold400": "792800",
      "decoteSingleBase4M": "3588000000",
      "decoteCoupleThreshold400": "1310800",
      "decoteCoupleBase4M": "5932000000",
      "decoteRateBps": "4525",
      "capTieOffset400": "200"
    }
  },
  "nodes": [
    {
      "id": "checkedIncome",
      "op": "round.clamp",
      "args": [
        "$in.income"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxIncomeEur"
    },
    {
      "id": "checkedChildren",
      "op": "round.clamp",
      "args": [
        "$in.children"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxChildren"
    },
    {
      "id": "checkedShared",
      "op": "round.clamp",
      "args": [
        "$in.sharedChildren"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxChildren"
    },
    {
      "id": "totalKids",
      "op": "math.add",
      "args": [
        "$n.checkedChildren",
        "$n.checkedShared"
      ]
    },
    {
      "id": "hasAnyChild",
      "op": "logic.gt",
      "args": [
        "$n.totalKids",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hasExclusiveChild",
      "op": "logic.gt",
      "args": [
        "$n.checkedChildren",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isSingle",
      "op": "logic.eq",
      "args": [
        "$in.status",
        {
          "literal": "single"
        }
      ]
    },
    {
      "id": "isCouple",
      "op": "logic.eq",
      "args": [
        "$in.status",
        {
          "literal": "couple"
        }
      ]
    },
    {
      "id": "isWidowed",
      "op": "logic.eq",
      "args": [
        "$in.status",
        {
          "literal": "widowed"
        }
      ]
    },
    {
      "id": "effectiveIsolated",
      "op": "logic.and",
      "args": [
        "$n.isSingle",
        "$n.hasAnyChild",
        "$in.isolated"
      ]
    },
    {
      "id": "widowWithChild",
      "op": "logic.and",
      "args": [
        "$n.isWidowed",
        "$n.hasAnyChild"
      ]
    },
    {
      "id": "refQuarters",
      "op": "logic.if",
      "args": [
        "$n.isCouple",
        {
          "int": "8"
        },
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "widowChildQuarters",
      "op": "logic.if",
      "args": [
        "$n.widowWithChild",
        {
          "int": "4"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "baseQuarters",
      "op": "math.add",
      "args": [
        "$n.refQuarters",
        "$n.widowChildQuarters"
      ]
    },
    {
      "id": "isZeroExcl",
      "op": "logic.eq",
      "args": [
        "$n.checkedChildren",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isOneExcl",
      "op": "logic.eq",
      "args": [
        "$n.checkedChildren",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "fourTimesExcl",
      "op": "math.mul",
      "args": [
        "$n.checkedChildren",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "multiExclQuarters",
      "op": "math.sub",
      "args": [
        "$n.fourTimesExcl",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "nonZeroExclQuarters",
      "op": "logic.if",
      "args": [
        "$n.isOneExcl",
        {
          "int": "2"
        },
        "$n.multiExclQuarters"
      ]
    },
    {
      "id": "exclChildQuarters",
      "op": "logic.if",
      "args": [
        "$n.isZeroExcl",
        {
          "int": "0"
        },
        "$n.nonZeroExclQuarters"
      ]
    },
    {
      "id": "twoMinusExcl",
      "op": "math.sub",
      "args": [
        {
          "int": "2"
        },
        "$n.checkedChildren"
      ]
    },
    {
      "id": "lowRankSlots",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.twoMinusExcl"
      ]
    },
    {
      "id": "sharedLowRank",
      "op": "math.min",
      "args": [
        "$n.checkedShared",
        "$n.lowRankSlots"
      ]
    },
    {
      "id": "twoTimesShared",
      "op": "math.mul",
      "args": [
        "$n.checkedShared",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "sharedChildQuarters",
      "op": "math.sub",
      "args": [
        "$n.twoTimesShared",
        "$n.sharedLowRank"
      ]
    },
    {
      "id": "childQuarters",
      "op": "math.add",
      "args": [
        "$n.exclChildQuarters",
        "$n.sharedChildQuarters"
      ]
    },
    {
      "id": "caseTSharedCount",
      "op": "math.min",
      "args": [
        "$n.checkedShared",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "caseTWhenActive",
      "op": "logic.if",
      "args": [
        "$n.hasExclusiveChild",
        {
          "int": "2"
        },
        "$n.caseTSharedCount"
      ]
    },
    {
      "id": "caseTBonusQuarters",
      "op": "logic.if",
      "args": [
        "$n.effectiveIsolated",
        "$n.caseTWhenActive",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "invalidityQuarters",
      "op": "logic.if",
      "args": [
        "$in.invalidity",
        {
          "int": "2"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "partsSub1",
      "op": "math.add",
      "args": [
        "$n.baseQuarters",
        "$n.childQuarters"
      ]
    },
    {
      "id": "partsSub2",
      "op": "math.add",
      "args": [
        "$n.partsSub1",
        "$n.caseTBonusQuarters"
      ]
    },
    {
      "id": "totalQuarters",
      "op": "math.add",
      "args": [
        "$n.partsSub2",
        "$n.invalidityQuarters"
      ]
    },
    {
      "id": "extraQuarters",
      "op": "math.sub",
      "args": [
        "$n.totalQuarters",
        "$n.refQuarters"
      ]
    },
    {
      "id": "hasExtraParts",
      "op": "logic.gt",
      "args": [
        "$n.extraQuarters",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalPartsCent",
      "op": "math.mul",
      "args": [
        "$n.totalQuarters",
        {
          "int": "25"
        }
      ]
    },
    {
      "id": "refPartsCent",
      "op": "math.mul",
      "args": [
        "$n.refQuarters",
        {
          "int": "25"
        }
      ]
    },
    {
      "id": "extraPartsCent",
      "op": "math.mul",
      "args": [
        "$n.extraQuarters",
        {
          "int": "25"
        }
      ]
    },
    {
      "id": "remQuartersExclCaseT",
      "op": "math.sub",
      "args": [
        "$n.childQuarters",
        {
          "int": "2"
        }
      ]
    },
    {
      "id": "remAdvExclCaseT400",
      "op": "math.mul",
      "args": [
        "$n.remQuartersExclCaseT",
        "$p.quarterPartCap400"
      ]
    },
    {
      "id": "caseTExclAdv400",
      "op": "math.add",
      "args": [
        "$p.caseTFirstChildCap400",
        "$n.remAdvExclCaseT400"
      ]
    },
    {
      "id": "remQuartersSharedCaseT",
      "op": "math.sub",
      "args": [
        "$n.childQuarters",
        "$n.caseTSharedCount"
      ]
    },
    {
      "id": "firstTwoSharedCap400",
      "op": "math.mul",
      "args": [
        "$n.caseTSharedCount",
        "$p.caseTFirstSharedCap400"
      ]
    },
    {
      "id": "remAdvSharedCaseT400",
      "op": "math.mul",
      "args": [
        "$n.remQuartersSharedCaseT",
        "$p.quarterPartCap400"
      ]
    },
    {
      "id": "caseTSharedAdv400",
      "op": "math.add",
      "args": [
        "$n.firstTwoSharedCap400",
        "$n.remAdvSharedCaseT400"
      ]
    },
    {
      "id": "caseTFamilyAdv400",
      "op": "logic.if",
      "args": [
        "$n.hasExclusiveChild",
        "$n.caseTExclAdv400",
        "$n.caseTSharedAdv400"
      ]
    },
    {
      "id": "widowTotalChildQuarters",
      "op": "math.add",
      "args": [
        "$n.widowChildQuarters",
        "$n.childQuarters"
      ]
    },
    {
      "id": "widowChildBaseAdv400",
      "op": "math.mul",
      "args": [
        "$n.widowTotalChildQuarters",
        "$p.quarterPartCap400"
      ]
    },
    {
      "id": "widowFamilyAdv400",
      "op": "math.add",
      "args": [
        "$n.widowChildBaseAdv400",
        "$p.widowBonusCap400"
      ]
    },
    {
      "id": "standardFamilyAdv400",
      "op": "math.mul",
      "args": [
        "$n.childQuarters",
        "$p.quarterPartCap400"
      ]
    },
    {
      "id": "nonCaseTFamilyAdv400",
      "op": "logic.if",
      "args": [
        "$n.widowWithChild",
        "$n.widowFamilyAdv400",
        "$n.standardFamilyAdv400"
      ]
    },
    {
      "id": "familyAdv400",
      "op": "logic.if",
      "args": [
        "$n.effectiveIsolated",
        "$n.caseTFamilyAdv400",
        "$n.nonCaseTFamilyAdv400"
      ]
    },
    {
      "id": "invAdv400",
      "op": "logic.if",
      "args": [
        "$in.invalidity",
        "$p.invalidityTotalCap400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "maxAdvantage400",
      "op": "math.add",
      "args": [
        "$n.familyAdv400",
        "$n.invAdv400"
      ]
    },
    {
      "id": "fourIncome",
      "op": "math.mul",
      "args": [
        "$n.checkedIncome",
        {
          "int": "4"
        }
      ]
    },
    {
      "id": "quotientEur",
      "op": "math.divRound",
      "args": [
        "$n.fourIncome",
        "$n.totalQuarters"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "realBareme",
      "op": "tier.progressive",
      "args": [
        "$n.fourIncome",
        "$p.baremeTiers"
      ],
      "thresholdScale": "$n.totalQuarters",
      "rateDenominator": 1,
      "roundAt": "total"
    },
    {
      "id": "refBareme",
      "op": "tier.progressive",
      "args": [
        "$n.fourIncome",
        "$p.baremeTiers"
      ],
      "thresholdScale": "$n.refQuarters",
      "rateDenominator": 1,
      "roundAt": "total"
    },
    {
      "id": "rawCappedFloor400",
      "op": "math.sub",
      "args": [
        "$n.refBareme",
        "$n.maxAdvantage400"
      ]
    },
    {
      "id": "cappedFloor400",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawCappedFloor400"
      ]
    },
    {
      "id": "capCompareLimit400",
      "op": "math.sub",
      "args": [
        "$n.cappedFloor400",
        "$p.capTieOffset400"
      ]
    },
    {
      "id": "belowCapFloor",
      "op": "logic.lt",
      "args": [
        "$n.realBareme",
        "$n.capCompareLimit400"
      ]
    },
    {
      "id": "isCapped",
      "op": "logic.and",
      "args": [
        "$n.hasExtraParts",
        "$n.belowCapFloor"
      ]
    },
    {
      "id": "taxAfterPlaf400",
      "op": "logic.if",
      "args": [
        "$n.isCapped",
        "$n.cappedFloor400",
        "$n.realBareme"
      ]
    },
    {
      "id": "rawPlafImpact400",
      "op": "math.sub",
      "args": [
        "$n.taxAfterPlaf400",
        "$n.realBareme"
      ]
    },
    {
      "id": "activePlafImpact400",
      "op": "logic.if",
      "args": [
        "$n.isCapped",
        "$n.rawPlafImpact400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "plafondImpactEur",
      "op": "math.divRound",
      "args": [
        "$n.activePlafImpact400",
        {
          "int": "400"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rawQfSavings400",
      "op": "math.sub",
      "args": [
        "$n.refBareme",
        "$n.taxAfterPlaf400"
      ]
    },
    {
      "id": "posQfSavings400",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawQfSavings400"
      ]
    },
    {
      "id": "qfSavingsEur",
      "op": "math.divRound",
      "args": [
        "$n.posQfSavings400",
        {
          "int": "400"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "decoteThreshold400",
      "op": "logic.if",
      "args": [
        "$n.isCouple",
        "$p.decoteCoupleThreshold400",
        "$p.decoteSingleThreshold400"
      ]
    },
    {
      "id": "decoteBase4M",
      "op": "logic.if",
      "args": [
        "$n.isCouple",
        "$p.decoteCoupleBase4M",
        "$p.decoteSingleBase4M"
      ]
    },
    {
      "id": "taxAfterPlafPos",
      "op": "logic.gt",
      "args": [
        "$n.taxAfterPlaf400",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "taxBelowDecoteThresh",
      "op": "logic.lt",
      "args": [
        "$n.taxAfterPlaf400",
        "$n.decoteThreshold400"
      ]
    },
    {
      "id": "eligibleDecote",
      "op": "logic.and",
      "args": [
        "$n.taxAfterPlafPos",
        "$n.taxBelowDecoteThresh"
      ]
    },
    {
      "id": "taxAfterPlaf4M",
      "op": "math.mul",
      "args": [
        "$n.taxAfterPlaf400",
        {
          "int": "10000"
        }
      ]
    },
    {
      "id": "decoteDeduction4M",
      "op": "math.mul",
      "args": [
        "$n.taxAfterPlaf400",
        "$p.decoteRateBps"
      ]
    },
    {
      "id": "rawDecote4M",
      "op": "math.sub",
      "args": [
        "$n.decoteBase4M",
        "$n.decoteDeduction4M"
      ]
    },
    {
      "id": "posDecote4M",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawDecote4M"
      ]
    },
    {
      "id": "clampedDecote4M",
      "op": "math.min",
      "args": [
        "$n.taxAfterPlaf4M",
        "$n.posDecote4M"
      ]
    },
    {
      "id": "decote4M",
      "op": "logic.if",
      "args": [
        "$n.eligibleDecote",
        "$n.clampedDecote4M",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "netTax4M",
      "op": "math.sub",
      "args": [
        "$n.taxAfterPlaf4M",
        "$n.decote4M"
      ]
    },
    {
      "id": "netTaxEur",
      "op": "math.divRound",
      "args": [
        "$n.netTax4M",
        {
          "int": "4000000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "decoteEur",
      "op": "math.divRound",
      "args": [
        "$n.decote4M",
        {
          "int": "4000000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "baseTaxEur",
      "op": "math.divRound",
      "args": [
        "$n.refBareme",
        {
          "int": "400"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "unplafTaxEur",
      "op": "math.divRound",
      "args": [
        "$n.realBareme",
        {
          "int": "400"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "maxAdvantageEur",
      "op": "math.divRound",
      "args": [
        "$n.maxAdvantage400",
        {
          "int": "400"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "effectiveTmiPct",
      "op": "logic.if",
      "args": [
        "$n.isCapped",
        "$n.refBareme.marginalRateNum",
        "$n.realBareme.marginalRateNum"
      ]
    },
    {
      "id": "netTaxPositive",
      "op": "logic.gt",
      "args": [
        "$n.netTaxEur",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "netTaxBelow61",
      "op": "logic.lt",
      "args": [
        "$n.netTaxEur",
        "$p.collectionThresholdEur"
      ]
    },
    {
      "id": "belowCollectionThreshold",
      "op": "logic.and",
      "args": [
        "$n.netTaxPositive",
        "$n.netTaxBelow61"
      ]
    }
  ],
  "outputs": [
    {
      "id": "checkedIncome",
      "ref": "$n.checkedIncome",
      "type": "money"
    },
    {
      "id": "effectiveIsolated",
      "ref": "$n.effectiveIsolated",
      "type": "boolean"
    },
    {
      "id": "totalQuarters",
      "ref": "$n.totalQuarters",
      "type": "integer"
    },
    {
      "id": "refQuarters",
      "ref": "$n.refQuarters",
      "type": "integer"
    },
    {
      "id": "extraQuarters",
      "ref": "$n.extraQuarters",
      "type": "integer"
    },
    {
      "id": "totalPartsCent",
      "ref": "$n.totalPartsCent",
      "type": "decimal",
      "scale": 2,
      "unit": "parts"
    },
    {
      "id": "refPartsCent",
      "ref": "$n.refPartsCent",
      "type": "decimal",
      "scale": 2,
      "unit": "parts"
    },
    {
      "id": "extraPartsCent",
      "ref": "$n.extraPartsCent",
      "type": "decimal",
      "scale": 2,
      "unit": "parts"
    },
    {
      "id": "quotientEur",
      "ref": "$n.quotientEur",
      "type": "money"
    },
    {
      "id": "baseTaxEur",
      "ref": "$n.baseTaxEur",
      "type": "money"
    },
    {
      "id": "unplafTaxEur",
      "ref": "$n.unplafTaxEur",
      "type": "money"
    },
    {
      "id": "maxAdvantageEur",
      "ref": "$n.maxAdvantageEur",
      "type": "money"
    },
    {
      "id": "isCapped",
      "ref": "$n.isCapped",
      "type": "boolean"
    },
    {
      "id": "plafondImpactEur",
      "ref": "$n.plafondImpactEur",
      "type": "money"
    },
    {
      "id": "qfSavingsEur",
      "ref": "$n.qfSavingsEur",
      "type": "money"
    },
    {
      "id": "decoteEur",
      "ref": "$n.decoteEur",
      "type": "money"
    },
    {
      "id": "netTaxEur",
      "ref": "$n.netTaxEur",
      "type": "money"
    },
    {
      "id": "baremeTmiPct",
      "ref": "$n.realBareme.marginalRateNum",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "effectiveTmiPct",
      "ref": "$n.effectiveTmiPct",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "belowCollectionThreshold",
      "ref": "$n.belowCollectionThreshold",
      "type": "boolean"
    },
    {
      "id": "bracketSlices",
      "ref": "$n.realBareme.breakdown",
      "type": "breakdown"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "totalPartsCent",
          "netTaxEur",
          "baremeTmiPct",
          "qfSavingsEur"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "FR-QF-SINGLE-30K-NO-DECOTE",
      "FR-QF-COUPLE-2KIDS-120K-PLAFONNE",
      "FR-QF-CASE-T-1EXCL-80K-CAPPED",
      "FR-QF-CASE-T-1SHARED-70K-CAPPED",
      "FR-QF-CASE-T-2SHARED-100K-CGI194",
      "FR-QF-CASE-T-3SHARED-120K-CGI197",
      "FR-QF-CASE-T-MIXED-1EXCL-1SHARED-90K",
      "FR-QF-MIXED-CUSTODY-2P75-55K",
      "FR-QF-LOW-INCOME-DECOTE-20K",
      "FR-QF-WIDOWED-1KID-100K",
      "FR-QF-EXACT-HALF-EURO-84578"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
