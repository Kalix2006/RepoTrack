import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Copy, Download, FileText, Loader2, RotateCw } from 'lucide-react';
import { fetchKeyLog } from '../lib/backend';
import { downloadKeyLog, formatBytes, keyLogLineCount } from '../lib/keyLog';
import { cn, formatDateTime } from '../lib/utils';
import { useToast } from '../store/ToastContext';
import type { KeyLogFile, KeyLogMeta } from '../types';

interface KeyLogViewerProps {
  logs: KeyLogMeta[];
}

function inlineContent(logs: KeyLogMeta[]): Record<string, KeyLogFile> {
  const result: Record<string, KeyLogFile> = {};
  for (const log of logs) {
    if (typeof log.content === 'string') {
      result[log.id] = { ...log, content: log.content };
    }
  }
  return result;
}

/**
 * Read-only viewer for the `.log` files a student attached to a submission.
 * The offline demo embeds the text inline; production fetches each file on demand
 * through the `key-log` Edge Function. Text is always rendered inside <pre>, never as HTML.
 */
export function KeyLogViewer({ logs }: KeyLogViewerProps) {
  const toast = useToast();
  const [activeId, setActiveId] = useState(() => logs[0]?.id ?? '');
  const [loaded, setLoaded] = useState<Record<string, KeyLogFile>>(() => inlineContent(logs));
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const inFlight = useRef<Set<string>>(new Set());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Keep tabs in sync when logs are added or removed (e.g. after a background refresh).
  useEffect(() => {
    setLoaded((previous) => {
      let changed = false;
      const next = { ...previous };
      for (const log of logs) {
        if (typeof log.content === 'string' && next[log.id]?.content !== log.content) {
          next[log.id] = { ...log, content: log.content };
          changed = true;
        }
      }
      return changed ? next : previous;
    });
    setActiveId((current) => (logs.some((log) => log.id === current) ? current : (logs[0]?.id ?? '')));
  }, [logs]);

  const active = logs.find((log) => log.id === activeId) ?? logs[0] ?? null;
  const activeContent = active ? loaded[active.id]?.content : undefined;

  const loadLog = useCallback(async (id: string) => {
    if (inFlight.current.has(id)) return;
    inFlight.current.add(id);
    setLoadingId(id);
    setErrors((previous) => {
      if (!(id in previous)) return previous;
      const next = { ...previous };
      delete next[id];
      return next;
    });
    try {
      const result = await fetchKeyLog(id);
      if (!mounted.current) return;
      if (result.ok) {
        setLoaded((previous) => ({ ...previous, [id]: result.data }));
      } else {
        setErrors((previous) => ({ ...previous, [id]: result.error }));
      }
    } catch {
      if (mounted.current) {
        setErrors((previous) => ({
          ...previous,
          [id]: 'Couldn’t load this key log. Check your connection and try again.',
        }));
      }
    } finally {
      inFlight.current.delete(id);
      if (mounted.current) {
        setLoadingId((current) => (current === id ? null : current));
      }
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    if (typeof active.content === 'string') return;
    if (loaded[active.id] || errors[active.id] || inFlight.current.has(active.id)) return;
    void loadLog(active.id);
  }, [active, loaded, errors, loadLog]);

  if (!active) {
    return (
      <div className="keylog-empty">
        <span className="keylog-empty__icon" aria-hidden="true">
          <FileText size={18} />
        </span>
        <div>
          <div className="keylog-empty__title">No key logs attached</div>
          <p className="keylog-empty__text">
            The student didn’t upload any <code>.log</code> files with this submission.
          </p>
        </div>
      </div>
    );
  }

  const lines = activeContent !== undefined ? keyLogLineCount(activeContent) : null;
  const isLoading = loadingId === active.id;
  const error = errors[active.id];

  const handleCopy = async () => {
    if (activeContent === undefined) return;
    try {
      await navigator.clipboard.writeText(activeContent);
      setCopiedId(active.id);
      toast.info('Key log copied', `${active.name} is on your clipboard.`);
      window.setTimeout(() => setCopiedId((current) => (current === active.id ? null : current)), 1600);
    } catch {
      toast.error('Couldn’t copy automatically', 'Select the log text and copy it manually.');
    }
  };

  const handleDownload = () => {
    if (activeContent === undefined) return;
    downloadKeyLog({ name: active.name, content: activeContent });
    toast.success('Key log downloaded', `${active.name} is in your downloads.`);
  };

  const copied = copiedId === active.id;

  return (
    <div className="keylog">
      {logs.length > 1 ? (
        <div className="keylog-tabs" role="tablist" aria-label="Attached key logs">
          {logs.map((log, index) => {
            const isActive = log.id === active.id;
            const hasError = Boolean(errors[log.id]);
            return (
              <button
                key={log.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={cn('keylog-tab', isActive && 'is-active', hasError && 'is-error')}
                onClick={() => setActiveId(log.id)}
                title={log.name}
              >
                <FileText size={13} aria-hidden="true" />
                <span className="keylog-tab__label">
                  <span className="keylog-tab__index">{index + 1}.</span> {log.name}
                </span>
                <span className="keylog-tab__size">{formatBytes(log.size)}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="keylog__bar">
        <div className="keylog__file">
          <span className="keylog__icon" aria-hidden="true">
            <FileText size={18} />
          </span>
          <div className="keylog__copy">
            <div className="keylog__name">{active.name}</div>
            <div className="keylog__meta">
              {formatBytes(active.size)}
              {lines !== null ? ` · ${lines} line${lines === 1 ? '' : 's'}` : ''}
              {active.uploadedAt ? ` · uploaded ${formatDateTime(active.uploadedAt)}` : ''}
            </div>
          </div>
        </div>
        <div className="keylog__actions">
          <button
            type="button"
            className="btn-rt btn-rt--outline btn-rt--sm"
            onClick={() => void handleCopy()}
            disabled={activeContent === undefined}
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            className="btn-rt btn-rt--outline btn-rt--sm"
            onClick={handleDownload}
            disabled={activeContent === undefined}
          >
            <Download size={14} aria-hidden="true" />
            Download
          </button>
        </div>
      </div>

      {activeContent !== undefined ? (
        <pre className="keylog__viewer" tabIndex={0} aria-label={`Key log contents of ${active.name}`}>
          <code>{activeContent}</code>
        </pre>
      ) : error ? (
        <div className="keylog-state keylog-state--error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <span className="keylog-state__text">{error}</span>
          <button
            type="button"
            className="btn-rt btn-rt--outline btn-rt--sm"
            onClick={() => void loadLog(active.id)}
            disabled={isLoading}
          >
            {isLoading ? (
              <Loader2 size={14} className="spin" aria-hidden="true" />
            ) : (
              <RotateCw size={14} aria-hidden="true" />
            )}
            Retry
          </button>
        </div>
      ) : (
        <div className="keylog-state" role="status">
          <Loader2 size={16} className="spin" aria-hidden="true" />
          <span className="keylog-state__text">Loading key log…</span>
        </div>
      )}
    </div>
  );
}
