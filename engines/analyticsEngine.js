// src/engines/analyticsEngine.js

import {
  differenceInDays,
  parseISO,
  getMonth,
  getQuarter,
  getYear,
} from 'date-fns';

function isEmpty(v) {
  return v === null || v === undefined || String(v).trim() === '';
}

function safeStr(v) {
  return isEmpty(v) ? '' : String(v).trim();
}

function parseDate(v) {
  if (!v) return null;

  try {
    const d = typeof v === 'string' ? parseISO(v) : new Date(v);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

function daysBetween(a, b) {
  const da = parseDate(a);
  const db = parseDate(b);

  if (!da || !db) return null;

  return differenceInDays(da, db);
}

function avg(arr) {
  const vals = arr.filter(v => v !== null && !isNaN(v));

  return vals.length
    ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
    : null;
}

function computeProjectDistribution(matSouthRows, manicalandRows) {
  const byProvince = {};

  function addRows(rows, province) {
    (rows || []).forEach(row => {
      const district = safeStr(row.District || row.Location_District);
      const type = safeStr(row.Project_Type);

      if (!byProvince[province]) {
        byProvince[province] = {
          total: 0,
          byDistrict: {},
          byType: {},
        };
      }

      byProvince[province].total++;

      if (district) {
        if (!byProvince[province].byDistrict[district]) {
          byProvince[province].byDistrict[district] = {
            total: 0,
            byType: {},
          };
        }

        byProvince[province].byDistrict[district].total++;

        if (type) {
          byProvince[province].byDistrict[district].byType[type] =
            (byProvince[province].byDistrict[district].byType[type] || 0) + 1;
        }
      }

      if (type) {
        byProvince[province].byType[type] =
          (byProvince[province].byType[type] || 0) + 1;
      }
    });
  }

  if (matSouthRows) addRows(matSouthRows, 'Matabeleland South');
  if (manicalandRows) addRows(manicalandRows, 'Manicaland');

  return byProvince;
}

function computeDocumentTypeDistribution(reviewRows) {
  const counts = {
    'EIA/ESIA': 0,
    'EMP/ESMP': 0,
    Addendum: 0,
    Resubmission: 0,
    Other: 0,
  };

  (reviewRows || []).forEach(row => {
    const type = safeStr(row.Type_of_Document).toLowerCase();

    let key;
    if (type.includes('eia') || type.includes('esia')) {
      key = 'EIA/ESIA';
    } else if (type.includes('emp') || type.includes('esmp')) {
      key = 'EMP/ESMP';
    } else if (type.includes('addendum')) {
      key = 'Addendum';
    } else if (type.includes('resubmit')) {
      key = 'Resubmission';
    } else {
      key = 'Other';
    }

    counts[key]++;
  });

  return { counts };
}

function computeConsultancyPerformance(reviewRows) {
  const perf = {};

  (reviewRows || []).forEach(row => {
    const consultant = safeStr(row.Name_of_Consultant) || 'Unknown';

    if (!perf[consultant]) {
      perf[consultant] = {
        name: consultant,
        total: 0,
        rejectedEIA: 0,
        rejectedEMP: 0,
        resubmission: 0,
        addendum: 0,
      };
    }

    perf[consultant].total++;

    const docType = safeStr(row.Type_of_Document).toLowerCase();

    const status = safeStr(
      row.EIA_Acceptance_should_be_granted ||
        row.HQ_Remarks ||
        row.Provincial_Remarks ||
        ''
    ).toLowerCase();

    const isRejected =
      status.includes('deny') ||
      status.includes('reject') ||
      status.includes('not approved');

    if (isRejected) {
      if (docType.includes('eia') || docType.includes('esia')) {
        perf[consultant].rejectedEIA++;
      } else if (docType.includes('emp') || docType.includes('esmp')) {
        perf[consultant].rejectedEMP++;
      }
    }

    if (docType.includes('resubmit') || status.includes('resubmit')) {
      perf[consultant].resubmissions++;
    }

    if (docType.includes('addendum')) {
      perf[consultant].addendum++;
    }
  });

  // Fix 7 — best compliance first (lowest combined issues), then by total submissions
  return Object.values(perf)
    .map(p => ({
      ...p,
      combined:
        p.rejectedEIA +
        p.rejectedEMP +
        p.resubmission +
        p.addendum,
    }))
    .sort((a, b) => a.combined - b.combined || b.total - a.total);
}

function computeSignatureCompliance(reviewRows, thresholdDays = 21) {
  const result = {
    districtOfficer: {
      total: 0,
      signed: 0,
      withinThreshold: 0,
      blank: 0,
      byDistrict: {},
    },
    provincialOfficer: {
      total: 0,
      signed: 0,
      withinThreshold: 0,
      blank: 0,
      byDistrict: {},
    },
    pem: {
      total: 0,
      signed: 0,
      withinThreshold: 0,
      blank: 0,
      byDistrict: {},
    },
  };

  (reviewRows || []).forEach(row => {
    const district = safeStr(row.District) || 'Unknown';
    const eiaDate = row.EIA_Date;

    function checkSig(store, sigField, dateField) {
      store.total++;

      if (!store.byDistrict[district]) {
        store.byDistrict[district] = {
          total: 0,
          signed: 0,
          withinThreshold: 0,
          blank: 0,
        };
      }

      store.byDistrict[district].total++;

      const sig = safeStr(row[sigField]);
      const sigDate = row[dateField];

      if (isEmpty(sig) && isEmpty(sigDate)) {
        store.blank++;
        store.byDistrict[district].blank++;
        return;
      }

      store.signed++;
      store.byDistrict[district].signed++;

      const days = daysBetween(eiaDate, sigDate);

      if (days !== null && days <= thresholdDays) {
        store.withinThreshold++;
        store.byDistrict[district].withinThreshold++;
      }
    }

    checkSig(
      result.districtOfficer,
      'District_Office_Review',
      'Date_of_District_Office_Review'
    );

    checkSig(
      result.provincialOfficer,
      'Provincial_Office_Review',
      'Date_of_Provincial_Office_Review'
    );

    checkSig(
      result.pem,
      'PEM_Signature',
      'Date_PEM_Signed'
    );
  });

  return result;
}

function computeProcessingTimes(
  matSouthRows,
  manicalandRows,
  reviewRows
) {
  const matSouthTimes = [];
  const manicalandTimes = [];
  const arrivalTimes = [];

  (matSouthRows || []).forEach(row => {
    matSouthTimes.push({
      projectNumber: safeStr(row.Project_Number),
      endToEnd: daysBetween(
        row.Date_Submitted,
        row.Date_Certificate_was_Issued
      ),
      toHQ: daysBetween(
        row.Date_Submitted,
        row.Date_Sent_to_HQ
      ),
    });
  });

  (manicalandRows || []).forEach(row => {
    manicalandTimes.push({
      projectNumber: safeStr(row.Project_Number),
      reviewTurnaround: daysBetween(
        row.Date_Recorded_in_Manicaland,
        row.Date_of_Review
      ),
      commentDispatch: daysBetween(
        row.Date_of_Review,
        row.Date_the_Comment_was_sent_to_Head_Office
      ),
    });
  });

  (reviewRows || []).forEach(row => {
    arrivalTimes.push({
      projectNumber: safeStr(row.Project_Number),
      arrival: daysBetween(
        row.Date_Received_at_Province,
        row.Date_Received_at_Head_Office
      ),
    });
  });

  return {
    matSouth: {
      records: matSouthTimes,
      avgEndToEnd: avg(matSouthTimes.map(r => r.endToEnd)),
      avgToHQ: avg(matSouthTimes.map(r => r.toHQ)),
    },
    manicaland: {
      records: manicalandTimes,
      avgReviewTurnaround: avg(
        manicalandTimes.map(r => r.reviewTurnaround)
      ),
      avgCommentDispatch: avg(
        manicalandTimes.map(r => r.commentDispatch)
      ),
    },
    arrival: {
      records: arrivalTimes,
      avgArrival: avg(arrivalTimes.map(r => r.arrival)),
    },
  };
}

function computeTrends(reviewRows, matSouthRows, manicalandRows) {
  const monthly = {};
  const quarterly = {};
  const yearly = {};

  function getKeys(dateStr) {
    const d = parseDate(dateStr);

    if (!d) return null;

    const y = getYear(d);
    const m = getMonth(d) + 1;
    const q = getQuarter(d);

    return {
      monthly:   `${y}-${String(m).padStart(2, '0')}`,
      quarterly: `${y}-Q${q}`,
      yearly:    `${y}`,
    };
  }

  // Fix 8 — added processingDaysTotal/Count and toHQDaysTotal/Count
  function ensureKey(store, key) {
    if (!store[key]) {
      store[key] = {
        period:               key,
        submissions:          0,
        approvals:            0,
        rejections:           0,
        resubmissions:        0,
        addenda:              0,
        revenueZIG:           0,
        revenueUSD:           0,
        certificates:         0,
        processingDaysTotal:  0,
        processingDaysCount:  0,
        toHQDaysTotal:        0,
        toHQDaysCount:        0,
      };
    }
  }

  function addRow(row, dateField) {
    const keys = getKeys(row[dateField]);

    if (!keys) return;

    const docType = safeStr(row.Type_of_Document || '').toLowerCase();

    const status = safeStr(
      row.EIA_Acceptance_should_be_granted ||
        row.HQ_Remarks ||
        row.Provincial_Remarks ||
        row.EIA_Status ||
        ''
    ).toLowerCase();

    const isApproved =
      status.includes('grant') ||
      status.includes('accept') ||
      status.includes('approved');

    const isRejected =
      status.includes('deny') ||
      status.includes('reject') ||
      status.includes('not approved');

    const currency = safeStr(row.Currency).toLowerCase();
    const amount   = parseFloat(row.Amount_Paid) || 0;

    const hasCert = !isEmpty(
      row.Certificate_Number || row.EIA_Licence_Number || ''
    );

    // Fix 8 — compute processing times for this row
    const endToEnd = daysBetween(row.Date_Submitted, row.Date_Certificate_was_Issued);
    const toHQ     = daysBetween(row.Date_Submitted, row.Date_Sent_to_HQ);

    [keys.monthly, keys.quarterly, keys.yearly].forEach((k, i) => {
      const store = [monthly, quarterly, yearly][i];

      ensureKey(store, k);

      store[k].submissions++;

      if (isApproved) store[k].approvals++;
      if (isRejected) store[k].rejections++;

      if (docType.includes('resubmit') || status.includes('resubmit')) {
        store[k].resubmissions++;
      }

      if (docType.includes('addendum')) {
        store[k].addenda++;
      }

      if (amount > 0) {
        if (currency.includes('usd')) {
          store[k].revenueUSD += amount;
        } else {
          store[k].revenueZIG += amount;
        }
      }

      if (hasCert) {
        store[k].certificates++;
      }

      // Fix 8 — accumulate processing time totals per period
      if (endToEnd !== null) {
        store[k].processingDaysTotal += endToEnd;
        store[k].processingDaysCount++;
      }
      if (toHQ !== null) {
        store[k].toHQDaysTotal += toHQ;
        store[k].toHQDaysCount++;
      }
    });
  }

  (reviewRows    || []).forEach(r => addRow(r, 'EIA_Date'));
  (matSouthRows  || []).forEach(r => addRow(r, 'Date_Submitted'));
  (manicalandRows|| []).forEach(r => addRow(r, 'Date_Recorded_in_Manicaland'));

  // Fix 8 — derive avgProcessingDays and avgToHQDays on each period after sorting
  const sort = obj =>
    Object.values(obj)
      .sort((a, b) => a.period.localeCompare(b.period))
      .map(r => ({
        ...r,
        avgProcessingDays: r.processingDaysCount > 0
          ? Math.round(r.processingDaysTotal / r.processingDaysCount)
          : null,
        avgToHQDays: r.toHQDaysCount > 0
          ? Math.round(r.toHQDaysTotal / r.toHQDaysCount)
          : null,
      }));

  return {
    monthly:   sort(monthly),
    quarterly: sort(quarterly),
    yearly:    sort(yearly),
  };
}

function computeFinancialSummary(
  reviewRows,
  matSouthRows,
  manicalandRows
) {
  let totalZIG = 0;
  let totalUSD = 0;
  let totalInvoicedZIG = 0;
  let totalInvoicedUSD = 0;

  [
    ...(reviewRows    || []),
    ...(matSouthRows  || []),
    ...(manicalandRows|| []),
  ].forEach(row => {
    const currency = safeStr(row.Currency).toLowerCase();
    const paid     = parseFloat(row.Amount_Paid)     || 0;
    const invoiced = parseFloat(row.Amount_Invoiced) || 0;

    if (currency.includes('usd')) {
      totalUSD         += paid;
      totalInvoicedUSD += invoiced;
    } else {
      totalZIG         += paid;
      totalInvoicedZIG += invoiced;
    }
  });

  return {
    totalZIG:         Math.round(totalZIG         * 100) / 100,
    totalUSD:         Math.round(totalUSD         * 100) / 100,
    totalInvoicedZIG: Math.round(totalInvoicedZIG * 100) / 100,
    totalInvoicedUSD: Math.round(totalInvoicedUSD * 100) / 100,
    outstandingZIG:   Math.round((totalInvoicedZIG - totalZIG) * 100) / 100,
    outstandingUSD:   Math.round((totalInvoicedUSD - totalUSD) * 100) / 100,
  };
}

function computeStatusSummary(
  reviewRows,
  matSouthRows,
  manicalandRows
) {
  const byProvince = {};

  [
    { rows: reviewRows,     province: 'Review Sheet'        },
    { rows: matSouthRows,   province: 'Matabeleland South'  },
    { rows: manicalandRows, province: 'Manicaland'          },
  ].forEach(({ rows, province }) => {
    (rows || []).forEach(row => {
      const status = safeStr(
        row.EIA_Acceptance_should_be_granted ||
          row.HQ_Remarks ||
          row.Provincial_Remarks ||
          row.EIA_Status ||
          ''
      ).toLowerCase();

      const consultant =
        safeStr(
          row.Name_of_Consultant ||
            row.Consultancy ||
            row.Consultancy_Details
        ) || 'Unknown';

      if (!byProvince[province]) {
        byProvince[province] = {
          total: 0,
          approved: 0,
          rejected: 0,
          resubmit: 0,
          byConsultancy: {},
        };
      }

      byProvince[province].total++;

      const isApproved =
        status.includes('grant') ||
        status.includes('accept') ||
        status.includes('approved');

      const isRejected =
        status.includes('deny') ||
        status.includes('reject') ||
        status.includes('not approved');

      if (isApproved) {
        byProvince[province].approved++;
      } else if (isRejected) {
        byProvince[province].rejected++;
      } else if (status.includes('resubmit')) {
        byProvince[province].resubmit++;
      }

      if (!byProvince[province].byConsultancy[consultant]) {
        byProvince[province].byConsultancy[consultant] = {
          total: 0,
          approved: 0,
          rejected: 0,
        };
      }

      byProvince[province].byConsultancy[consultant].total++;

      if (isApproved) {
        byProvince[province].byConsultancy[consultant].approved++;
      } else if (isRejected) {
        byProvince[province].byConsultancy[consultant].rejected++;
      }
    });
  });

  return byProvince;
}

function runAllAnalytics(confirmedFiles, signatureThreshold) {
  const { matSouth, manicaland, reviewSheet } = confirmedFiles;

  return {
    projectDistribution:      computeProjectDistribution(matSouth, manicaland),
    documentTypeDistribution: computeDocumentTypeDistribution(reviewSheet),
    consultancyPerformance:   computeConsultancyPerformance(reviewSheet),
    signatureCompliance:      computeSignatureCompliance(reviewSheet, signatureThreshold),
    processingTimes:          computeProcessingTimes(matSouth, manicaland, reviewSheet),
    trends:                   computeTrends(reviewSheet, matSouth, manicaland),
    financialSummary:         computeFinancialSummary(reviewSheet, matSouth, manicaland),
    statusSummary:            computeStatusSummary(reviewSheet, matSouth, manicaland),
  };
}

export {
  runAllAnalytics,
  computeConsultancyPerformance,
  computeSignatureCompliance,
  computeProcessingTimes,
  computeTrends,
  computeFinancialSummary,
  computeStatusSummary,
  computeProjectDistribution,
  computeDocumentTypeDistribution,
};