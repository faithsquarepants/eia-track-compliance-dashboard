// src/engines/cleaningEngine.js

import Fuse from 'fuse.js';

const FUZZY_FIELDS = {
  matSouth: ['Consultancy_Details', 'Proponent_Details', 'District'],
  manicaland: ['Consultancy', 'Proponent', 'Location_District'],
  reviewSheet: ['Name_of_Consultant', 'Full_name_of_Developer', 'District'],
};
const NUMBER_FIELDS = {
  matSouth: ['Amount_Paid', 'Project_Number'],
  manicaland: ['Amount_Paid', 'Amount_Invoiced', 'Project_Cost'],
  reviewSheet: ['Amount_Paid', 'Amount_Invoiced'],
};

function normaliseText(v) {
  if (v === null || v === undefined) return v;
  if (typeof v === 'string')
    return v.trim().replace(/\s+/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, c => c.toUpperCase()); // Title Case normalisation
  return v;
}
function normaliseRow(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) out[k] = normaliseText(v);
  return out;
}
function detectDuplicates(rows) {
  const seen = new Map(), dups = new Set();
  rows.forEach((r, i) => { const k = JSON.stringify(r); if (seen.has(k)) dups.add(i); else seen.set(k, i); });
  return dups;
}
function buildFuzzyGroups(rows, fieldName) {
  const values = [...new Set(rows.map(r => r[fieldName]).filter(v => v && String(v).trim()))].map(String);
  if (values.length === 0) return [];
  const fuse = new Fuse(values, { includeScore: true, threshold: 0.35 });
  const groups = [], assigned = new Set();
  values.forEach(val => {
    if (assigned.has(val)) return;
    const results = fuse.search(val).filter(r => r.score < 0.35);
    if (results.length > 1) {
      const group = results.map(r => r.item);
      group.forEach(v => assigned.add(v));
      groups.push({ field: fieldName, variants: group, suggested: group[0] });
    }
  });
  return groups;
}
function validateNumbers(rows, fields) {
  const flags = [];
  rows.forEach((row, i) => {
    fields.forEach(f => {
      const v = row[f];
      if (v === null || v === undefined || v === '') return;
      const num = Number(v);
      if (isNaN(num)) return;
      if (num < 0) flags.push({ rowIndex: i, field: f, value: v, reason: 'Negative value' });
      else if (num === 0 && f !== 'Project_Number') flags.push({ rowIndex: i, field: f, value: v, reason: 'Unexpected zero' });
    });
  });
  return flags;
}

function runCleaning(rows, fileType) {
  if (!rows || rows.length === 0) return { cleanedRows: [], report: { duplicatesRemoved: 0, fuzzyGroups: [], numberFlags: [], totalInputRows: 0, totalOutputRows: 0 } };
  const normalised = rows.map(normaliseRow);
  const dupIndices = detectDuplicates(normalised);
  const deduped = normalised.filter((_, i) => !dupIndices.has(i));
  const fuzzyFields = FUZZY_FIELDS[fileType] || [];
  const allFuzzyGroups = [];
  fuzzyFields.forEach(f => allFuzzyGroups.push(...buildFuzzyGroups(deduped, f)));
  const numberFlags = validateNumbers(deduped, NUMBER_FIELDS[fileType] || []);
  return { cleanedRows: deduped, report: { duplicatesRemoved: dupIndices.size, fuzzyGroups: allFuzzyGroups, numberFlags, totalInputRows: rows.length, totalOutputRows: deduped.length } };
}

function applyFuzzyStandardisations(rows, confirmations) {
  return rows.map(row => {
    const updated = { ...row };
    confirmations.forEach(({ field, variants, chosenStandard }) => {
      const v = updated[field];
      if (v && variants.includes(String(v))) updated[field] = chosenStandard;
    });
    return updated;
  });
}

export { runCleaning, applyFuzzyStandardisations };