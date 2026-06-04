// src/utils/mappingEngine.js

const MAT_SOUTH_TO_REVIEW = {
  Project_Number: 'Project_Number',
  Project_Name: 'Name_of_development_project',
  Proponent_Details: 'Full_name_of_Developer',
  Consultancy_Details: 'Name_of_Consultant',
  Project_Type: 'Type_of_Development',
  District: 'District',
  Amount_Paid: 'Amount_Paid',
  Currency: 'Currency',
  Invoice_Number: 'Invoice_Number',
  Receipt_Number: 'Receipt_Number',
  Certificate_Number: 'Certificate_Number',
  Date_of_Issue: 'EIA_Date',
};
const MANICALAND_TO_REVIEW = {
  Project_Number: 'Project_Number',
  Project_Name: 'Name_of_development_project',
  Proponent: 'Full_name_of_Developer',
  Consultancy: 'Name_of_Consultant',
  Project_Type: 'Type_of_Development',
  Location_District: 'District',
  Amount_Paid: 'Amount_Paid',
  Currency: 'Currency',
  Invoice_Number: 'Invoice_Number',
  Receipt_Number: 'Receipt_Number',
  EIA_Licence_Number: 'Certificate_Number',
  Date_of_Issue: 'EIA_Date',
};
const REVIEW_TO_BOOK = [
  { review: 'Project_Number', book: 'Project_Number_From_the_Book', label: 'Project Number' },
  { review: 'Name_of_development_project', book: 'Project_Name_From_the_Book', label: 'Project Name' },
  { review: 'Full_name_of_Developer', book: 'Contact_Person_From_the_Book', label: 'Developer Name' },
  { review: 'Company_Name', book: 'Company_Name_From_the_Book', label: 'Company Name' },
  { review: 'Address_of_Developer', book: 'Company_Address_From_the_Book', label: 'Developer Address' },
  { review: 'Name_of_Consultant', book: 'Consultancy_Book', label: 'Consultant Name' },
  { review: 'Date_Paid', book: 'Date_Paid_Book', label: 'Date Paid' },
  { review: 'Amount_Paid', book: 'Amount_Paid_Book', label: 'Amount Paid' },
  { review: 'Currency', book: 'Currency_Book', label: 'Currency' },
  { review: 'Receipt_Number', book: 'Receipt_Number_Book', label: 'Receipt Number' },
  { review: 'Invoice_Number', book: 'Invoice_Number_Book', label: 'Invoice Number' },
  { review: 'Have_they_included_original_signatures_of_all_team', book: 'Consultancy_team_signatures_Book', label: 'Team Signatures' },
  { review: 'There_is_evidence_locals_were_consulted', book: 'Were_local_people_consulted_Book', label: 'Locals Consulted' },
  { review: 'Was_stakeholder_consultation_verification_done', book: 'Was_stakeholder_consultation_verification_done_Book', label: 'Stakeholder Verification' },
  { review: 'Location_Map', book: 'Is_a_map_attached_in_the_document_Book', label: 'Location Map' },
];

function isEmpty(v) { return v === null || v === undefined || String(v).trim() === ''; }
function normalise(v) { return isEmpty(v) ? '' : String(v).trim().toLowerCase(); }
function compareValues(a, b) {
  const ea = isEmpty(a), eb = isEmpty(b);
  if (ea && eb) return { status: 'both_blank', label: 'Both blank' };
  if (ea) return { status: 'left_blank', label: 'Register entry blank' };
  if (eb) return { status: 'right_blank', label: 'Review Sheet entry blank' };
  if (normalise(a) === normalise(b)) return { status: 'match', label: 'Match' };
  return { status: 'mismatch', label: `Register: "${a}" | Review: "${b}"` };
}

function compareRegisterToReview(registerRows, reviewRows, registerType) {
  const mapping = registerType === 'matSouth' ? MAT_SOUTH_TO_REVIEW : MANICALAND_TO_REVIEW;
  const reviewIndex = {};
  reviewRows.forEach(r => { const pn = String(r.Project_Number || '').trim(); if (pn) reviewIndex[pn] = r; });
  const results = [];
  registerRows.forEach(regRow => {
    const pn = String(regRow.Project_Number || '').trim();
    const reviewRow = reviewIndex[pn];
    const fieldComparisons = {};
    let mismatchCount = 0;
    Object.entries(mapping).forEach(([regField, revField]) => {
      if (regField === 'Project_Number') return;
      const cmp = compareValues(regRow[regField], reviewRow ? reviewRow[revField] : undefined);
      fieldComparisons[regField] = { ...cmp, regField, revField, regVal: regRow[regField], revVal: reviewRow ? reviewRow[revField] : undefined };
      if (cmp.status === 'mismatch') mismatchCount++;
    });
    results.push({ projectNumber: pn, foundInReview: !!reviewRow, fieldComparisons, mismatchCount });
  });
  const columnSummary = {};
  Object.keys(mapping).forEach(f => { if (f !== 'Project_Number') columnSummary[f] = { mismatches: 0, leftBlanks: 0, rightBlanks: 0, bothBlanks: 0, matches: 0 }; });
  results.forEach(r => Object.entries(r.fieldComparisons).forEach(([f, c]) => {
    if (!columnSummary[f]) return;
    columnSummary[f][c.status === 'match' ? 'matches' : c.status === 'mismatch' ? 'mismatches' : c.status === 'left_blank' ? 'leftBlanks' : c.status === 'right_blank' ? 'rightBlanks' : 'bothBlanks']++;
  }));
  return { results, columnSummary, mapping };
}

function crossCompareReviewAndBook(reviewRows) {
  const results = [];
  reviewRows.forEach(row => {
    const pn = String(row.Project_Number || '').trim();
    const fieldResults = [];
    let mismatchCount = 0, matchCount = 0;
    REVIEW_TO_BOOK.forEach(({ review, book, label }) => {
      const cmp = compareValues(row[review], row[book]);
      fieldResults.push({ label, reviewField: review, bookField: book, reviewVal: row[review], bookVal: row[book], ...cmp });
      if (cmp.status === 'mismatch') mismatchCount++;
      if (cmp.status === 'match') matchCount++;
    });
    results.push({ projectNumber: pn, fieldResults, mismatchCount, matchCount, totalFields: REVIEW_TO_BOOK.length });
  });
  const columnSummary = REVIEW_TO_BOOK.map(({ label, review }) => {
    const counts = { label, mismatches: 0, leftBlanks: 0, rightBlanks: 0, bothBlanks: 0, matches: 0 };
    results.forEach(r => {
      const f = r.fieldResults.find(x => x.reviewField === review);
      if (!f) return;
      counts[f.status === 'match' ? 'matches' : f.status === 'mismatch' ? 'mismatches' : f.status === 'left_blank' ? 'leftBlanks' : f.status === 'right_blank' ? 'rightBlanks' : 'bothBlanks']++;
    });
    return counts;
  });
  return { results, columnSummary, fieldMappings: REVIEW_TO_BOOK };
}

export { compareRegisterToReview, crossCompareReviewAndBook, REVIEW_TO_BOOK };
