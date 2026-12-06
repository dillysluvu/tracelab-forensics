import { useEffect, useState } from 'react';
import { Calendar, Globe, Languages, RefreshCw } from 'lucide-react';
import { api } from '../api';
import type { Challenge, CrawlPreset, CtftimeEvent } from '../types';
import { SafeMarkdown } from './SafeMarkdown';

interface CrawlerViewProps {
  onAddedChallenge: (c: Challenge) => void;
  onRefreshChallenges: () => void;
  onOpenInLabs: () => void;
}

export function CrawlerView({
  onAddedChallenge,
  onRefreshChallenges,
  onOpenInLabs,
}: CrawlerViewProps) {
  const [presets, setPresets] = useState<CrawlPreset[]>([]);
  const [runningPreset, setRunningPreset] = useState<string | null>(null);
  const [presetMsg, setPresetMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [urlInput, setUrlInput] = useState('');
  const [fetchingUrl, setFetchingUrl] = useState(false);
  const [urlFeedback, setUrlFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [events, setEvents] = useState<CtftimeEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState('');

  const [transInput, setTransInput] = useState(
    'Analyze `capture.pcapng` using `tshark -r capture.pcapng -Y dns` to uncover hex-encoded subdomains.'
  );
  const [transDir, setTransDir] = useState<'en-vi' | 'vi-en'>('en-vi');
  const [transOutput, setTransOutput] = useState('');
  const [transMeta, setTransMeta] = useState('');
  const [translating, setTranslating] = useState(false);

  useEffect(() => {
    api.presets().then(setPresets).catch(() => {});
  }, []);

  const handleRunPreset = async (id: string) => {
    setRunningPreset(id);
    setPresetMsg(null);
    try {
      const res = await api.runPreset(id);
      onRefreshChallenges();
      setPresetMsg({
        ok: res.addedCount > 0,
        text:
          res.addedCount > 0
            ? `Đã crawl & dịch tự động ${res.addedCount} bài viết Forensics vào Kho bài tập.`
            : `Không thêm được bài nào (${res.errors.join('; ') || 'kiểm tra mạng'}).`,
      });
    } catch (err) {
      setPresetMsg({ ok: false, text: (err as Error).message });
    } finally {
      setRunningPreset(null);
    }
  };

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
      });
    } catch (err) {
      setUrlFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setFetchingUrl(false);
    }
  };

  const handleLoadCtftime = async () => {
    setLoadingEvents(true);
    setEventsError('');
    try {
      const res = await api.ctftime();
      if (!res.ok) setEventsError(res.error || 'Không kết nối được CTFtime RSS');
      setEvents(res.events || []);
    } catch (err) {
      setEventsError((err as Error).message);
    } finally {
      setLoadingEvents(false);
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
          <h2 id="crawler-heading">Crawler bài CTF & Dịch thuật Anh ↔ Việt</h2>
          <p>
            Thu thập đề bài và writeup Forensics từ kho GitHub công khai hoặc bất kỳ URL nào, tự động phân loại nhánh, giữ nguyên khối lệnh và dịch sang Tiếng Việt.
          </p>
        </div>
      </div>

      {/* Section 1: GitHub Presets */}
      <div className="panel" style={{ display: 'grid', gap: '0.8rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.08rem' }}>1. Crawl nhanh từ kho CTF công khai (GitHub)</h3>
        <div className="grid-2">
          {presets.map((p) => (
            <div
              key={p.id}
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.8rem',
                display: 'grid',
                gap: '0.5rem',
              }}
            >
              <div>
                <strong>{p.name}</strong>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>{p.description_vi}</div>
                <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent)', marginTop: 2 }}>
                  github.com/{p.repo}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleRunPreset(p.id)}
                  disabled={runningPreset !== null}
                >
                  <RefreshCw size={14} />
                  <span>{runningPreset === p.id ? 'Đang crawl & dịch...' : 'Crawl & Dịch sang VI'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        {presetMsg && (
          <div className={`alert ${presetMsg.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span>{presetMsg.text}</span>
            {presetMsg.ok && (
              <button type="button" className="btn btn-sm" onClick={onOpenInLabs}>
                Mở Kho bài tập
              </button>
            )}
          </div>
        )}
      </div>

      {/* Section 2: Custom URL Crawler */}
      <div className="panel" style={{ display: 'grid', gap: '0.7rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.08rem' }}>2. Crawl & Dịch từ URL bài tập / Writeup bất kỳ</h3>
        <form onSubmit={handleFetchUrl} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
          <input
            type="url"
            className="input"
            style={{ flex: '1 1 320px' }}
            placeholder="Dán URL GitHub (.md), CTFtime writeup hoặc blog Forensics (https://...)"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={fetchingUrl}>
            <Globe size={15} />
            <span>{fetchingUrl ? 'Đang tải & dịch...' : 'Crawl URL'}</span>
          </button>
        </form>
        {urlFeedback && (
          <div className={`alert ${urlFeedback.ok ? 'alert-ok' : 'alert-err'}`} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{urlFeedback.text}</span>
            {urlFeedback.ok && (
              <button type="button" className="btn btn-sm" onClick={onOpenInLabs}>
                Xem bài mới
              </button>
            )}
          </div>
        )}
      </div>

      {/* Section 3: Ad-hoc EN <-> VI Translator & CTFtime RSS */}
      <div className="grid-2">
        <div className="panel" style={{ display: 'grid', gap: '0.65rem', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>3. Dịch nhanh đề bài / Writeup</h3>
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

        <div className="panel" style={{ display: 'grid', gap: '0.7rem', alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem' }}>4. Giải CTF sắp diễn ra (CTFtime RSS)</h3>
            <button type="button" className="btn btn-sm" onClick={handleLoadCtftime} disabled={loadingEvents}>
              <Calendar size={14} />
              <span>{loadingEvents ? 'Đang tải...' : 'Tải lịch CTFtime'}</span>
            </button>
          </div>
          {eventsError && <div className="alert alert-err">{eventsError}</div>}
          {events.length === 0 && !eventsError && (
            <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
              Bấm "Tải lịch CTFtime" để lấy danh sách các giải CTF quốc tế sắp mở cuối tuần này.
            </p>
          )}
          <div style={{ display: 'grid', gap: '0.5rem', maxHeight: 340, overflowY: 'auto' }}>
            {events.map((ev) => (
              <a
                key={ev.link}
                href={ev.link}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.55rem 0.75rem',
                  display: 'grid',
                  gap: 2,
                  color: 'inherit',
                }}
              >
                <strong style={{ color: 'var(--accent)' }}>{ev.title}</strong>
                <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {ev.format} · {ev.startDate || ev.pubDate}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
