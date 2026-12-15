import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ExternalLink, FileSpreadsheet, FileText, Loader2, Trash2 } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  SearchBar,
} from '../../components/common';
import { cardEntrance, staggerContainer } from '../../constants/animations';
import { ILLUSTRATIONS, SUPPORTED_FORMATS } from '../../constants/theme';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { getApiErrorMessage, historyService } from '../../services/api';

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function HistoryPage() {
  const { setSelectedDocId, removeDocument } = useAppData();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [historyItems, setHistoryItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [format, setFormat] = useState('ALL');
  const [targetDelete, setTargetDelete] = useState(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await historyService.list();
      setHistoryItems(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      addToast({
        title: 'Could not load history',
        description: getApiErrorMessage(err),
      });
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filtered = useMemo(() => {
    return historyItems.filter((item) => {
      const matchName =
        item.original_filename.toLowerCase().includes(search.toLowerCase()) ||
        (item.quick_summary || '').toLowerCase().includes(search.toLowerCase());
      const matchFmt = format === 'ALL' || item.file_type === format;
      return matchName && matchFmt;
    });
  }, [historyItems, search, format]);

  const handleDelete = async () => {
    if (!targetDelete) return;
    try {
      await historyService.delete(targetDelete.analysis_id);
      setHistoryItems((prev) =>
        prev.filter((i) => i.analysis_id !== targetDelete.analysis_id)
      );
      removeDocument(targetDelete.document_id);
      addToast({
        title: 'Analysis deleted',
        description: `${targetDelete.original_filename} analysis was removed.`,
      });
    } catch (err) {
      addToast({
        title: 'Delete failed',
        description: getApiErrorMessage(err),
      });
    } finally {
      setTargetDelete(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coral">
            Saved Analyses
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl text-teal dark:text-canvas mt-1">
            Analysis History
          </h1>
          <p className="text-sm sm:text-base text-teal/75 dark:text-sage-light mt-1">
            Revisit your previously analyzed documents, review summaries, or remove entries.
          </p>
        </div>

        <Link to="/analyze">
          <Button variant="primary" size="md">
            Analyze New Document
          </Button>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/55 dark:border-teal-light flex flex-col sm:flex-row gap-3 shadow-soft">
        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search history by document name or summary..."
          className="flex-1"
        />
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          aria-label="Filter history by file format"
          className="h-10 px-3 rounded-xl border border-sage/70 dark:border-teal-light bg-canvas dark:bg-teal-deep text-xs font-medium text-teal dark:text-canvas"
        >
          <option value="ALL">All Formats</option>
          {SUPPORTED_FORMATS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <Loader2 className="w-7 h-7 text-coral animate-spin mx-auto" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          illustration={ILLUSTRATIONS.checklist}
          title="No analyses found"
          description="Upload and analyze a document on the Analyze page to see it saved here."
        />
      ) : (
        <motion.div
          variants={staggerContainer}
          initial="hidden"
          animate="visible"
          className="space-y-4"
        >
          {filtered.map((item) => {
            const isSheet = ['XLSX', 'XLS', 'CSV'].includes(item.file_type);
            const dateStr = item.created_at
              ? new Date(item.created_at).toLocaleDateString()
              : '';
            return (
              <motion.div
                key={item.analysis_id}
                variants={cardEntrance}
                whileHover={{ y: -2 }}
                className="p-5 sm:p-6 rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/55 dark:border-teal-light shadow-soft hover:shadow-card transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-peach-light dark:bg-teal-deep border border-peach/65 dark:border-teal-light flex items-center justify-center shrink-0 mt-0.5">
                    {isSheet ? (
                      <FileSpreadsheet className="w-5 h-5 text-coral" />
                    ) : (
                      <FileText className="w-5 h-5 text-teal dark:text-coral" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif text-lg text-teal dark:text-canvas wrap-anywhere">
                        {item.original_filename}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-sage-soft dark:bg-teal-deep text-[11px] font-semibold text-teal dark:text-sage-light">
                        {item.file_type}
                      </span>
                    </div>
                    <p className="text-xs text-coral-dark dark:text-coral font-medium">
                      Analyzed {dateStr} · {formatBytes(item.file_size)}
                    </p>
                    <p className="text-sm text-teal/75 dark:text-sage-light line-clamp-2 leading-relaxed">
                      {item.quick_summary}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-stretch sm:self-end md:self-center">
                  <Button
                    size="sm"
                    icon={ExternalLink}
                    onClick={() => {
                      setSelectedDocId(item.document_id);
                      navigate(`/document/${item.document_id}`);
                    }}
                  >
                    Open Analysis
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={Trash2}
                    onClick={() => setTargetDelete(item)}
                  >
                    Delete
                  </Button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      <ConfirmDialog
        isOpen={Boolean(targetDelete)}
        onClose={() => setTargetDelete(null)}
        title="Delete analysis?"
        description={`Remove "${targetDelete?.original_filename}" from your analysis history?`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
      />
    </div>
  );
}
