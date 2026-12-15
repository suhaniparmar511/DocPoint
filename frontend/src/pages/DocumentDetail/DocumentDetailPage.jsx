import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Download, FileText, Loader2 } from 'lucide-react';
import { Button, StatusBadge } from '../../components/common';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { documentService, getApiErrorMessage } from '../../services/api';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentDetailPage() {
  const { id } = useParams();
  const { setSelectedDocId } = useAppData();
  const { addToast } = useToast();

  const [doc, setDoc] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setSelectedDocId(id);
    setLoading(true);
    setError('');
    Promise.all([documentService.get(id), documentService.getAnalysis(id)])
      .then(([docRes, analysisRes]) => {
        setDoc(docRes.data);
        setAnalysis(analysisRes.data);
      })
      .catch((err) => {
        setError(getApiErrorMessage(err, 'Could not load document analysis.'));
      })
      .finally(() => setLoading(false));
  }, [id, setSelectedDocId]);

  const handleDownload = async () => {
    if (!doc) return;
    try {
      const res = await documentService.exportAnalysis(doc.id, 'markdown');
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${doc.original_filename.replace(/\.[^.]+$/, '')}_Analysis.md`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      addToast({
        title: 'Analysis downloaded',
        description: `${doc.original_filename} exported as Markdown.`,
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Export failed',
        description: getApiErrorMessage(err),
      });
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <Loader2 className="w-8 h-8 text-coral animate-spin mx-auto" />
      </div>
    );
  }

  if (error || !doc || !analysis) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-teal dark:text-sage-light">{error || 'Document analysis not found.'}</p>
        <Link to="/history">
          <Button variant="primary">Back to Analysis History</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/history"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal/80 dark:text-sage-light hover:text-coral transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Analysis History
        </Link>

        <div className="flex items-center gap-2">
          <Link to="/analyze">
            <Button variant="outline" size="sm">
              Open in Analyze
            </Button>
          </Link>
          <Button variant="primary" size="sm" icon={Download} onClick={handleDownload}>
            Export Analysis
          </Button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-sage/40 dark:border-teal-light/50">
        <div className="min-w-0">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
            {doc.file_type} · {formatBytes(doc.file_size)}
            {analysis.detected_document_type ? ` · ${analysis.detected_document_type}` : ''}
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl text-teal dark:text-canvas mt-1 wrap-anywhere">
            {analysis.document_title || doc.original_filename}
          </h1>
          <p className="text-xs sm:text-sm text-teal/70 dark:text-sage-light mt-1">
            Uploaded {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : ''}
            {doc.total_pages ? ` · ${doc.total_pages} pages` : ''}
            {doc.total_sheets ? ` · ${doc.total_sheets} sheet(s)` : ''}
          </p>
        </div>
        <StatusBadge status={doc.processing_status} />
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-6 space-y-3 shadow-soft">
            <h2 className="font-serif text-xl text-teal dark:text-canvas">Executive Summary</h2>
            <p className="text-sm sm:text-base text-teal/85 dark:text-sage-light leading-relaxed">
              {analysis.quick_summary}
            </p>
          </div>

          <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-6 space-y-3 shadow-soft">
            <h2 className="font-serif text-xl text-teal dark:text-canvas">Detailed Summary</h2>
            <p className="text-sm text-teal/85 dark:text-sage-light leading-relaxed whitespace-pre-line">
              {analysis.detailed_summary}
            </p>
          </div>

          <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-6 space-y-3 shadow-soft">
            <h2 className="font-serif text-xl text-teal dark:text-canvas">
              Important Key Points
            </h2>
            <ul className="space-y-2.5">
              {(analysis.key_points || []).map((kp, i) => (
                <li
                  key={`${kp.text}-${i}`}
                  className="flex items-start justify-between gap-3 p-3 rounded-xl bg-sage-soft/60 dark:bg-teal-deep border border-sage/35 dark:border-teal-light/40"
                >
                  <span className="text-sm text-teal/90 dark:text-canvas">{kp.text}</span>
                  {kp.reference && (
                    <span className="px-2 py-0.5 rounded-md bg-peach-light dark:bg-teal text-[11px] font-semibold text-teal dark:text-peach shrink-0">
                      {kp.reference}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-6 space-y-3 shadow-soft">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-coral" />
              <h2 className="font-serif text-xl text-teal dark:text-canvas">
                Definitions, Findings &amp; Q&amp;A
              </h2>
            </div>
            <div className="space-y-3">
              {(analysis.important_definitions || []).map((d, i) => (
                <div
                  key={`${d.term}-${i}`}
                  className="p-3.5 rounded-xl bg-canvas dark:bg-teal-deep border border-sage/40 dark:border-teal-light/40"
                >
                  <p className="text-xs font-bold text-teal dark:text-peach">{d.term}</p>
                  <p className="text-xs text-teal/80 dark:text-sage-light mt-1">
                    {d.definition}
                  </p>
                </div>
              ))}
              {(analysis.findings || []).map((f, i) => (
                <div
                  key={`${f.statement}-${i}`}
                  className="flex items-start gap-2 p-3 rounded-xl bg-peach-light/55 dark:bg-teal-deep border border-peach/60 dark:border-teal-light/40 text-xs text-teal/90 dark:text-canvas"
                >
                  <CheckCircle2 className="w-4 h-4 text-coral shrink-0 mt-0.5" />
                  <span>{f.statement}</span>
                </div>
              ))}
              {(analysis.important_qna || []).map((qa, i) => (
                <div
                  key={`${qa.question}-${i}`}
                  className="p-3 rounded-xl bg-sage-soft/55 dark:bg-teal-deep border border-sage/35 dark:border-teal-light/40 text-xs space-y-1"
                >
                  <p className="font-bold text-teal dark:text-canvas">Q: {qa.question}</p>
                  <p className="text-teal/80 dark:text-sage-light">A: {qa.answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
