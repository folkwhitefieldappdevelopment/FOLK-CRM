'use client';

import ExcelJS from 'exceljs';
import { format } from 'date-fns';
import type { Person, AppUser, FolkStage } from '@/lib/types';
import { folkStages } from '@/lib/types';

/**
 * Definitions for all fields supported in Import/Export
 */
const COLUMNS = [
  { header: 'Full Name', key: 'fullName', width: 25 },
  { header: 'Phone', key: 'phone', width: 15 },
  { header: 'Age', key: 'age', width: 10 },
  { header: 'Current Folk Stage', key: 'currentFolkStage', width: 20 },
  { header: 'Location', key: 'location', width: 20 },
  { header: 'Native Place', key: 'nativePlace', width: 20 },
  { header: 'Staying With', key: 'stayingWith', width: 20 },
  { header: 'Occupation', key: 'occupation', width: 20 },
  { header: 'Organisation', key: 'organisation', width: 25 },
  { header: 'Chanting Rounds', key: 'chantingStatus', width: 15 },
  { header: 'SG Rating', key: 'sgRating', width: 15 },
  { header: 'Contact Source', key: 'contactSource', width: 25 },
  { header: 'Relationship Status', key: 'relationshipStatus', width: 20 },
  { header: 'Verified by FG', key: 'verifiedByFg', width: 15 },
  { header: 'Folk ID', key: 'folkId', width: 15 },
  { header: 'Monthly Rent', key: 'rentDetails', width: 15 },
];

/**
 * Generates and downloads an Excel template with sample data and instructions.
 */
export async function downloadImportTemplate() {
  const workbook = new ExcelJS.Workbook();
  
  // 1. Data Sheet
  const sheet = workbook.addWorksheet('Contacts');
  sheet.columns = COLUMNS;
  sheet.getRow(1).font = { bold: true };
  
  // Sample Data Row
  sheet.addRow({
    fullName: 'Arjun Sharma',
    phone: '9876543210',
    age: 22,
    currentFolkStage: 'Fresh Lead',
    location: 'Bangalore',
    nativePlace: 'Delhi',
    stayingWith: 'Flat',
    occupation: 'Student',
    organisation: 'IIT Bangalore',
    chantingStatus: 0,
    sgRating: 0,
    contactSource: 'Govinda Temple, ITPL',
    relationshipStatus: 'Single',
    verifiedByFg: 'No',
    folkId: 'NA',
    rentDetails: 5000
  });

  // 2. Instructions Sheet
  const instructions = workbook.addWorksheet('Instructions');
  instructions.columns = [
    { header: 'Field Name', key: 'field', width: 25 },
    { header: 'Required', key: 'required', width: 12 },
    { header: 'Valid Values / Format', key: 'format', width: 80 }
  ];
  instructions.getRow(1).font = { bold: true };

  instructions.addRows([
    { field: 'Full Name', required: 'YES', format: 'Letters and spaces only.' },
    { field: 'Phone', required: 'YES', format: '10-digit mobile number (e.g. 9876543210).' },
    { field: 'Age', required: 'YES', format: 'Number between 16 and 40.' },
    { field: 'Current Folk Stage', required: 'NO', format: `Valid values: ${folkStages.join(', ')}` },
    { field: 'Location', required: 'NO', format: 'Current area/city of residence.' },
    { field: 'Native Place', required: 'NO', format: 'Hometown or place of birth.' },
    { field: 'Staying With', required: 'NO', format: 'Valid values: PG / Hostel, Flat, Family, Temple Residency, Other' },
    { field: 'Occupation', required: 'NO', format: 'Valid values: Working, Student, Searching for job, Self Employed, Other' },
    { field: 'Organisation', required: 'NO', format: 'Company or College name.' },
    { field: 'Chanting Rounds', required: 'NO', format: 'Number from 0 to 16.' },
    { field: 'SG Rating', required: 'NO', format: 'Number from 0 to 5 (can include decimals like 2.5).' },
    { field: 'Contact Source', required: 'NO', format: 'Where you found them. Separate multiple values with commas (e.g. Temple, Booth).' },
    { field: 'Relationship Status', required: 'NO', format: 'Single, Married' },
    { field: 'Verified by FG', required: 'NO', format: 'Yes, No' },
    { field: 'Folk ID', required: 'NO', format: 'Application internal ID or NA.' },
    { field: 'Monthly Rent', required: 'NO', format: 'Numerical value for monthly rent/PG fees.' },
  ]);

  // Finalize and download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SG_Import_Template_${format(new Date(), 'yyyyMMdd')}.xlsx`;
  a.click();
  window.URL.revokeObjectURL(url);
}

/**
 * Exports a list of contacts to an Excel file with full details.
 */
export async function exportContactsToExcel(people: Person[], fileName: string) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('Contacts');
  
  const exportCols = [
    ...COLUMNS,
    { header: 'Photo URL', key: 'photoUrl', width: 50 },
    { header: 'Primary Enabler', key: 'enablerInTouchWith', width: 25 },
    { header: 'Assigned Folk Guide', key: 'folkGuide', width: 30 },
    { header: 'Last Call Status', key: 'lastCallStatus', width: 20 },
    { header: 'Last Call Remark', key: 'lastCallRemark', width: 40 },
    { header: 'Created At', key: 'createdAt', width: 20 },
  ];
  
  sheet.columns = exportCols;
  sheet.getRow(1).font = { bold: true };

  people.forEach(p => {
    sheet.addRow({
      fullName: p.fullName,
      phone: p.phone,
      age: p.age,
      currentFolkStage: p.currentFolkStage,
      location: p.location,
      nativePlace: p.nativePlace,
      stayingWith: p.stayingWith,
      occupation: p.occupation,
      organisation: p.organisation,
      chantingStatus: p.chantingStatus,
      sgRating: p.sgRating,
      contactSource: Array.isArray(p.contactSource) ? p.contactSource.join(', ') : p.contactSource,
      relationshipStatus: p.relationshipStatus,
      verifiedByFg: p.verifiedByFg,
      folkId: p.folkId,
      rentDetails: p.rentDetails,
      photoUrl: p.photoUrl,
      enablerInTouchWith: p.enablerInTouchWith,
      folkGuide: p.folkGuide,
      lastCallStatus: p.lastCallStatus,
      lastCallRemark: p.lastCallRemark,
      createdAt: p.createdAt ? format(new Date(p.createdAt), 'yyyy-MM-dd HH:mm') : 'N/A'
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`;
  a.click();
  window.URL.revokeObjectURL(url);
}
