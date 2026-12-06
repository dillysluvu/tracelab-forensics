import { useState } from 'react';
import { ArrowRight, Calendar, Globe, Languages, RefreshCw, Sparkles } from 'lucide-react';
import { api } from '../api';
import type { Challenge, CtftimeEvent } from '../types';
import { SafeMarkdown } from './SafeMarkdown';

interface CrawlerViewProps {
  autoFeedItems: Challenge[];
  ctftimeEvents: CtftimeEvent[];
  syncStatus: 'idle' | 'syncing' | 'synced';
  lastSyncedAt: string;
  onSyncNow: () => void;
  onAddedChallenge: (c: Challenge) => void;
  onOpenChallenge: (c: Challenge) => void;
}

export function CrawlerView({
  autoFeedItems,
  ctftimeEvents,
  syncStatus,
  lastSyncedAt,
  onSyncNow,
  onAddedChallenge,
  onOpenChallenge,
}: CrawlerViewProps) {
  const [urlInput, setUrlInput] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [urlFeedback, setUrlFeedback] = useState<{ ok: boolean; text: string; item?: Challenge } | null>(null);

  const [transInput, setTransInput] = useState(
    'Analyze `capture.pcapng` using `tshark -r capture.pcapng -Y dns` to uncover hex-encoded subdomains.'
  );
  const [transDir, setTransDir] = useState<'en-vi' | 'vi-en'>('en-vi');
  const [transOutput, setTransOutput] = useState('');
  const [transMeta, setTransMeta] = useState('');
  const [translating, setTranslating] = useState(false);

  const handleFetchUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setFetchingUrl(true);
    setUrlFeedback(null);
    try {
      const res = await api.fetchUrl(urlInput.trim());
      onAddedChallenge(res.item);
      setUrlInput('');
      setUrlFeedback({
        ok: true,
        text: `Đã crawl, phân loại (${res.item.track}) & dịch xong: "${res.item.title_vi}".`,
        item: res.item,
      });
    } catch (err) {
      setUrlFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleTranslate = async () => {
    if (!transInput.trim()) return;
    setTranslating(true);
    setTransMeta('');
    try {
      const [from, to] = transDir === 'en-vi' ? (['en', 'vi'] as const) : (['vi', 'en'] as const);
      const res = await api.translateText(transInput, from, to);
      setTransOutput(res.translated);
      setTransMeta(`Nguồn dịch: ${res.provider}${res.cached ? ' (cache)' : ''}`);
    } catch (err) {
      setTransOutput(`Lỗi dịch: ${(err as Error).message}`);
    } finally {
      setTranslating(false);
    }
  };

  return (
    <section aria-labelledby="crawler-heading" style={{ display: 'grid', gap: '1.15rem' }}>
      <div className="page-header">
        <div>
          <h2 id="crawler-heading">Kho bài Tự động Crawl & Dịch thuật Anh ↔ Việt</h2>
          <p>
            Hệ thống tự động thu thập writeup Forensics công khai từ GitHub & lịch giải CTFtime mỗi lần bạn mở web (cache trên Edge 6 giờ), tự phân loại nhánh và dịch sang Tiếng Việt.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={onSyncNow}
          disabled={syncStatus === 'syncing'}
        >
          <RefreshCw size={14} />
          <span>{syncStatus === 'syncing' ? 'Đang đồng bộ...' : 'Làm mới ngay'}</span>
        </button>
      </div>

      {/* Live Auto-Crawled Feed */}
      <div className="panel" style={{ display: 'grid', gap: '0.85rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} style={{ color: 'var(--evidence)' }} />
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>
              Bài mới tự động thu thập & dịch ({autoFeedItems.length} bài)
            </h3>
          </div>
          <span className="sync-pill">
            <span className={`sync-dot ${syncStatus === 'syncing' ? 'sync-dot-busy' : ''}`} />
            {syncStatus === 'syncing'
              ? 'Đang lấy & dịch bài mới...'
              : lastSyncedAt
                ? `Đồng bộ lúc ${new Date(lastSyncedAt).toLocaleTimeString('vi-VN')}`
                : 'Đã đồng bộ'}
          </span>
        </div>

        {autoFeedItems.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            {syncStatus === 'syncing'
              ? 'Đang tải và dịch bài viết Forensics tự động từ kho GitHub...'
              : 'Chưa có dữ liệu tự động (có thể bấm "Làm mới ngay" ở góc phải).'}
          </p>
        ) : (
          <div className="grid-auto">
            {autoFeedItems.map((item) => (
              <article
                key={item.id}
                className="panel"
                style={{
                  padding: '0.85rem',
                  display: 'grid',
                  gap: '0.45rem',
                  alignContent: 'space-between',
                  borderLeft: '3px solid var(--accent)',
                }}
              >
                <div style={{ display: 'grid', gap: '0.3rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span className="badge badge-track">{item.track}</span>
                    <span className={`badge badge-${item.difficulty}`}>{item.difficulty}</span>
                  </div>
                  <strong style={{ fontSize: '0.96rem' }}>{item.title_vi}</strong>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                    {item.description_vi.slice(0, 140)}
                    {item.description_vi.length > 140 ? '...' : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenChallenge(item)}
                >
                  <span>Đọc bài & Writeup</span>
                  <ArrowRight size={13} />
                </button>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Upcoming CTFtime Events (auto-loaded) */}
      <div className="panel" style={{ display: 'grid', gap: '0.7rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Calendar size={17} style={{ color: 'var(--accent)' }} />
          <h3 style={{ margin: 0, fontSize: '1.06rem' }}>
            Giải CTF quốc tế sắp diễn ra (CTFtime RSS · tự động cập nhật)
          </h3>
        </div>
        {ctftimeEvents.length === 0 ? (
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
            {syncStatus === 'syncing' ? 'Đang tải lịch thi từ CTFtime...' : 'Chưa tải được danh sách giải sắp tới.'}
          </p>
        ) : (
          <div className="grid-auto">
            {ctftimeEvents.slice(0, 6).map((ev) => (
              <a
                key={ev.link}
                href={ev.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.65rem 0.8rem',
                  display: 'grid',
                  gap: 3,
                  color: 'inherit',
                }}
              >
                <strong style={{ color: 'var(--accent)', fontSize: '0.92rem' }}>{ev.title}</strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {ev.format} · {ev.startDate || ev.pubDate}
                </span>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* Optional Manual URL + Ad-hoc Translator */}
      <div className="grid-2">
        <div className="panel" style={{ display: 'grid', gap: '0.7rem', alignContent: 'start' }}>
          <h3 style={{ margin: 0, fontSize: '1.04rem' }}>Thêm bài từ URL bất kỳ (tùy chọn)</h3>
          <form onSubmit={handleFetchUrl} style={{ display: 'grid', gap: '0.55rem' }}>
            <input
              type="url"
              className="input"
              placeholder="Dán link GitHub (.md), CTFtime writeup hoặc blog Forensics (https://...)"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              required
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={fetchingUrl} style={{ justifySelf: 'start' }}>
              <Globe size={14} />
              <span>{fetchingUrl ? 'Đang tải & dịch...' : 'Crawl & Dịch vào kho'}</span>
            </button>
          </form>
          {urlFeedback && (
            <div className={`alert ${urlFeedback.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span>{urlFeedback.text}</span>
              {urlFeedback.item && (
                <button type="button" className="btn btn-sm" onClick={() => onOpenChallenge(urlFeedback.item!)}>
                  Mở bài
                </button>
              )}
            </div>
          )}
        </div>

        <div className="panel" style={{ display: 'grid', gap: '0.65rem', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: '1.04rem' }}>Dịch nhanh đề bài / Writeup</h3>
            <select
              aria-label="Chiều dịch"
              className="select"
              style={{ width: 'auto' }}
              value={transDir}
              onChange={(e) => setTransDir(e.target.value as 'en-vi' | 'vi-en')}
            >
              <option value="en-vi">Anh → Việt</option>
              <option value="vi-en">Việt → Anh</option>
            </select>
          </div>
          <textarea
            className="textarea"
            value={transInput}
            onChange={(e) => setTransInput(e.target.value)}
            placeholder="Dán đoạn mô tả CTF hoặc writeup (mọi đoạn `code` hoặc ```...``` sẽ được giữ nguyên)..."
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{transMeta}</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleTranslate} disabled={translating}>
              <Languages size={14} />
              <span>{translating ? 'Đang dịch...' : 'Dịch ngay'}</span>
            </button>
          </div>
          {transOutput && (
            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.65rem' }}>
              <SafeMarkdown content={transOutput} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
