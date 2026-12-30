import { KEY_LOG_EXTENSION, KEY_LOG_MAX_BYTES } from './constants';
import type { KeyLogFile } from '../types';

export type KeyLogResult =
  | { ok: true; data: KeyLogFile }
  | { ok: false; error: string };

const KEY_LOG_NAME_MAX = 200;

export function newKeyLogId(): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `log-${random}`;
}

/** Validates a key-log object (already read) before it is stored in a submission. */
export function validateKeyLog(input: unknown): KeyLogResult {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Choose a .log file to attach.' };
  }
  const candidate = input as Partial<KeyLogFile>;
  const name = typeof candidate.name === 'string' ? candidate.name.trim() : '';
  const content = typeof candidate.content === 'string' ? candidate.content : '';

  if (!name) return { ok: false, error: 'The key-log file needs a name.' };
  if (name.length > KEY_LOG_NAME_MAX) {
    return { ok: false, error: 'Keep the key-log file name under 200 characters.' };
  }
  if (!name.toLowerCase().endsWith(KEY_LOG_EXTENSION)) {
    return { ok: false, error: 'Only .log files are accepted as key logs.' };
  }
  if (content.includes('\u0000')) {
    return { ok: false, error: 'This doesn’t look like a text log file. Upload a plain-text .log file.' };
  }
  const bytes = new Blob([content]).size;
  if (bytes === 0) {
    return { ok: false, error: 'That .log file is empty. Upload a log with the key lines from your run.' };
  }
  if (bytes > KEY_LOG_MAX_BYTES) {
    return { ok: false, error: `Keep the .log file under ${formatBytes(KEY_LOG_MAX_BYTES)}.` };
  }

  const id =
    typeof candidate.id === 'string' && candidate.id.trim() && candidate.id.length <= 64
      ? candidate.id
      : newKeyLogId();

  return {
    ok: true,
    data: {
      id,
      name,
      size: bytes,
      content,
      uploadedAt:
        typeof candidate.uploadedAt === 'string' && candidate.uploadedAt
          ? candidate.uploadedAt
          : new Date().toISOString(),
    },
  };
}

/** Reads a browser File object and validates it as a key log. */
export async function readKeyLogFile(file: File): Promise<KeyLogResult> {
  if (!file.name.toLowerCase().endsWith(KEY_LOG_EXTENSION)) {
    return { ok: false, error: 'Only .log files are accepted as key logs.' };
  }
  if (file.size === 0) {
    return { ok: false, error: 'That .log file is empty. Upload a log with the key lines from your run.' };
  }
  if (file.size > KEY_LOG_MAX_BYTES) {
    return {
      ok: false,
      error: `That file is ${formatBytes(file.size)}. Keep the .log file under ${formatBytes(KEY_LOG_MAX_BYTES)}.`,
    };
  }

  let content: string;
  try {
    content = await file.text();
  } catch {
    return { ok: false, error: 'Couldn’t read that file. Try choosing it again.' };
  }

  return validateKeyLog({
    name: file.name,
    size: file.size,
    content,
    uploadedAt: new Date().toISOString(),
  });
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb >= 10 ? Math.round(kb) : kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function keyLogLineCount(content: string): number {
  if (!content) return 0;
  return content.split(/\r\n|\r|\n/).length;
}

export function downloadKeyLog(keyLog: { name: string; content: string }): void {
  const blob = new Blob([keyLog.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = keyLog.name;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
