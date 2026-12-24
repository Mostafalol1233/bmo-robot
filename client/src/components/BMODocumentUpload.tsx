import { useEffect, useRef, useState } from 'react';
import { MAX_DOCUMENT_BYTES } from '@shared/document-limits';

interface DocSummary {
  id: string;
  name: string;
  page_count: number;
  chunk_count: number;
  created_at: string;
}

interface BMODocumentUploadProps {
  onUploaded: (doc: { id: string; name: string }) => void;
  onClose: () => void;
}

/** Drop a PDF in and BMO can read, summarise and explain it in conversation. */
export default function BMODocumentUpload({ onUploaded, onClose }: BMODocumentUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<DocSummary[]>([]);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      const response = await fetch('/api/bmo/documents?owner=public');
      const data = await response.json();
      setDocuments(Array.isArray(data.documents) ? data.documents : []);
    } catch {
      setStatus('Could not load your documents.');
    }
  };

  useEffect(() => { void load(); }, []);

  const upload = async (file: File) => {
    if (file.size > MAX_DOCUMENT_BYTES) {
      setStatus('Choose a document that is 3 MB or smaller.');
      return;
    }
    setLoading(true);
    setStatus(`Reading ${file.name}...`);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const response = await fetch('/api/bmo/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: file.name, type: file.type, base64, owner: 'public' }),
      });
      const data = await response.json();
      if (!response.ok) {
        setStatus(data.error || 'Could not read that file. Try a PDF or text file.');
        return;
      }
      setStatus(`${data.name}: ${data.pages} pages ready!`);
      onUploaded({ id: data.id, name: data.name });
      await load();
    } catch {
      setStatus('Upload failed. Check that document storage is configured.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-background/95 p-4" role="dialog" aria-modal="true" aria-label="BMO documents">
      <div className="w-full max-w-lg rounded-3xl border-4 border-primary/60 bg-card p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="pixel-text text-sm text-foreground">BMO LIBRARY</p>
            <p className="mt-1 text-xs text-muted-foreground">Give BMO a PDF and ask him anything about it.</p>
          </div>
          <button onClick={onClose} className="min-h-[44px] min-w-[44px] rounded-lg text-sm font-bold text-muted-foreground hover:text-foreground" aria-label="Close document panel">X</button>
        </div>

        <button
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className="bmo-doc-dropzone flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-4 border-dashed border-primary/40 bg-background/60 text-center transition-colors hover:bg-primary/10 disabled:opacity-60"
        >
          <span className="pixel-text text-xs">{loading ? 'READING...' : 'CHOOSE A PDF OR TEXT FILE'}</span>
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.txt,.md,.csv,application/pdf,text/plain"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = '';
          }}
        />

        {status && <p className="mt-3 text-xs text-primary">{status}</p>}

        {documents.length > 0 && (
          <div className="mt-4 max-h-52 space-y-2 overflow-y-auto">
            <p className="pixel-text text-[10px] text-muted-foreground">READY TO TALK ABOUT</p>
            {documents.map((doc) => (
              <button
                key={doc.id}
                onClick={() => { onUploaded({ id: doc.id, name: doc.name }); onClose(); }}
                className="flex w-full items-center justify-between rounded-xl border-2 border-primary/30 px-3 py-2 text-left text-xs text-foreground hover:bg-primary/10"
              >
                <span className="truncate">{doc.name}</span>
                <span className="shrink-0 text-muted-foreground">{doc.page_count}p</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
