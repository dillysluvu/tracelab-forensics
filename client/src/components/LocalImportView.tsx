import { useEffect, useState } from 'react';
import { FileUp, FolderOpen, Import, RefreshCw } from 'lucide-react';
import { api } from '../api';
import { importBrowserFiles } from '../cloudStore';
import type { Challenge, LocalWorkspaceEntry, RuntimeMode } from '../types';

interface LocalImportViewProps {
  runtimeMode: RuntimeMode;
  onImported: (c: Challenge) => void;
  onOpenLabs: () => void;
}

export function LocalImportView({ runtimeMode, onImported, onOpenLabs }: LocalImportViewProps) {
  const [items, setItems] = useState<LocalWorkspaceEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [importingPath, setImportingPath] = useState<string | null>(null);
  const [importingBrowser, setImportingBrowser] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const scan = async () => {
    if (runtimeMode !== 'local') return;
    setLoading(true);
    try {
      const res = await api.localScan();
      setItems(res.items);
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    scan();
  }, [runtimeMode]);

  const handleImport = async (relPath: string) => {
    setImportingPath(relPath);
    setFeedback(null);
    try {
      const res = await api.localImport(relPath);
      onImported(res.item);
      setFeedback({
        ok: true,
        text: `Đã nhập "${res.item.title_vi}" kèm phân tích Triage (${res.item.track}) vào Phòng Lab.`,
      });
      await scan();
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setImportingPath(null);
    }
  };

  const handleBrowserPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setImportingBrowser(true);
    setFeedback(null);
    try {
      const created = await importBrowserFiles(fileList);
      onImported(created);
      setFeedback({
        ok: true,
        text: `Đã phân tích ${fileList.length} tệp ngay trên trình duyệt và lưu "${created.title_vi}" (${created.track}) vào Phòng Lab.`,
      });
      e.target.value = '';
    } catch (err) {
      setFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setImportingBrowser(false);
    }
  };

  if (runtimeMode === 'vercel-cloud') {
    return (
      <section aria-label="Nhập tệp CTF từ trình duyệt" style={{ display: 'grid', gap: '1rem' }}>
        <div className="panel" style={{ display: 'grid', gap: '0.75rem' }}>
          <div style={{ display: 'grid', gap: '0.2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileUp size={17} style={{ color: 'var(--accent)' }} />
              <strong style={{ fontSize: '0.96rem' }}>Chọn tệp CTF (README.txt, PCAP, ảnh, ZIP...)</strong>
            </div>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
              Triage 4 KB đầu ngay trên trình duyệt — không tải file lên server.
            </p>
          </div>
          <input
            type="file"
            multiple
            aria-label="Chọn tệp CTF từ máy để phân tích và thêm vào Phòng Lab"
            className="input"
            onChange={handleBrowserPick}
            disabled={importingBrowser}
          />
        </div>

        {feedback && (
          <div className={`alert ${feedback.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span>{feedback.text}</span>
            {feedback.ok && (
              <button type="button" className="btn btn-sm" onClick={onOpenLabs}>
                Mở Phòng Lab
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section aria-label="Nhập bài CTF có sẵn trên máy" style={{ display: 'grid', gap: '1rem' }}>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <p style={{ fontSize: '0.86rem' }}>
          Quét chỉ-đọc <code className="md-inline-code">/home/uyvu/Documents/CTF</code> ({items.length} mục)
        </p>
        <button type="button" className="btn btn-sm" onClick={scan} disabled={loading}>
          <RefreshCw size={14} />
          <span>{loading ? 'Đang quét...' : 'Quét lại'}</span>
        </button>
      </div>

      {feedback && (
        <div className={`alert ${feedback.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span>{feedback.text}</span>
          {feedback.ok && (
            <button type="button" className="btn btn-sm" onClick={onOpenLabs}>
              Mở Phòng Lab
            </button>
          )}
        </div>
      )}

      <div className="grid-auto">
        {items.map((item) => (
          <article key={item.relPath} className="panel" style={{ display: 'grid', gap: '0.6rem', alignContent: 'space-between' }}>
            <div style={{ display: 'grid', gap: '0.32rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="badge badge-track">{item.type === 'directory' ? 'Thư mục' : 'Tệp'}</span>
                <span className={`badge badge-${item.difficulty}`}>{item.difficulty}</span>
              </div>
              <h3 style={{ margin: 0, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <FolderOpen size={15} style={{ color: 'var(--evidence)', flexShrink: 0 }} />
                <span>{item.title}</span>
              </h3>
              <p className="line-clamp-2" style={{ margin: 0, fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
                {item.description}
              </p>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                {item.files.map((f) => `${f.name} (${(f.size / (1024 * 1024)).toFixed(2)} MB)`).join(' · ')}
              </div>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${item.alreadyImported ? '' : 'btn-primary'}`}
              style={{ justifySelf: 'start' }}
              onClick={() => handleImport(item.relPath)}
              disabled={importingPath === item.relPath}
            >
              <Import size={14} />
              <span>
                {importingPath === item.relPath
                  ? 'Đang nhập...'
                  : item.alreadyImported
                    ? 'Cập nhật lại'
                    : 'Nhập vào Lab'}
              </span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
