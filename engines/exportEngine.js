// src/utils/exportEngine.js

import * as XLSX from 'xlsx';
import jspdf from 'jspdf';
import 'jspdf-autotable';

const { jsPDF } = jspdf;

function exportToExcel(rows, filename, sheetName = 'Data') {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.substring(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

function exportMultiSheetExcel(sheets, filename) {
  const wb = XLSX.utils.book_new();
  sheets.forEach(({ name, rows }) => {
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, name.substring(0, 31));
  });
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

function exportToPDF(title, subtitle, columns, rows, filename) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setFillColor(26, 92, 46);
  doc.rect(0, 0, 297, 20, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13); doc.setFont(undefined, 'bold');
  doc.text('EIA-TRACK — Environmental Management Agency', 10, 8);
  doc.setFontSize(9); doc.setFont(undefined, 'normal');
  doc.text('Strategic Planning, Monitoring & Evaluation, and Compliance Department', 10, 14);
  doc.setTextColor(26, 92, 46); doc.setFontSize(12); doc.setFont(undefined, 'bold');
  doc.text(title, 10, 28);
  if (subtitle) { doc.setFontSize(9); doc.setFont(undefined, 'normal'); doc.setTextColor(100, 100, 100); doc.text(subtitle, 10, 34); }
  doc.setTextColor(0, 0, 0);
  doc.autoTable({
    startY: subtitle ? 38 : 32,
    head: [columns.map(c => c.header)],
    body: rows.map(r => columns.map(c => r[c.key] ?? '')),
    styles: { fontSize: 8, cellPadding: 2 },
    headStyles: { fillColor: [26, 92, 46], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [240, 247, 242] },
    margin: { left: 10, right: 10 },
  });
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i); doc.setFontSize(7); doc.setTextColor(150, 150, 150);
    doc.text(`EIA-TRACK v1.0 — CONFIDENTIAL — Page ${i} of ${pageCount} — ${new Date().toLocaleString()}`, 10, 205);
  }
  doc.save(`${filename}.pdf`);
}

function exportMismatchReport(comparisonResults, filename) {
  const rows = [];
  comparisonResults.results.forEach(r => {
    Object.entries(r.fieldComparisons).forEach(([field, cmp]) => {
      rows.push({ 'Project Number': r.projectNumber, 'Field': field, 'Register Value': cmp.regVal ?? '', 'Review Sheet Value': cmp.revVal ?? '', 'Status': cmp.status, 'Detail': cmp.label });
    });
  });
  exportToExcel(rows, filename, 'Mismatch Report');
}

function exportCrossComparisonReport(crossResults, filename) {
  const rows = [];
  crossResults.results.forEach(r => {
    r.fieldResults.forEach(f => {
      rows.push({ 'Project Number': r.projectNumber, 'Field': f.label, 'Review Guideline Value': f.reviewVal ?? '', 'Book Section Value': f.bookVal ?? '', 'Status': f.status });
    });
  });
  exportToExcel(rows, filename, 'Cross Comparison');
}

function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array', cellDates: true });
        const sheetName = wb.SheetNames[0];
        const ws = wb.Sheets[sheetName];
        const rows = XLSX.utils.sheet_to_json(ws, { defval: '' });
        resolve({ rows, sheetNames: wb.SheetNames, fileName: file.name });
      } catch (err) { reject(new Error(`Failed to parse: ${err.message}`)); }
    };
    reader.onerror = () => reject(new Error('File read failed'));
    reader.readAsArrayBuffer(file);
  });
}

export { exportToExcel, exportMultiSheetExcel, exportToPDF, exportMismatchReport, exportCrossComparisonReport, parseExcelFile };
