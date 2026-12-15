import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  History,
  Lightbulb,
  ListChecks,
  Loader2,
  MessageSquarePlus,
  MessageSquareText,
  RefreshCw,
  Send,
  Sparkles,
  Tag,
  UploadCloud,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button, StatusBadge } from '../../components/common';
import { messageEntrance, tabContentTransition } from '../../constants/animations';
import { SUPPORTED_FORMATS } from '../../constants/theme';
import { useAppData } from '../../context/AppDataContext';
import { useToast } from '../../context/ToastContext';
import { documentService, getApiErrorMessage } from '../../services/api';

const RESULT_TABS = [
  { id: 'executive', label: 'Executive Summary', icon: Sparkles },
  { id: 'keyPoints', label: 'Key Points', icon: ListChecks },
  { id: 'detailed', label: 'Detailed Insights', icon: FileText },
  { id: 'topicsDefs', label: 'Topics & Definitions', icon: BookOpen },
  { id: 'findings', label: 'Findings & Q&A', icon: Lightbulb },
];

const ANALYSIS_STAGES = [
  { key: 'uploaded', label: 'Uploading document', minPct: 15 },
  { key: 'extracting', label: 'Extracting document content', minPct: 35 },
  { key: 'analyzing', label: 'Processing and analyzing content', minPct: 55 },
  { key: 'generating_insights', label: 'Generating insights', minPct: 80 },
  { key: 'saving', label: 'Saving analysis', minPct: 92 },
  { key: 'completed', label: 'Analysis completed', minPct: 100 },
];

function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function AnalyzePage() {
  const fileInputRef = useRef(null);
  const pollTimerRef = useRef(null);
  const chatEndRef = useRef(null);
  const {
    documents,
    selectedDocId,
    setSelectedDocId,
    upsertDocument,
    fetchDocuments,
  } = useAppData();
  const { addToast } = useToast();

  const activeDoc = documents.find((d) => d.id === selectedDocId) || documents[0] || null;

  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [activeTab, setActiveTab] = useState('executive');

  // Multi-conversation Document Chat state
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isSendingChat]);

  const loadChatForDoc = useCallback(async (docId, preferredConvId = null) => {
    setChatLoading(true);
    try {
      const savedConvId =
        preferredConvId || sessionStorage.getItem(`docpoint_conv_${docId}`) || null;
      const [convListRes, chatRes] = await Promise.all([
        documentService.listConversations(docId),
        documentService.getChat(docId, savedConvId).catch(() => documentService.getChat(docId)),
      ]);
      const convList = Array.isArray(convListRes.data) ? convListRes.data : [];
      const resolvedConvId = chatRes.data?.conversation_id || null;
      setConversations(convList);
      setActiveConversationId(resolvedConvId);
      setMessages(chatRes.data?.messages || []);
      if (resolvedConvId) {
        sessionStorage.setItem(`docpoint_conv_${docId}`, resolvedConvId);
      }
      // Refresh conversation list if initial conversation was just created
      if (convList.length === 0 && resolvedConvId) {
        const refreshed = await documentService.listConversations(docId);
        setConversations(Array.isArray(refreshed.data) ? refreshed.data : []);
      }
    } catch {
      setMessages([]);
    } finally {
      setChatLoading(false);
    }
  }, []);

  const loadAnalysisAndChat = useCallback(
    async (docId) => {
      setAnalysisLoading(true);
      setAnalysisError('');
      try {
        const analysisRes = await documentService.getAnalysis(docId);
        setAnalysis(analysisRes.data);
        await loadChatForDoc(docId);
      } catch (err) {
        setAnalysis(null);
        setAnalysisError(getApiErrorMessage(err, 'Analysis is not available yet.'));
      } finally {
        setAnalysisLoading(false);
      }
    },
    [loadChatForDoc]
  );

  const pollStatusUntilDone = useCallback(
    (docId) => {
      stopPolling();
      pollTimerRef.current = setInterval(async () => {
        try {
          const statusRes = await documentService.getStatus(docId);
          const {
            processing_status,
            processing_stage,
            progress_percentage,
            error_message,
            total_pages,
            total_sheets,
          } = statusRes.data;

          upsertDocument({
            ...(documents.find((d) => d.id === docId) || { id: docId }),
            processing_status,
            processing_stage,
            progress_percentage,
            error_message,
            total_pages,
            total_sheets,
          });

          if (processing_status === 'completed') {
            stopPolling();
            setUploadProgress(null);
            await fetchDocuments();
            await loadAnalysisAndChat(docId);
            addToast({
              title: 'Analysis complete',
              description: 'AI summary, key points, and findings are ready.',
              variant: 'success',
            });
          } else if (processing_status === 'failed') {
            stopPolling();
            setUploadProgress(null);
            setAnalysis(null);
            setAnalysisError(error_message || 'Document processing failed.');
          }
        } catch (err) {
          stopPolling();
          setUploadProgress(null);
          setAnalysisError(getApiErrorMessage(err, 'Failed to check processing status.'));
        }
      }, 1500);
    },
    [addToast, documents, fetchDocuments, loadAnalysisAndChat, stopPolling, upsertDocument]
  );

  useEffect(() => {
    stopPolling();
    setAnalysis(null);
    setMessages([]);
    setConversations([]);
    setActiveConversationId(null);
    setAnalysisError('');
    if (!activeDoc) return;

    if (activeDoc.processing_status === 'completed') {
      loadAnalysisAndChat(activeDoc.id);
    } else if (activeDoc.processing_status === 'failed') {
      setAnalysisError(activeDoc.error_message || 'Document processing failed.');
    } else if (
      ['queued', 'extracting', 'analyzing', 'generating_insights', 'saving'].includes(
        activeDoc.processing_status
      )
    ) {
      pollStatusUntilDone(activeDoc.id);
    }
  }, [activeDoc?.id, activeDoc?.processing_status, loadAnalysisAndChat, pollStatusUntilDone, stopPolling]);

  const startAnalysisForDoc = async (docId) => {
    setAnalysisError('');
    setAnalysis(null);
    try {
      const res = await documentService.analyze(docId, true);
      upsertDocument({
        ...(documents.find((d) => d.id === docId) || { id: docId }),
        processing_status: res.data?.processing_status || 'queued',
        processing_stage: res.data?.processing_stage || 'Extracting document content',
        progress_percentage: res.data?.progress_percentage ?? 20,
        error_message: null,
      });
      pollStatusUntilDone(docId);
    } catch (err) {
      setAnalysisError(getApiErrorMessage(err, 'Could not start document analysis.'));
    }
  };

  const handleFile = async (file) => {
    if (!file) return;
    setValidationError('');
    setAnalysisError('');

    const ext = file.name.split('.').pop()?.toUpperCase() || '';
    if (!SUPPORTED_FORMATS.includes(ext)) {
      setValidationError(
        `Unsupported format ".${ext}". Supported formats: ${SUPPORTED_FORMATS.join(', ')}.`
      );
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      setValidationError(`${file.name} exceeds the 25 MB maximum file size.`);
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    setUploadProgress({
      name: file.name,
      percent: 0,
      stage: 'Uploading document',
    });

    try {
      const uploadRes = await documentService.upload(formData, (evt) => {
        if (evt.total) {
          const pct = Math.min(15, Math.max(2, Math.round((evt.loaded / evt.total) * 15)));
          setUploadProgress({
            name: file.name,
            percent: pct,
            stage: 'Uploading document',
          });
        }
      });

      const uploadedDoc = uploadRes.data;
      upsertDocument(uploadedDoc);
      setSelectedDocId(uploadedDoc.id);
      setUploadProgress(null);

      await startAnalysisForDoc(uploadedDoc.id);
    } catch (err) {
      setUploadProgress(null);
      setValidationError(getApiErrorMessage(err, 'Upload failed. Please try again.'));
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFile(file);
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) handleFile(file);
  };

  const handleExport = async (format) => {
    if (!activeDoc) return;
    try {
      const res = await documentService.exportAnalysis(activeDoc.id, format);
      const extMap = { markdown: 'md', text: 'txt', json: 'json' };
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activeDoc.original_filename.replace(/\.[^.]+$/, '')}_analysis.${extMap[format]}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      addToast({
        title: `Exported as ${format.toUpperCase()}`,
        description: 'Analysis downloaded successfully.',
        variant: 'success',
      });
    } catch (err) {
      addToast({
        title: 'Export failed',
        description: getApiErrorMessage(err, 'Could not export analysis.'),
      });
    }
  };

  const handleCopySummary = () => {
    if (!analysis?.quick_summary) return;
    navigator.clipboard?.writeText(analysis.quick_summary);
    addToast({
      title: 'Copied to clipboard',
      description: 'Executive summary copied.',
    });
  };

  const handleNewChat = async () => {
    if (!activeDoc || isSendingChat) return;
    setChatLoading(true);
    try {
      const res = await documentService.createConversation(activeDoc.id);
      const newConvId = res.data.conversation_id;
      setActiveConversationId(newConvId);
      setMessages(res.data.messages || []);
      sessionStorage.setItem(`docpoint_conv_${activeDoc.id}`, newConvId);
      const listRes = await documentService.listConversations(activeDoc.id);
      setConversations(Array.isArray(listRes.data) ? listRes.data : []);
      addToast({
        title: 'New chat started',
        description: 'Previous conversations remain saved in your history.',
      });
    } catch (err) {
      addToast({
        title: 'Could not start new chat',
        description: getApiErrorMessage(err),
      });
    } finally {
      setChatLoading(false);
    }
  };

  const handleSelectConversation = async (convId) => {
    if (!activeDoc || !convId || convId === activeConversationId || isSendingChat) return;
    setChatLoading(true);
    try {
      const res = await documentService.getChat(activeDoc.id, convId);
      setActiveConversationId(convId);
      setMessages(res.data.messages || []);
      sessionStorage.setItem(`docpoint_conv_${activeDoc.id}`, convId);
    } catch (err) {
      addToast({
        title: 'Could not load conversation',
        description: getApiErrorMessage(err),
      });
    } finally {
      setChatLoading(false);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const query = chatInput.trim();
    if (!query || !activeDoc || isSendingChat) return;

    const optimisticUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: query,
      references: [],
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setChatInput('');
    setIsSendingChat(true);

    try {
      const res = await documentService.chat(activeDoc.id, query, activeConversationId);
      const convId = res.data?.conversation_id;
      setMessages(res.data?.messages || []);
      if (convId) {
        setActiveConversationId(convId);
        sessionStorage.setItem(`docpoint_conv_${activeDoc.id}`, convId);
      }
      const listRes = await documentService.listConversations(activeDoc.id);
      setConversations(Array.isArray(listRes.data) ? listRes.data : []);
    } catch (err) {
      // Remove optimistic message on failure so user can retry cleanly
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setChatInput(query);
      addToast({
        title: 'Chat failed',
        description: getApiErrorMessage(err, 'Could not generate a reply.'),
      });
    } finally {
      setIsSendingChat(false);
    }
  };

  const isProcessing =
    activeDoc &&
    ['uploaded', 'queued', 'extracting', 'analyzing', 'generating_insights', 'saving'].includes(
      activeDoc.processing_status
    );

  const livePct = uploadProgress?.percent ?? activeDoc?.progress_percentage ?? 0;
  const liveStage = uploadProgress?.stage || activeDoc?.processing_stage || 'Processing';

  const primaryChartData = analysis?.spreadsheet_insights?.primary_chart_data || [];
  const primaryChartMetric = analysis?.spreadsheet_insights?.primary_chart_metric || '';
  const sheetStats = analysis?.spreadsheet_insights?.sheets?.[0] || null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Page Heading */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="text-center max-w-3xl mx-auto space-y-3"
      >
        <span className="inline-flex items-center px-3.5 py-1 rounded-full bg-peach-light dark:bg-teal border border-peach dark:border-teal-light text-xs font-bold uppercase tracking-widest text-teal dark:text-peach">
          Document Intelligence Workspace
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[2.75rem] text-teal dark:text-canvas leading-tight">
          Analyze Your Documents With AI
        </h1>
        <p className="text-base sm:text-lg text-teal/75 dark:text-sage-light">
          Upload any PDF, Word, or Excel file to generate real AI summaries, key points,
          definitions, findings, and grounded document Q&amp;A.
        </p>
      </motion.div>

      {/* Drag-and-Drop Upload Area + Real 6-Stage Progress */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.05 }}
        className="max-w-4xl mx-auto rounded-2xl bg-canvas-card/95 dark:bg-teal/75 backdrop-blur-sm border border-sage/60 dark:border-teal-light shadow-card p-6 sm:p-8 space-y-5"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv"
          onChange={handleFileInput}
          className="hidden"
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-all ${
            isDragging
              ? 'border-coral bg-peach-light/70 dark:bg-teal-deep/80 scale-[1.01]'
              : 'border-sage/75 dark:border-teal-light bg-canvas/85 dark:bg-teal-deep/50 hover:border-coral/75'
          }`}
        >
          <div className="w-14 h-14 rounded-2xl bg-peach-light dark:bg-teal border border-peach/70 dark:border-teal-light flex items-center justify-center mx-auto mb-4 shadow-soft">
            <UploadCloud className="w-7 h-7 text-coral" />
          </div>
          <h2 className="font-serif text-2xl text-teal dark:text-canvas">
            Drag &amp; drop your document here
          </h2>
          <p className="text-sm text-teal/70 dark:text-sage-light mt-1.5 mb-5">
            Supported formats: <span className="font-semibold">PDF, DOCX, DOC, XLSX, XLS, CSV</span> · Up to 25 MB per file
          </p>
          <Button
            type="button"
            variant="primary"
            size="lg"
            icon={UploadCloud}
            onClick={() => fileInputRef.current?.click()}
            disabled={Boolean(uploadProgress)}
          >
            Browse Files
          </Button>

          {validationError && (
            <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-coral/15 border border-coral/40 text-xs font-medium text-coral-dark dark:text-coral">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </div>

        {/* 6-Stage Real Backend Progress Indicator */}
        {(uploadProgress || isProcessing) && (
          <div className="p-5 rounded-2xl bg-sage-soft/75 dark:bg-teal-deep border border-sage/55 dark:border-teal-light space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Loader2 className="w-5 h-5 text-coral animate-spin shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-teal dark:text-canvas truncate">
                    {uploadProgress?.name || activeDoc?.original_filename}
                  </p>
                  <p className="text-xs font-medium text-coral-dark dark:text-peach">
                    {liveStage}
                  </p>
                </div>
              </div>
              <span className="text-sm font-bold text-teal dark:text-canvas shrink-0">
                {livePct}%
              </span>
            </div>

            <div className="h-2.5 rounded-full bg-sage/35 dark:bg-teal overflow-hidden">
              <div
                className="h-full bg-coral transition-all duration-300 rounded-full"
                style={{ width: `${livePct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
              {ANALYSIS_STAGES.map((stage) => {
                const done = livePct >= stage.minPct;
                const current = liveStage === stage.label && !done;
                return (
                  <div
                    key={stage.key}
                    className={`px-2.5 py-2 rounded-xl border text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                      done
                        ? 'bg-teal text-canvas border-teal'
                        : current
                          ? 'bg-peach-light dark:bg-teal/80 text-teal dark:text-peach border-coral'
                          : 'bg-canvas/70 dark:bg-teal/40 text-teal/60 dark:text-sage-light/70 border-sage/40 dark:border-teal-light/40'
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-coral shrink-0" />
                    ) : current ? (
                      <Loader2 className="w-3.5 h-3.5 text-coral animate-spin shrink-0" />
                    ) : (
                      <span className="w-2 h-2 rounded-full bg-sage/70 shrink-0" />
                    )}
                    <span className="truncate">{stage.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>

      {/* Empty State */}
      {!activeDoc && (
        <div className="max-w-3xl mx-auto rounded-2xl bg-canvas-card/90 dark:bg-teal/65 border border-sage/55 dark:border-teal-light p-8 text-center space-y-2">
          <h3 className="font-serif text-xl text-teal dark:text-canvas">
            No documents uploaded yet
          </h3>
          <p className="text-sm text-teal/75 dark:text-sage-light">
            Upload your first PDF, Word, or Excel file above to generate an AI analysis.
          </p>
        </div>
      )}

      {/* Main Analysis Results & Chat */}
      {activeDoc && (
        <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 min-w-0 space-y-6">
            <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-4 sm:p-6 lg:p-8 shadow-card space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-sage/35 dark:border-teal-light/40">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-coral">
                      {activeDoc.file_type} · {formatBytes(activeDoc.file_size)}
                    </span>
                    <StatusBadge status={activeDoc.processing_status} />
                    {analysis?.detected_document_type && (
                      <span className="px-2.5 py-0.5 rounded-full bg-peach-light dark:bg-teal-deep text-[11px] font-semibold text-teal dark:text-peach">
                        {analysis.detected_document_type}
                      </span>
                    )}
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl text-teal dark:text-canvas wrap-anywhere">
                    {analysis?.document_title || activeDoc.original_filename}
                  </h2>
                </div>

                {analysis && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="outline" size="sm" icon={Copy} onClick={handleCopySummary}>
                      Copy
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      icon={Download}
                      onClick={() => handleExport('markdown')}
                    >
                      Export .MD
                    </Button>
                    <Link to={`/document/${activeDoc.id}`}>
                      <Button variant="primary" size="sm" iconRight={ExternalLink}>
                        Full Report
                      </Button>
                    </Link>
                  </div>
                )}
              </div>

              {/* Failed State with Retry */}
              {analysisError && !isProcessing && (
                <div className="p-5 rounded-2xl bg-coral/10 border border-coral/40 space-y-3">
                  <div className="flex items-start gap-2.5 text-sm text-coral-dark dark:text-coral">
                    <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">Analysis could not be completed</p>
                      <p className="text-xs mt-1">{analysisError}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={RefreshCw}
                    onClick={() => startAnalysisForDoc(activeDoc.id)}
                  >
                    Retry Analysis
                  </Button>
                </div>
              )}

              {/* Loading / Processing */}
              {(analysisLoading || isProcessing) && !analysis && (
                <div className="py-12 text-center space-y-3">
                  <Loader2 className="w-8 h-8 text-coral animate-spin mx-auto" />
                  <p className="text-sm font-medium text-teal dark:text-sage-light">
                    {isProcessing ? `${liveStage} (${livePct}%)` : 'Loading analysis...'}
                  </p>
                </div>
              )}

              {/* Completed Analysis */}
              {analysis && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {RESULT_TABS.map((tab) => {
                      const Icon = tab.icon;
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                            isActive
                              ? 'bg-teal text-canvas border-teal shadow-soft'
                              : 'bg-canvas dark:bg-teal-deep/60 text-teal/80 dark:text-sage-light border-sage/45 dark:border-teal-light/50 hover:border-coral/70'
                          }`}
                        >
                          <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-coral' : ''}`} />
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeTab}
                      {...tabContentTransition}
                      className="rounded-2xl bg-canvas dark:bg-teal-deep/80 border border-sage/45 dark:border-teal-light/50 p-5 sm:p-6 min-h-[240px] space-y-5"
                    >
                    {activeTab === 'executive' && (
                      <div className="space-y-4">
                        <p className="text-sm sm:text-base text-teal/90 dark:text-sage-light leading-relaxed">
                          {analysis.quick_summary}
                        </p>

                        {analysis.keywords?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-2">
                            {analysis.keywords.map((kw, i) => (
                              <span
                                key={`${kw}-${i}`}
                                className="px-2.5 py-1 rounded-full bg-sage-soft dark:bg-teal text-[11px] font-semibold text-teal dark:text-sage-light"
                              >
                                #{kw}
                              </span>
                            ))}
                          </div>
                        )}

                        {primaryChartData.length > 0 && (
                          <div className="pt-4 border-t border-sage/30 dark:border-teal-light/40 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold uppercase tracking-wider text-coral">
                                Excel / CSV Intelligence · {primaryChartMetric || 'Metrics'}
                              </p>
                              {sheetStats && (
                                <span className="text-xs text-teal/70 dark:text-sage-light">
                                  {sheetStats.total_rows} rows · {sheetStats.total_columns} cols ·{' '}
                                  {sheetStats.total_missing_values} missing ·{' '}
                                  {sheetStats.duplicate_rows || 0} duplicates
                                </span>
                              )}
                            </div>
                            <div className="h-52 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={primaryChartData}>
                                  <XAxis dataKey="label" stroke="#9DBEB8" fontSize={11} />
                                  <YAxis stroke="#9DBEB8" fontSize={11} />
                                  <RechartsTooltip />
                                  <Bar dataKey="value" fill="#FF8882" radius={[6, 6, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                            {sheetStats?.observations?.length > 0 && (
                              <ul className="space-y-1 text-xs text-teal/80 dark:text-sage-light pt-1">
                                {sheetStats.observations.map((obs, idx) => (
                                  <li key={idx}>• {obs}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'keyPoints' && (
                      <ul className="space-y-2.5">
                        {(analysis.key_points || []).map((kp, i) => (
                          <li
                            key={`${kp.text}-${i}`}
                            className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-sage-soft/60 dark:bg-teal/60 border border-sage/35 dark:border-teal-light/40"
                          >
                            <span className="text-sm text-teal/90 dark:text-canvas">{kp.text}</span>
                            {kp.reference && (
                              <span className="px-2 py-0.5 rounded-md bg-peach-light dark:bg-teal-deep text-[11px] font-semibold text-teal dark:text-peach shrink-0">
                                {kp.reference}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {activeTab === 'detailed' && (
                      <div className="space-y-5">
                        <p className="text-sm sm:text-base text-teal/90 dark:text-sage-light leading-relaxed whitespace-pre-line">
                          {analysis.detailed_summary}
                        </p>

                        {analysis.important_facts_and_figures?.length > 0 && (
                          <div className="space-y-2 pt-3 border-t border-sage/30 dark:border-teal-light/40">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-coral">
                              Facts, Dates &amp; Figures
                            </h4>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              {analysis.important_facts_and_figures.map((ff, i) => (
                                <div
                                  key={`${ff.fact}-${i}`}
                                  className="p-3 rounded-xl bg-sage-soft/55 dark:bg-teal/60 border border-sage/35 dark:border-teal-light/40 text-xs"
                                >
                                  <p className="font-semibold text-teal dark:text-canvas">
                                    {ff.fact}
                                  </p>
                                  <p className="text-coral-dark dark:text-peach mt-0.5">
                                    {ff.value} {ff.reference ? `(${ff.reference})` : ''}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {analysis.action_items?.length > 0 && (
                          <div className="space-y-2 pt-3 border-t border-sage/30 dark:border-teal-light/40">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-coral">
                              Action Items
                            </h4>
                            <ul className="space-y-2">
                              {analysis.action_items.map((a, i) => (
                                <li
                                  key={`${a.action}-${i}`}
                                  className="text-xs sm:text-sm text-teal/85 dark:text-sage-light flex items-start justify-between gap-2"
                                >
                                  <span>
                                    • {a.action}{' '}
                                    {a.owner ? (
                                      <span className="text-teal/60 dark:text-peach">
                                        ({a.owner})
                                      </span>
                                    ) : null}
                                  </span>
                                  {a.reference && (
                                    <span className="text-[11px] text-teal/60 dark:text-sage-light shrink-0">
                                      {a.reference}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'topicsDefs' && (
                      <div className="space-y-5">
                        {analysis.main_topics?.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-coral">
                              Main Topics
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {analysis.main_topics.map((t, i) => (
                                <div
                                  key={`${t.term}-${i}`}
                                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-peach-light/80 dark:bg-teal border border-peach dark:border-teal-light"
                                >
                                  <Tag className="w-3.5 h-3.5 text-coral" />
                                  <span className="text-xs font-semibold text-teal dark:text-canvas">
                                    {t.term}
                                  </span>
                                  {t.reference && (
                                    <span className="text-[11px] text-teal/65 dark:text-sage-light">
                                      · {t.reference}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {analysis.important_definitions?.length > 0 && (
                          <div className="space-y-2.5 pt-2 border-t border-sage/30 dark:border-teal-light/40">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-coral">
                              Important Definitions
                            </h4>
                            {analysis.important_definitions.map((item, i) => (
                              <div
                                key={`${item.term}-${i}`}
                                className="p-3.5 rounded-xl bg-sage-soft/55 dark:bg-teal/55 border border-sage/40 dark:border-teal-light/40"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-xs font-bold text-teal dark:text-peach">
                                    {item.term}
                                  </p>
                                  {item.reference && (
                                    <span className="text-[11px] text-teal/65 dark:text-sage-light">
                                      {item.reference}
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs sm:text-sm text-teal/80 dark:text-sage-light mt-1">
                                  {item.definition}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {activeTab === 'findings' && (
                      <div className="space-y-5">
                        <ul className="space-y-2.5">
                          {(analysis.findings || []).map((f, i) => (
                            <li
                              key={`${f.statement}-${i}`}
                              className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-peach-light/55 dark:bg-teal/55 border border-peach/60 dark:border-teal-light/40 text-sm text-teal/90 dark:text-canvas"
                            >
                              <div className="flex items-start gap-2.5">
                                <CheckCircle2 className="w-4 h-4 text-coral shrink-0 mt-0.5" />
                                <span>{f.statement}</span>
                              </div>
                              {f.reference && (
                                <span className="px-2 py-0.5 rounded-md bg-canvas dark:bg-teal-deep text-[11px] font-semibold text-teal dark:text-peach shrink-0">
                                  {f.reference}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>

                        {analysis.important_qna?.length > 0 && (
                          <div className="space-y-2.5 pt-3 border-t border-sage/30 dark:border-teal-light/40">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-coral">
                              Key Questions &amp; Answers
                            </h4>
                            {analysis.important_qna.map((qa, i) => (
                              <div
                                key={`${qa.question}-${i}`}
                                className="p-3.5 rounded-xl bg-sage-soft/55 dark:bg-teal/55 border border-sage/40 dark:border-teal-light/40 space-y-1"
                              >
                                <p className="text-xs font-bold text-teal dark:text-canvas">
                                  Q: {qa.question}
                                </p>
                                <p className="text-xs sm:text-sm text-teal/80 dark:text-sage-light">
                                  A: {qa.answer}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        {analysis.limitations?.length > 0 && (
                          <div className="p-3.5 rounded-xl bg-coral/10 border border-coral/35 text-xs text-coral-dark dark:text-coral space-y-1">
                            <p className="font-bold uppercase tracking-wider">Limitations</p>
                            {analysis.limitations.map((lim, i) => (
                              <p key={i}>• {lim}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    </motion.div>
                  </AnimatePresence>

                  {analysis.source_references?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                      <span className="font-semibold text-teal/70 dark:text-sage-light mr-1">
                        Sources:
                      </span>
                      {analysis.source_references.map((ref, i) => (
                        <span
                          key={`${ref}-${i}`}
                          className="px-2 py-0.5 rounded-md bg-peach-light/70 dark:bg-teal-deep text-[11px] font-medium text-teal dark:text-peach"
                        >
                          {ref}
                        </span>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Grounded RAG Document Chat with + New Chat & Typing Indicator */}
            {analysis && (
              <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-4 sm:p-6 lg:p-8 shadow-soft space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sage/35 dark:border-teal-light/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquareText className="w-5 h-5 text-coral shrink-0" />
                    <div className="min-w-0">
                      <h3 className="font-serif text-xl text-teal dark:text-canvas leading-none">
                        Document Chat
                      </h3>
                      <span className="text-[11px] font-medium text-teal/65 dark:text-sage-light">
                        Grounded Q&amp;A with citations
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {conversations.length > 1 && (
                      <select
                        value={activeConversationId || ''}
                        onChange={(e) => handleSelectConversation(e.target.value)}
                        aria-label="Select conversation"
                        disabled={isSendingChat || chatLoading}
                        className="h-10 sm:h-9 px-3 rounded-xl border border-sage/70 dark:border-teal-light bg-canvas dark:bg-teal-deep text-xs font-medium text-teal dark:text-canvas w-full sm:w-auto sm:max-w-[210px]"
                      >
                        {conversations.map((conv) => (
                          <option key={conv.conversation_id} value={conv.conversation_id}>
                            {conv.title} ({conv.message_count})
                          </option>
                        ))}
                      </select>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      icon={MessageSquarePlus}
                      onClick={handleNewChat}
                      disabled={isSendingChat || chatLoading}
                      className="min-h-[40px] sm:min-h-0"
                    >
                      + New Chat
                    </Button>
                  </div>
                </div>

                {/* Chat Message Area */}
                <div className="space-y-3 max-h-[60dvh] sm:max-h-80 overflow-y-auto pr-1">
                  {chatLoading ? (
                    <div className="py-8 text-center">
                      <Loader2 className="w-5 h-5 text-coral animate-spin mx-auto" />
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <motion.div
                        key={msg.id}
                        {...messageEntrance}
                        className={`p-3.5 rounded-xl text-sm wrap-anywhere ${
                          msg.role === 'user'
                            ? 'bg-teal text-canvas ml-3 sm:ml-8'
                            : 'bg-sage-soft/70 dark:bg-teal-deep text-teal dark:text-sage-light mr-3 sm:mr-8 border border-sage/40 dark:border-teal-light/40'
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-line">{msg.content}</p>
                        {msg.references?.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2">
                            {msg.references.map((ref) => (
                              <span
                                key={ref}
                                className="px-2 py-0.5 rounded-md bg-peach-light dark:bg-teal text-[10px] font-semibold text-teal dark:text-peach"
                              >
                                {ref}
                              </span>
                            ))}
                            {msg.retrieval_mode && (
                              <span className="text-[10px] text-teal/60 dark:text-sage-light/70 ml-1">
                                ({msg.retrieval_mode === 'vector_embedding' ? 'Vector RAG' : 'Keyword fallback'})
                              </span>
                            )}
                          </div>
                        )}
                      </motion.div>
                    ))
                  )}

                  {/* Animated 3-dot AI Processing Indicator */}
                  <AnimatePresence>
                    {isSendingChat && (
                      <motion.div
                        key="ai-thinking-indicator"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18 }}
                        className="mr-3 sm:mr-8 p-3.5 rounded-xl bg-sage-soft/80 dark:bg-teal-deep border border-sage/50 dark:border-teal-light/50 inline-flex items-center gap-3"
                        aria-live="polite"
                      >
                        <span className="inline-flex items-center gap-1">
                          {[0, 1, 2].map((dot) => (
                            <motion.span
                              key={dot}
                              animate={{ y: [0, -4, 0], opacity: [0.45, 1, 0.45] }}
                              transition={{
                                duration: 0.75,
                                repeat: Infinity,
                                delay: dot * 0.15,
                                ease: 'easeInOut',
                              }}
                              className="w-2 h-2 rounded-full bg-coral"
                            />
                          ))}
                        </span>
                        <span className="text-xs font-semibold text-teal dark:text-peach">
                          DocPoint AI is thinking...
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div ref={chatEndRef} />
                </div>

                <form onSubmit={handleSendChat} className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-end">
                  <textarea
                    rows={2}
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendChat(e);
                      }
                    }}
                    placeholder={`Ask a question about ${activeDoc.original_filename}...`}
                    disabled={isSendingChat || chatLoading}
                    className="flex-1 min-h-[44px] max-h-32 px-4 py-2.5 rounded-xl border border-sage/70 dark:border-teal-light bg-canvas dark:bg-teal-deep text-sm text-teal dark:text-canvas focus:outline-none focus:border-coral disabled:opacity-60 resize-y"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    icon={Send}
                    disabled={isSendingChat || chatLoading || !chatInput.trim()}
                    className="min-h-[44px] sm:w-auto w-full shrink-0"
                  >
                    Ask
                  </Button>
                </form>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-4 min-w-0 space-y-6">
            <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-6 shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg text-teal dark:text-canvas">
                  Your Documents
                </h3>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-coral-dark dark:text-coral hover:underline"
                >
                  <History className="w-3.5 h-3.5" />
                  All History
                </Link>
              </div>

              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {documents.map((doc) => {
                  const isSelected = doc.id === activeDoc.id;
                  const isSheet = ['XLSX', 'XLS', 'CSV'].includes(doc.file_type);
                  return (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setSelectedDocId(doc.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-peach-light/75 dark:bg-teal-deep border-coral shadow-soft'
                          : 'bg-canvas dark:bg-teal-deep/45 border-sage/40 dark:border-teal-light/40 hover:border-sage'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isSheet ? (
                          <FileSpreadsheet className="w-4 h-4 text-coral shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-teal dark:text-peach shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-teal dark:text-canvas truncate">
                            {doc.original_filename}
                          </p>
                          <p className="text-[11px] text-teal/65 dark:text-sage-light">
                            {doc.file_type} · {formatBytes(doc.file_size)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={doc.processing_status} />
                    </button>
                  );
                })}
              </div>
            </div>

            {analysis && (
              <div className="rounded-2xl bg-canvas-card/95 dark:bg-teal/75 border border-sage/60 dark:border-teal-light p-6 shadow-soft space-y-3">
                <h3 className="font-serif text-lg text-teal dark:text-canvas">
                  Download Analysis
                </h3>
                <p className="text-xs text-teal/70 dark:text-sage-light">
                  Export summaries, key points, and definitions for {activeDoc.original_filename}.
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleExport('markdown')}>
                    .MD
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleExport('text')}>
                    .TXT
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => handleExport('json')}>
                    .JSON
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
