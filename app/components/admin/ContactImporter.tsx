'use client';

import { useCallback, useRef, useState } from 'react';
import { Upload, X, FileSpreadsheet, CheckCircle, AlertCircle, Loader2, Link2 } from 'lucide-react';
import Papa from 'papaparse';
import type { ColumnMapping, ImportResult } from '@/lib/types';

type ContactField = 'name' | 'phone' | 'email' | 'city' | 'state' | 'source' | 'tags' | null;

const CONTACT_FIELDS: { value: ContactField; label: string }[] = [
  { value: null, label: 'Skip' },
  { value: 'name', label: 'Name' },
  { value: 'phone', label: 'Phone' },
  { value: 'email', label: 'Email' },
  { value: 'city', label: 'City' },
  { value: 'state', label: 'State' },
  { value: 'source', label: 'Source' },
  { value: 'tags', label: 'Tags' },
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_ROWS = 5000;

/** Auto-detect common column names and map them to contact fields */
function autoDetectMapping(columns: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const patterns: Record<string, RegExp> = {
    name: /^(name|full[\s_-]?name|contact[\s_-]?name)$/i,
    phone: /^(phone|mobile|cell|telephone|phone[\s_-]?number|mobile[\s_-]?number)$/i,
    email: /^(email|e[\s_-]?mail|email[\s_-]?address)$/i,
    city: /^(city|town|location)$/i,
    state: /^(state|province|region)$/i,
    source: /^(source|lead[\s_-]?source|origin|channel)$/i,
    tags: /^(tags|labels|categories|groups)$/i,
  };

  for (const col of columns) {
    let matched = false;
    for (const [field, regex] of Object.entries(patterns)) {
      if (regex.test(col.trim())) {
        mapping[col] = field as ContactField;
        matched = true;
        break;
      }
    }
    if (!matched) {
      mapping[col] = null;
    }
  }
  return mapping;
}

type ImportStep = 'upload' | 'mapping' | 'importing' | 'complete';
type ImportSource = 'csv' | 'sheets';

export function ContactImporter() {
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState<ImportStep>('upload');
  const [importSource, setImportSource] = useState<ImportSource>('csv');
  const [error, setError] = useState<string | null>(null);
  const [csvData, setCsvData] = useState<Record<string, string>[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [result, setResult] = useState<ImportResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setStep('upload');
    setError(null);
    setCsvData([]);
    setColumns([]);
    setMapping({});
    setResult(null);
    setProgress(0);
    setIsDragging(false);
    setSheetsUrl('');
    setSheetsLoading(false);
  }, []);

  const openModal = () => {
    reset();
    setIsOpen(true);
  };

  const closeModal = () => {
    setIsOpen(false);
    reset();
  };

  const handleFile = useCallback((file: File) => {
    setError(null);

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setError('Please upload a CSV file (.csv)');
      return;
    }

    // Validate file size (max 10 MB)
    if (file.size > MAX_FILE_SIZE) {
      setError('File size exceeds 10 MB limit. Please upload a smaller file.');
      return;
    }

    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setError(`Invalid CSV format: ${results.errors[0].message}`);
          return;
        }

        // Validate row count (max 5,000)
        if (results.data.length > MAX_ROWS) {
          setError(`File contains ${results.data.length.toLocaleString()} rows, which exceeds the 5,000 row limit.`);
          return;
        }

        if (results.data.length === 0) {
          setError('The CSV file is empty or contains no valid data rows.');
          return;
        }

        const detectedColumns = results.meta.fields ?? [];
        if (detectedColumns.length === 0) {
          setError('No columns detected in the CSV file.');
          return;
        }

        setCsvData(results.data);
        setColumns(detectedColumns);
        setMapping(autoDetectMapping(detectedColumns));
        setStep('mapping');
      },
      error: (err: { message: string }) => {
        setError(`Failed to parse CSV: ${err.message}`);
      },
    });
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  /** Parse raw CSV text (from Google Sheets or other sources) into the mapping step */
  const parseCsvText = useCallback((csvText: string) => {
    Papa.parse<Record<string, string>>(csvText, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors.length > 0 && results.data.length === 0) {
          setError(`Invalid data format: ${results.errors[0].message}`);
          return;
        }

        if (results.data.length > MAX_ROWS) {
          setError(
            `Sheet contains ${results.data.length.toLocaleString()} rows, which exceeds the 5,000 row limit.`
          );
          return;
        }

        if (results.data.length === 0) {
          setError('The Google Sheet appears to be empty or contains no valid data rows.');
          return;
        }

        const detectedColumns = results.meta.fields ?? [];
        if (detectedColumns.length === 0) {
          setError('No columns detected in the sheet data.');
          return;
        }

        setCsvData(results.data);
        setColumns(detectedColumns);
        setMapping(autoDetectMapping(detectedColumns));
        setStep('mapping');
      },
      error: (err: { message: string }) => {
        setError(`Failed to parse sheet data: ${err.message}`);
      },
    });
  }, []);

  /** Fetch Google Sheets data via the API route and proceed to column mapping */
  const handleSheetsImport = useCallback(async () => {
    if (!sheetsUrl.trim()) {
      setError('Please enter a Google Sheets URL.');
      return;
    }

    setError(null);
    setSheetsLoading(true);

    try {
      const res = await fetch('/api/admin/contacts/sheets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: sheetsUrl.trim() }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to fetch Google Sheet.');
        return;
      }

      if (!data.csv) {
        setError('No data returned from Google Sheet.');
        return;
      }

      parseCsvText(data.csv);
    } catch {
      setError('Failed to connect to the server. Please try again.');
    } finally {
      setSheetsLoading(false);
    }
  }, [sheetsUrl, parseCsvText]);

  const updateMapping = (column: string, field: ContactField) => {
    setMapping((prev) => ({ ...prev, [column]: field }));
  };

  const handleImport = async () => {
    // Validate that name and phone are mapped
    const mappedFields = Object.values(mapping);
    if (!mappedFields.includes('name')) {
      setError('You must map a column to "Name" before importing.');
      return;
    }
    if (!mappedFields.includes('phone')) {
      setError('You must map a column to "Phone" before importing.');
      return;
    }

    setError(null);
    setStep('importing');
    setProgress(0);

    // Build contacts from CSV data using the mapping
    const contacts: Record<string, string>[] = [];
    const seenPhones = new Set<string>();
    let skippedDuplicates = 0;
    let failedRows = 0;

    // Find which CSV columns map to which fields
    const fieldToColumn: Record<string, string> = {};
    for (const [col, field] of Object.entries(mapping)) {
      if (field) fieldToColumn[field] = col;
    }

    for (const row of csvData) {
      const name = (row[fieldToColumn['name']] ?? '').trim();
      const phone = (row[fieldToColumn['phone']] ?? '').trim();

      // Skip rows missing required fields
      if (!name || !phone) {
        failedRows++;
        continue;
      }

      // Skip duplicate phones within this import
      if (seenPhones.has(phone)) {
        skippedDuplicates++;
        continue;
      }
      seenPhones.add(phone);

      const contact: Record<string, string> = { name, phone };
      if (fieldToColumn['email']) contact.email = (row[fieldToColumn['email']] ?? '').trim();
      if (fieldToColumn['city']) contact.city = (row[fieldToColumn['city']] ?? '').trim();
      if (fieldToColumn['state']) contact.state = (row[fieldToColumn['state']] ?? '').trim();
      if (fieldToColumn['source']) contact.source = (row[fieldToColumn['source']] ?? '').trim();
      if (fieldToColumn['tags']) contact.tags = (row[fieldToColumn['tags']] ?? '').trim();

      contacts.push(contact);
    }

    // Batch insert via API
    const BATCH_SIZE = 100;
    let imported = 0;
    let serverSkipped = 0;

    for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
      const batch = contacts.slice(i, i + BATCH_SIZE);
      try {
        const res = await fetch('/api/admin/contacts/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contacts: batch }),
        });

        if (res.ok) {
          const data = await res.json();
          imported += data.imported ?? batch.length;
          serverSkipped += data.skipped ?? 0;
        } else {
          failedRows += batch.length;
        }
      } catch {
        failedRows += batch.length;
      }

      setProgress(Math.min(100, Math.round(((i + batch.length) / contacts.length) * 100)));
    }

    setResult({
      totalRows: csvData.length,
      imported,
      skippedDuplicates: skippedDuplicates + serverSkipped,
      failedRows,
    });
    setStep('complete');
  };

  // Render the "Import Contacts" button
  const triggerButton = (
    <button
      onClick={openModal}
      className="inline-flex items-center gap-2 rounded-card bg-forest px-5 py-3 text-sm font-medium text-white hover:bg-forest/90 transition-colors"
    >
      <Upload size={16} />
      Import Contacts
    </button>
  );

  if (!isOpen) return triggerButton;

  return (
    <>
      {triggerButton}

      {/* Modal Backdrop */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeModal();
        }}
        role="dialog"
        aria-modal="true"
        aria-label="Import Contacts"
      >
        {/* Modal Content */}
        <div className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-card bg-white p-8 shadow-modal">
          {/* Close button */}
          <button
            onClick={closeModal}
            className="absolute right-4 top-4 rounded-full p-1.5 text-trail hover:bg-cream transition-colors"
            aria-label="Close"
          >
            <X size={20} />
          </button>

          <h2 className="font-display text-2xl text-forest">Import Contacts</h2>

          {/* Error display */}
          {error && (
            <div className="mt-4 flex items-start gap-3 rounded-card border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle size={18} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Step: Upload */}
          {step === 'upload' && (
            <div className="mt-6">
              {/* Source tabs */}
              <div className="flex border-b border-forest/10">
                <button
                  onClick={() => {
                    setImportSource('csv');
                    setError(null);
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    importSource === 'csv'
                      ? 'border-b-2 border-teal text-forest'
                      : 'text-trail hover:text-forest'
                  }`}
                >
                  <FileSpreadsheet size={16} />
                  CSV File
                </button>
                <button
                  onClick={() => {
                    setImportSource('sheets');
                    setError(null);
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                    importSource === 'sheets'
                      ? 'border-b-2 border-teal text-forest'
                      : 'text-trail hover:text-forest'
                  }`}
                >
                  <Link2 size={16} />
                  Google Sheets
                </button>
              </div>

              {/* CSV Upload */}
              {importSource === 'csv' && (
                <div className="mt-4">
                  <div
                    className={`flex flex-col items-center justify-center rounded-card border-2 border-dashed p-10 transition-colors ${
                      isDragging
                        ? 'border-teal bg-teal/5'
                        : 'border-forest/20 hover:border-forest/40'
                    }`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                  >
                    <FileSpreadsheet size={40} className="text-forest/40" />
                    <p className="mt-4 text-sm font-medium text-forest">
                      Drag & drop a CSV file here, or click to browse
                    </p>
                    <p className="mt-2 text-xs text-trail">
                      Maximum 10 MB · Up to 5,000 rows
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleFileInput}
                    />
                  </div>
                </div>
              )}

              {/* Google Sheets URL Input */}
              {importSource === 'sheets' && (
                <div className="mt-4 space-y-4">
                  <p className="text-sm text-trail">
                    Paste a Google Sheets URL below. The sheet must be publicly accessible
                    (set to &quot;Anyone with the link can view&quot;).
                  </p>
                  <div className="space-y-2">
                    <label
                      htmlFor="sheets-url"
                      className="block text-sm font-medium text-forest"
                    >
                      Google Sheets URL
                    </label>
                    <input
                      id="sheets-url"
                      type="url"
                      value={sheetsUrl}
                      onChange={(e) => setSheetsUrl(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/..."
                      className="w-full rounded-card border border-forest/20 bg-white px-4 py-3 text-sm text-forest placeholder:text-trail/50 focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSheetsImport();
                        }
                      }}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={handleSheetsImport}
                      disabled={sheetsLoading || !sheetsUrl.trim()}
                      className="inline-flex items-center gap-2 rounded-card bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {sheetsLoading ? (
                        <>
                          <Loader2 size={16} className="animate-spin" />
                          Fetching...
                        </>
                      ) : (
                        <>
                          <Upload size={16} />
                          Fetch Sheet
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step: Column Mapping */}
          {step === 'mapping' && (
            <div className="mt-6">
              <p className="text-sm text-trail">
                {csvData.length.toLocaleString()} rows detected · Map CSV columns to contact fields
              </p>

              <div className="mt-4 space-y-3">
                {columns.map((col) => (
                  <div
                    key={col}
                    className="flex items-center gap-4 rounded-card border border-forest/10 bg-cream/50 px-4 py-3"
                  >
                    <span className="min-w-0 flex-1 truncate font-mono text-sm text-forest">
                      {col}
                    </span>
                    <span className="text-trail">→</span>
                    <select
                      value={mapping[col] ?? ''}
                      onChange={(e) =>
                        updateMapping(col, (e.target.value || null) as ContactField)
                      }
                      className="w-36 rounded-btn border border-forest/20 bg-white px-3 py-2 text-sm text-forest focus:border-teal focus:outline-none focus:ring-1 focus:ring-teal"
                    >
                      {CONTACT_FIELDS.map((f) => (
                        <option key={f.label} value={f.value ?? ''}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setStep('upload');
                    setError(null);
                  }}
                  className="rounded-card border border-forest/20 px-5 py-2.5 text-sm font-medium text-forest hover:bg-cream transition-colors"
                >
                  Back
                </button>
                <button
                  onClick={handleImport}
                  className="inline-flex items-center gap-2 rounded-card bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest/90 transition-colors"
                >
                  <Upload size={16} />
                  Import
                </button>
              </div>
            </div>
          )}

          {/* Step: Importing (Progress) */}
          {step === 'importing' && (
            <div className="mt-8 flex flex-col items-center py-8">
              <Loader2 size={36} className="animate-spin text-teal" />
              <p className="mt-4 text-sm font-medium text-forest">Importing contacts...</p>
              <div className="mt-4 h-2 w-full max-w-xs overflow-hidden rounded-full bg-forest/10">
                <div
                  className="h-full rounded-full bg-teal transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-trail">{progress}% complete</p>
            </div>
          )}

          {/* Step: Complete (Summary) */}
          {step === 'complete' && result && (
            <div className="mt-6">
              <div className="flex items-center gap-3">
                <CheckCircle size={24} className="text-green-600" />
                <h3 className="font-display text-lg text-forest">Import Complete</h3>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-card border border-forest/10 bg-cream/50 p-4 text-center">
                  <p className="text-2xl font-bold text-forest">{result.totalRows}</p>
                  <p className="mt-1 text-xs text-trail">Total Rows</p>
                </div>
                <div className="rounded-card border border-green-200 bg-green-50 p-4 text-center">
                  <p className="text-2xl font-bold text-green-700">{result.imported}</p>
                  <p className="mt-1 text-xs text-green-600">Imported</p>
                </div>
                <div className="rounded-card border border-amber-200 bg-amber-50 p-4 text-center">
                  <p className="text-2xl font-bold text-amber-700">{result.skippedDuplicates}</p>
                  <p className="mt-1 text-xs text-amber-600">Skipped</p>
                </div>
                <div className="rounded-card border border-red-200 bg-red-50 p-4 text-center">
                  <p className="text-2xl font-bold text-red-700">{result.failedRows}</p>
                  <p className="mt-1 text-xs text-red-600">Failed</p>
                </div>
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  onClick={closeModal}
                  className="rounded-card bg-forest px-5 py-2.5 text-sm font-medium text-white hover:bg-forest/90 transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
