import { useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import type { Challenge, LangMode, TrackId } from '../types';
import { ChallengeDossier } from './ChallengeDossier';

interface LabsViewProps {
  challenges: Challenge[];
  langMode: LangMode;
  trackFilter: 'all' | TrackId;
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

export function LabsView({
  challenges,
  langMode,
  trackFilter,
  onTrackFilterChange,
  onChallengeUpdated,
  onChallengeDeleted,
}: LabsViewProps) {
  const [sourceFilter, setSourceFilter] = useState<'all' | 'lab' | 'crawled' | 'local'>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return challenges.filter((c) => {
      if (trackFilter !== 'all' && c.track !== trackFilter) return false;
      if (sourceFilter !== 'all' && c.source_type !== sourceFilter) return false;
      if (diffFilter !== 'all' && c.difficulty !== diffFilter) return false;
      if (q) {
        const hay = `${c.title_vi} ${c.title_en} ${c.description_vi} ${c.description_en}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [challenges, trackFilter, sourceFilter, diffFilter, query]);

  const activeChallenge = useMemo(() => {
    return filtered.find((c) => c.id === selectedId) || filtered[0] || null;
  }, [filtered, selectedId]);

  return (
    <section aria-labelledby="labs-heading">
      <div className="page-header">
        <div>
          <h2 id="labs-heading">Phòng Lab & Kho bài tập Forensics</h2>
          <p>
            Bao gồm 12 bài thực hành nhị phân có file thật để tải về & nộp Flag, các writeup tự động crawl & dịch EN→VI, và bài CTF cục bộ bạn đã nhập.
          </p>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="panel" style={{ marginBottom: '1rem', display: 'grid', gap: '0.75rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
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

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
            />
            <input
              type="search"
              className="input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Tìm theo tên bài, giao thức, công cụ..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <select
            aria-label="Lọc theo nguồn bài"
            className="select"
            style={{ width: 'auto' }}
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value as 'all' | 'lab' | 'crawled' | 'local')}
          >
            <option value="all">Mọi nguồn ({challenges.length})</option>
            <option value="lab">Lab thực hành nhị phân</option>
            <option value="crawled">Bài & Writeup đã crawl</option>
            <option value="local">Nhập từ máy</option>
          </select>

          <select
            aria-label="Lọc theo độ khó"
            className="select"
            style={{ width: 'auto' }}
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as 'all' | 'easy' | 'medium' | 'hard')}
          >
            <option value="all">Mọi độ khó</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
            Không có bài nào khớp bộ lọc hiện tại. Hãy xóa bớt bộ lọc hoặc vào mục Crawl / Nhập từ máy để thêm bài mới.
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
                  onClick={() => setSelectedId(item.id)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <span className={`badge badge-${item.difficulty}`}>{item.difficulty}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      {item.source_type === 'lab' ? 'Lab' : item.source_type === 'local' ? 'Local' : 'Crawl'}
                    </span>
                  </div>
                  <div style={{ fontWeight: 600, fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {item.solved && <CheckCircle2 size={15} style={{ color: 'var(--solved)', flexShrink: 0 }} />}
                    <span>{langMode === 'en' ? item.title_en : item.title_vi}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                    {item.files.length > 0 ? `${item.files.length} tệp chứng cứ` : item.source_name}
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
