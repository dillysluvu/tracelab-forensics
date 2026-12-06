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

type CrawlTab = 'feed' | 'tools';

function stripMarkdownPreview(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*>\s?/gm, '')
    .replace(/[`*_~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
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
  const [subTab, setSubTab] = useState<CrawlTab>('feed');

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
      setTransMeta(`Nguồn: ${res.provider}${res.cached ? ' (cache)' : ''}`);
    } catch (err) {
      setTransOutput(`Lỗi dịch: ${(err as Error).message}`);
    } finally {
      setTranslating(false);
    }
  };

  return (
    <section aria-label="Kho Tự động và Dịch thuật" style={{ display: 'grid', gap: '1rem' }}>
      <div
        className="subtabs"
        role="tablist"
        aria-label="Chức năng crawl và dịch"
        style={{ justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'feed'}
            className={`btn btn-sm ${subTab === 'feed' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('feed')}
          >
            <Sparkles size={14} />
            <span>Kho tự động ({autoFeedItems.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'tools'}
            className={`btn btn-sm ${subTab === 'tools' ? 'btn-primary' : ''}`}
            onClick={() => setSubTab('tools')}
          >
            <Globe size={14} />
            <span>Thêm URL &amp; Dịch EN ↔ VI</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          {lastSyncedAt && (
            <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
              {new Date(lastSyncedAt).toLocaleTimeString('vi-VN')}
            </span>
          )}
          <button type="button" className="btn btn-sm" onClick={onSyncNow} disabled={syncStatus === 'syncing'}>
            <RefreshCw size={13} />
            <span>{syncStatus === 'syncing' ? 'Đang đồng bộ...' : 'Làm mới'}</span>
          </button>
        </div>
      </div>

      {subTab === 'feed' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="panel" style={{ display: 'grid', gap: '0.8rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Writeup Forensics mới</h3>
              <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                Tự động dịch Anh → Việt · Cache 6h
              </span>
            </div>

            {autoFeedItems.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>
                {syncStatus === 'syncing' ? 'Đang đồng bộ từ GitHub...' : 'Chưa có bài mới.'}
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
                      gap: '0.5rem',
                      alignContent: 'space-between',
                    }}
                  >
                    <div style={{ display: 'grid', gap: '0.3rem' }}>
                      <div className="row-meta">
                        <span className="track-dot" data-track={item.track} />
                        <span>{item.track}</span>
                        <span>·</span>
                        <span style={{ textTransform: 'capitalize' }}>{item.difficulty}</span>
                      </div>
                      <strong style={{ fontSize: '0.93rem', lineHeight: 1.35 }}>{item.title_vi}</strong>
                      <p className="line-clamp-2" style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                        {stripMarkdownPreview(item.description_vi)}
                      </p>
                    </div>
                    <button type="button" className="btn btn-sm" style={{ justifySelf: 'start' }} onClick={() => onOpenChallenge(item)}>
                      <span>Mở bài</span>
                      <ArrowRight size={13} />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="panel" style={{ display: 'grid', gap: '0.7rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={15} style={{ color: 'var(--accent)' }} />
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Lịch CTF sắp tới (CTFtime)</h3>
            </div>
            {ctftimeEvents.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.88rem' }}>Đang tải lịch thi...</p>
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
                      padding: '0.6rem 0.78rem',
                      display: 'grid',
                      gap: 2,
                      color: 'inherit',
                    }}
                  >
                    <strong style={{ color: 'var(--accent)', fontSize: '0.88rem' }}>{ev.title}</strong>
                    <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                      {ev.format} · {ev.startDate || ev.pubDate}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'tools' && (
        <div className="grid-2">
          <div className="panel" style={{ display: 'grid', gap: '0.7rem', alignContent: 'start' }}>
            <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Crawl &amp; dịch từ URL</h3>
            <form onSubmit={handleFetchUrl} style={{ display: 'grid', gap: '0.6rem' }}>
              <input
                type="url"
                className="input"
                placeholder="Dán link GitHub (.md), CTFtime writeup hoặc blog (https://...)"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={fetchingUrl} style={{ justifySelf: 'start' }}>
                <Globe size={14} />
                <span>{fetchingUrl ? 'Đang tải & dịch...' : 'Crawl vào Kho bài'}</span>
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
              <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Dịch nhanh EN ↔ VI</h3>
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
              placeholder="Dán đoạn đề bài hoặc writeup (giữ nguyên `code`)..."
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{transMeta}</span>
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
      )}
    </section>
  );
}
