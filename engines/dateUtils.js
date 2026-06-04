// src/utils/dateUtils.js

function differenceInDays(a, b) {
  const da = a instanceof Date ? a : new Date(a);
  const db2 = b instanceof Date ? b : new Date(b);
  if (isNaN(da) || isNaN(db2)) return null;
  return Math.round((db2 - da) / 86400000);
}

function parseISO(str) {
  if (!str) return new Date(NaN);
  return new Date(str);
}

const getMonth = d => d.getMonth();
const getQuarter = d => Math.floor(d.getMonth() / 3) + 1;
const getYear = d => d.getFullYear();
const format = (d) => (d && !isNaN(d.getTime()) ? d.toLocaleDateString('en-ZW') : '');

export { differenceInDays, parseISO, getMonth, getQuarter, getYear, format };
