import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search, Sparkles } from 'lucide-react';
import type { Challenge, LangMode, TrackId } from '../types';
import { ChallengeDossier } from './ChallengeDossier';

interface LabsViewProps {
  challenges: Challenge[];
  langMode: LangMode;
  trackFilter: 'all' | TrackId;
  initialSelectedId?: string;
  onTrackFilterChange: (t: 'all' | TrackId) => void;
  onChallengeUpdated: (c: Challenge) => void;
  onChallengeDeleted: (id: string) => void;
}

const TRACK_OPTIONS: Array<{ id: 'all' | TrackId; label: string }> = [
  { id: 'all', label: 'Tất cả nhánh' },
  { id: 'triage', label: 'Triage & Magic' },
  { id: 'file-stego', label: 'File & Stego' },
  { id: 'network', label: 'Network PCAP' },
  { id: 'disk', label: 'Disk & Git' },
  { id: 'memory-logs', label: 'Memory & Logs' },
];

type CuratedFilter = 'all' | 'starter' | 'lab' | 'iconic' | 'auto' | 'unsolved';

export function LabsView({
  challenges,
  langMode,
  trackFilter,
  initialSelectedId,
  onTrackFilterChange,
  onChallengeUpdated,
  onChallengeDeleted,
}: LabsViewProps) {
  const [curatedFilter, setCuratedFilter] = useState<CuratedFilter>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId || '');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setCuratedFilter('all');
      setDiffFilter('all');
      setQuery('');
    }
  }, [initialSelectedId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return challenges.filter((c) => {
      if (trackFilter !== 'all' && c.track !== trackFilter) return false;
      if (diffFilter !== 'all' && c.difficulty !== diffFilter) return false;
      if (curatedFilter === 'starter' && !c.is_starter && c.difficulty !== 'easy') return false;
      if (curatedFilter === 'lab' && c.source_type !== 'lab') return false;
      if (curatedFilter === 'iconic' && !c.is_iconic) return false;
      if (curatedFilter === 'auto' && !c.auto_crawled && c.source_type !== 'crawled') return false;
      if (curatedFilter === 'unsolved' && c.solved) return false;
      if (q) {
        const hay = `${c.title_vi} ${c.title_en} ${c.description_vi} ${c.description_en} ${c.source_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [challenges, trackFilter, curatedFilter, diffFilter, query]);

  const activeChallenge = useMemo(() => {
    return filtered.find((c) => c.id === selectedId) || filtered[0] || null;
  }, [filtered, selectedId]);

  return (
    <section aria-labelledby="labs-heading">
      <div className="page-header">
        <div>
          <h2 id="labs-heading">Phòng Lab & Kho bài tập Forensics ({challenges.length} bài)</h2>
          <p>
            Bao gồm 15 bài Lab thực hành có file thật để tải về & chấm Flag, 16 bài kinh điển nổi tiếng (picoCTF / DFIR), và các bài tự động crawl từ GitHub.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="panel" style={{ marginBottom: '1rem', display: 'grid', gap: '0.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
          {TRACK_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn-sm ${trackFilter === t.id ? 'btn-primary' : ''}`}
              onClick={() => onTrackFilterChange(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
          {(
            [
              { id: 'all', label: `Tất cả (${challenges.length})` },
              { id: 'starter', label: 'Mở đầu (Newbie)' },
              { id: 'lab', label: 'Lab có file thật (15)' },
              { id: 'iconic', label: 'Kinh điển nổi tiếng' },
              { id: 'auto', label: 'Tự động crawl' },
              { id: 'unsolved', label: 'Chưa hoàn thành' },
            ] as Array<{ id: CuratedFilter; label: string }>
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              className="seg-btn"
              aria-pressed={curatedFilter === f.id}
              style={{
                border: '1px solid var(--border-subtle)',
                background: curatedFilter === f.id ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                color: curatedFilter === f.id ? 'var(--accent)' : 'var(--ink-muted)',
              }}
              onClick={() => setCuratedFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Tìm theo tên bài, giao thức (ICMP, DNS, EVTX), công cụ..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            aria-label="Lọc theo độ khó"
            className="select"
            style={{ width: 'auto' }}
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as 'all' | 'easy' | 'medium' | 'hard')}
          >
            <option value="all">Mọi độ khó</option>
            <option value="easy">Easy (Mở đầu)</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
            Không có bài nào khớp bộ lọc hiện tại. Hãy đặt lại bộ lọc hoặc chọn nhánh khác.
          </p>
        </div>
      ) : (
        <div className="labs-layout">
          <div className="challenge-list" role="listbox" aria-label="Danh sách bài tập">
            {filtered.map((item) => {
              const isSelected = activeChallenge?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="challenge-item"
                  data-track={item.track}
                  onClick={() => setSelectedId(item.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                      <span className={`badge badge-${item.difficulty}`}>{item.difficulty}</span>
                      {item.is_iconic && (
                        <span className="badge badge-iconic">
                          <Sparkles size={11} /> Kinh điển
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      {item.source_type === 'lab'
                        ? 'File Lab'
                        : item.source_type === 'local'
                          ? 'Local'
                          : item.auto_crawled
                            ? 'Auto-Crawl'
                            : 'Archive'}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {item.solved && <CheckCircle2 size={15} style={{ color: 'var(--solved)', flexShrink: 0 }} />}
                    <span>{langMode === 'en' ? item.title_en : item.title_vi}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {item.files.length > 0 ? `${item.files[0].name}` : item.source_name}
                  </div>
                </button>
              );
            })}
          </div>

          {activeChallenge && (
            <ChallengeDossier
              challenge={activeChallenge}
              langMode={langMode}
              onUpdated={onChallengeUpdated}
              onDeleted={onChallengeDeleted}
            />
          )}
        </div>
      )}
    </section>
  );
}
