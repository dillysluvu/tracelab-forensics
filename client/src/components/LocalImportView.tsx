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
      <section aria-labelledby="local-heading" style={{ display: 'grid', gap: '1rem' }}>
        <div className="page-header">
          <div>
            <h2 id="local-heading">Nhập & Triage tệp CTF từ máy của bạn</h2>
            <p>
              Trên bản web công khai (Vercel), tệp của bạn được phân tích <strong>100% trên trình duyệt</strong> (chỉ đọc 4 KB đầu để nhận diện Magic Bytes và tách thông tin từ <code className="md-inline-code">README.txt</code>, không tải file nặng lên server).
            </p>
          </div>
        </div>

        <div className="panel" style={{ display: 'grid', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FileUp size={18} style={{ color: 'var(--accent)' }} />
            <strong>Chọn các tệp của một bài CTF (vd: README.txt + capture.pcapng / ảnh / zip)</strong>
          </div>
          <input
            type="file"
            multiple
            aria-label="Chọn tệp CTF từ máy để phân tích và thêm vào Phòng Lab"
            className="input"
            onChange={handleBrowserPick}
            disabled={importingBrowser}
          />
          <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
            Mẹo: Khi chọn cùng lúc <code className="md-inline-code">README.txt</code> và tệp chứng cứ, TraceLab tự trích tên bài, độ khó, định dạng Flag và phân loại nhánh học tương ứng.
          </div>
        </div>

        {feedback && (
          <div className={`alert ${feedback.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span>{feedback.text}</span>
            {feedback.ok && (
              <button type="button" className="btn btn-sm" onClick={onOpenLabs}>
                Mở trong Phòng Lab
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  return (
    <section aria-labelledby="local-heading" style={{ display: 'grid', gap: '1rem' }}>
      <div className="page-header">
        <div>
          <h2 id="local-heading">Nhập bài CTF có sẵn trên máy</h2>
          <p>
            Quét chỉ-đọc thư mục <code className="md-inline-code">/home/uyvu/Documents/CTF</code> để đưa các bài bạn đã tải về (như CTQ1) vào học trực tiếp trong TraceLab mà không sửa đổi tệp gốc.
          </p>
        </div>
        <button type="button" className="btn" onClick={scan} disabled={loading}>
          <RefreshCw size={15} />
          <span>{loading ? 'Đang quét...' : 'Quét lại thư mục'}</span>
        </button>
      </div>

      {feedback && (
        <div className={`alert ${feedback.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{feedback.text}</span>
          {feedback.ok && (
            <button type="button" className="btn btn-sm" onClick={onOpenLabs}>
              Mở trong Phòng Lab
            </button>
          )}
        </div>
      )}

      <div className="grid-auto">
        {items.map((item) => (
          <article key={item.relPath} className="panel" style={{ display: 'grid', gap: '0.65rem', alignContent: 'space-between' }}>
            <div style={{ display: 'grid', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                <span className="badge badge-track">{item.type === 'directory' ? 'Thư mục bài CTF' : 'Tệp chứng cứ'}</span>
                <span className={`badge badge-${item.difficulty}`}>{item.difficulty}</span>
              </div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <FolderOpen size={16} style={{ color: 'var(--evidence)', flexShrink: 0 }} />
                <span>{item.title}</span>
              </h3>
              <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                {item.description}
              </p>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                {item.files.map((f) => `${f.name} (${(f.size / (1024 * 1024)).toFixed(2)} MB)`).join(' · ')}
              </div>
            </div>

            <button
              type="button"
              className={`btn btn-sm ${item.alreadyImported ? '' : 'btn-primary'}`}
              onClick={() => handleImport(item.relPath)}
              disabled={importingPath === item.relPath}
            >
              <Import size={14} />
              <span>
                {importingPath === item.relPath
                  ? 'Đang phân tích & nhập...'
                  : item.alreadyImported
                    ? 'Cập nhật lại vào Lab'
                    : 'Nhập vào Phòng Lab'}
              </span>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
