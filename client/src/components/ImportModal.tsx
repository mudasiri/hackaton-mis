import React, { useState, useRef } from 'react';
import { useHackathon } from '../context/HackathonContext';
import * as XLSX from 'xlsx';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertTriangle, 
  Info, 
  ArrowRight,
  ShieldCheck,
  FileCheck,
  Download,
  Trash2,
  RotateCcw,
  RefreshCw
} from 'lucide-react';
import { parseCSV } from '../utils/csvParser';
import { parseRowToApplicant, diffImportData } from '../utils/importer';
import type { Applicant, ImportSummary } from '../types';
import { RAW_SAMPLE_CSV } from '../data/rawCsvData';

export const ImportModal: React.FC = () => {
  const { 
    applicants, 
    isImportModalOpen, 
    setIsImportModalOpen, 
    importApplicants, 
    importHistory,
    clearAllData,
    resetToSampleData 
  } = useHackathon();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedIncoming, setParsedIncoming] = useState<Applicant[]>([]);
  const [diffResult, setDiffResult] = useState<{
    newApplicants: Applicant[];
    duplicates: { applicant: Applicant; existingMatch: Applicant; matchedBy: string }[];
    totalIncoming: number;
  } | null>(null);
  const [updateExisting, setUpdateExisting] = useState<boolean>(false);
  const [importResultSummary, setImportResultSummary] = useState<ImportSummary | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'preview' | 'history'>('preview');

  const [isConfirmingClear, setIsConfirmingClear] = useState<boolean>(false);
  const [isClearing, setIsClearing] = useState<boolean>(false);
  const [clearNotification, setClearNotification] = useState<string | null>(null);

  const handleConfirmClearAll = async () => {
    setIsClearing(true);
    try {
      await clearAllData();
      setIsConfirmingClear(false);
      setDiffResult(null);
      setParsedIncoming([]);
      setImportResultSummary(null);
      setClearNotification('Database successfully reset to 0 applications. You can now upload your fresh Excel file below.');
    } finally {
      setIsClearing(false);
    }
  };

  const handleRestoreSample = async () => {
    setIsClearing(true);
    try {
      await resetToSampleData();
      setDiffResult(null);
      setParsedIncoming([]);
      setImportResultSummary(null);
      setClearNotification('Default sample dataset (53 applicants) restored successfully.');
    } finally {
      setIsClearing(false);
    }
  };

  if (!isImportModalOpen) return null;

  const handleFileUpload = (file: File) => {
    setFileName(file.name);
    setImportResultSummary(null);

    const reader = new FileReader();

    if (file.name.endsWith('.csv')) {
      reader.onload = (e) => {
        const text = e.target?.result as string;
        const records = parseCSV(text);
        const parsed = records.map((r, i) => parseRowToApplicant(r, i));
        setParsedIncoming(parsed);
        const diff = diffImportData(parsed, applicants);
        setDiffResult(diff);
      };
      reader.readAsText(file);
    } else {
      // Excel file .xlsx or .xls
      reader.onload = (e) => {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const records = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet);
        const parsed = records.map((r, i) => parseRowToApplicant(r, i));
        setParsedIncoming(parsed);
        const diff = diffImportData(parsed, applicants);
        setDiffResult(diff);
      };
      reader.readAsArrayBuffer(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleConfirmImport = () => {
    if (!parsedIncoming.length) return;
    const summary = importApplicants(parsedIncoming, fileName || 'Uploaded_Sheet.xlsx', updateExisting);
    setImportResultSummary(summary);
    setDiffResult(null);
    setParsedIncoming([]);
  };

  const handleDownloadSampleTemplate = () => {
    const blob = new Blob([RAW_SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'Northern_Ghana_Hackathon_Google_Form_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="modal-backdrop">
      <div className="import-modal content-card">
        {/* Header */}
        <div className="modal-header">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-lg font-bold text-white">Smart Excel / Google Form Responses Import</h2>
              <p className="text-xs text-slate-400">
                Intelligently matches entries and imports only new responses, preventing duplicate records.
              </p>
            </div>
          </div>
          <button 
            type="button" 
            onClick={() => setIsImportModalOpen(false)}
            className="drawer-close-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex gap-4 border-b border-slate-800 px-6 pt-3 text-xs">
          <button
            type="button"
            className={`pb-2 font-medium ${activeSubTab === 'preview' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400'}`}
            onClick={() => setActiveSubTab('preview')}
          >
            Import File & Diff Preview
          </button>
          <button
            type="button"
            className={`pb-2 font-medium ${activeSubTab === 'history' ? 'text-emerald-400 border-b-2 border-emerald-400' : 'text-slate-400'}`}
            onClick={() => setActiveSubTab('history')}
          >
            Import History Log ({importHistory.length})
          </button>
        </div>

        <div className="modal-body p-6 space-y-6">
          {activeSubTab === 'preview' && (
            <>
              {/* Database State & Clean Slate Reset Bar */}
              <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-sm">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm border shrink-0 ${
                      applicants.length === 0
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                        : 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400'
                    }`}>
                      {applicants.length}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Database Status:</span>
                        {applicants.length === 0 ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            Clean Slate Ready (0 Applications)
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                            {applicants.length} Registered Applications Active
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {applicants.length === 0 
                          ? "Database is completely empty. Upload your fresh Excel file below to initialize the system."
                          : "Want to start fresh? Reset the database to 0 to wipe demo records before uploading your official spreadsheet."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    {applicants.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsConfirmingClear(true);
                          setClearNotification(null);
                        }}
                        disabled={isClearing}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 transition-colors flex items-center gap-1.5 cursor-pointer"
                        title="Reset everything to 0 applications to upload fresh Excel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Reset Everything to 0
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleRestoreSample}
                      disabled={isClearing}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                      title="Restore original 53 demo applicants"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {applicants.length === 0 ? 'Load Demo Seed (53)' : 'Reset to Sample'}
                    </button>
                  </div>
                </div>

                {/* Inline confirmation alert */}
                {isConfirmingClear && (
                  <div className="mt-4 p-4 bg-rose-950/40 border border-rose-800/80 rounded-xl space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                      <div className="text-xs text-rose-200">
                        <p className="font-bold text-sm text-white">Confirm Complete Database Wipe</p>
                        <p className="mt-1 text-slate-300">
                          Are you sure you want to reset the database to <strong>0 applications</strong>? This will permanently delete all {applicants.length} current applicants, custom-assembled teams, and check-ins from both your browser and the cloud server on Render so you can upload a fresh Excel file.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsConfirmingClear(false)}
                        className="px-3 py-1.5 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmClearAll}
                        disabled={isClearing}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
                      >
                        {isClearing ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            Wiping Database to 0...
                          </>
                        ) : (
                          <>
                            <Trash2 className="w-3.5 h-3.5" />
                            Yes, Reset Everything to 0
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Success notification */}
                {clearNotification && (
                  <div className="mt-3 p-3 bg-emerald-950/40 border border-emerald-800/60 rounded-xl flex items-center gap-2 text-xs text-emerald-300">
                    <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{clearNotification}</span>
                  </div>
                )}
              </div>

              {/* Drag & Drop Zone */}
              {!diffResult && !importResultSummary && (
                <div 
                  className="dropzone-area"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-slate-200">
                    Click to browse or drag and drop your Google Form Excel / CSV file
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Supports .xlsx, .xls, and .csv direct from Google Forms or Microsoft Excel.
                  </p>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleFileUpload(e.target.files[0]);
                    }}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />
                  <div className="mt-4 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadSampleTemplate();
                      }}
                      className="text-xs text-emerald-400 hover:underline flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> Download Form Format Template
                    </button>
                  </div>
                </div>
              )}

              {/* Pre-Import Diff Preview */}
              {diffResult && (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-slate-300">File Selected:</span>
                      <p className="text-sm font-bold text-white">{fileName}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDiffResult(null);
                        setParsedIncoming([]);
                      }}
                      className="text-xs text-slate-400 hover:text-rose-400"
                    >
                      Change File
                    </button>
                  </div>

                  {/* Smart Diff Summary Badges */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/50">
                      <span className="text-xs text-emerald-300 font-medium">New Candidates to Import</span>
                      <div className="text-2xl font-black text-emerald-400 mt-1">
                        +{diffResult.newApplicants.length}
                      </div>
                      <span className="text-[11px] text-slate-400">Genuinely new records detected</span>
                    </div>

                    <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/50">
                      <span className="text-xs text-amber-300 font-medium">Existing Duplicates (Skipped)</span>
                      <div className="text-2xl font-black text-amber-400 mt-1">
                        {diffResult.duplicates.length}
                      </div>
                      <span className="text-[11px] text-slate-400">Already in system (preventing duplicate)</span>
                    </div>

                    <div className="p-3 rounded-lg bg-blue-950/40 border border-blue-800/50">
                      <span className="text-xs text-blue-300 font-medium">Total Rows in Upload</span>
                      <div className="text-2xl font-black text-blue-400 mt-1">
                        {diffResult.totalIncoming}
                      </div>
                      <span className="text-[11px] text-slate-400">Parsed successfully</span>
                    </div>
                  </div>

                  {/* Import Mode Options */}
                  <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                    <label className="flex items-center gap-2 cursor-pointer text-slate-200">
                      <input
                        type="checkbox"
                        checked={updateExisting}
                        onChange={(e) => setUpdateExisting(e.target.checked)}
                        className="rounded border-slate-700 text-emerald-500 focus:ring-0"
                      />
                      <span>
                        <strong>Update matched existing entries with newer details</strong> (leaves previous reviewer scores intact)
                      </span>
                    </label>
                  </div>

                  {/* Incoming Rows Preview List */}
                  <div>
                    <h4 className="text-xs font-semibold text-slate-300 mb-2">New Applicants Preview:</h4>
                    <div className="max-h-48 overflow-y-auto border border-slate-800 rounded-lg">
                      <table className="custom-table text-[11px]">
                        <thead>
                          <tr>
                            <th>Name / Team</th>
                            <th>Email</th>
                            <th>Track</th>
                            <th>Status Flag</th>
                          </tr>
                        </thead>
                        <tbody>
                          {diffResult.newApplicants.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="text-center py-4 text-slate-400">
                                All entries in this file have already been imported! No new records to add.
                              </td>
                            </tr>
                          ) : (
                            diffResult.newApplicants.slice(0, 10).map((app, i) => (
                              <tr key={i}>
                                <td className="font-medium text-slate-200">{app.teamName || app.fullName}</td>
                                <td>{app.email}</td>
                                <td>{app.trackFirstChoice.split(' ')[0]}</td>
                                <td>
                                  <span className="text-emerald-400 font-semibold">Ready to Import</span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        setDiffResult(null);
                        setParsedIncoming([]);
                      }}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>

                    <button
                      type="button"
                      onClick={handleConfirmImport}
                      disabled={diffResult.newApplicants.length === 0 && !updateExisting}
                      className="btn-primary"
                    >
                      <CheckCircle className="w-4 h-4 mr-1.5 inline" />
                      Execute Smart Import ({diffResult.newApplicants.length} New)
                    </button>
                  </div>
                </div>
              )}

              {/* Import Completion Summary */}
              {importResultSummary && (
                <div className="p-6 bg-emerald-950/30 border border-emerald-800/60 rounded-xl text-center space-y-4">
                  <CheckCircle className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h3 className="text-lg font-bold text-white">Import Successfully Completed!</h3>
                  <div className="grid grid-cols-3 gap-3 text-left max-w-lg mx-auto">
                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-[11px] text-slate-400">New Imported</span>
                      <div className="text-lg font-bold text-emerald-400">+{importResultSummary.newImported}</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-[11px] text-slate-400">Skipped Duplicates</span>
                      <div className="text-lg font-bold text-amber-400">{importResultSummary.skippedDuplicates}</div>
                    </div>
                    <div className="p-2.5 rounded bg-slate-900 border border-slate-800">
                      <span className="text-[11px] text-slate-400">Total in Database</span>
                      <div className="text-lg font-bold text-white">{applicants.length}</div>
                    </div>
                  </div>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsImportModalOpen(false)}
                      className="btn-primary"
                    >
                      View All Applicants in Directory &rarr;
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* TAB 2: IMPORT HISTORY LOG */}
          {activeSubTab === 'history' && (
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-300">Previous File Imports & Audit Log:</h4>
              {importHistory.map((hist, i) => (
                <div key={i} className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs space-y-1">
                  <div className="flex justify-between font-semibold text-slate-200">
                    <span>{hist.fileName}</span>
                    <span className="text-slate-400 font-normal">{hist.importDate}</span>
                  </div>
                  <div className="flex gap-4 text-slate-400 text-[11px]">
                    <span>Total in file: <strong>{hist.totalInFile}</strong></span>
                    <span className="text-emerald-400">Imported: <strong>+{hist.newImported}</strong></span>
                    <span className="text-amber-400">Skipped Duplicates: <strong>{hist.skippedDuplicates}</strong></span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
