import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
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

type CollectionFilter = 'all' | 'starter' | 'lab' | 'iconic' | 'auto' | 'unsolved';

export function LabsView({
  challenges,
  langMode,
  trackFilter,
  initialSelectedId,
  onTrackFilterChange,
  onChallengeUpdated,
  onChallengeDeleted,
}: LabsViewProps) {
  const [collection, setCollection] = useState<CollectionFilter>('all');
  const [diffFilter, setDiffFilter] = useState<'all' | 'easy' | 'medium' | 'hard'>('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId || '');

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setCollection('all');
      setDiffFilter('all');
      setQuery('');
    }
  }, [initialSelectedId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return challenges.filter((c) => {
      if (trackFilter !== 'all' && c.track !== trackFilter) return false;
      if (diffFilter !== 'all' && c.difficulty !== diffFilter) return false;
      if (collection === 'starter' && !c.is_starter && c.difficulty !== 'easy') return false;
      if (collection === 'lab' && c.source_type !== 'lab') return false;
      if (collection === 'iconic' && !c.is_iconic) return false;
      if (collection === 'auto' && !c.auto_crawled && c.source_type !== 'crawled') return false;
      if (collection === 'unsolved' && c.solved) return false;
      if (q) {
        const hay = `${c.title_vi} ${c.title_en} ${c.description_vi} ${c.description_en} ${c.source_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [challenges, trackFilter, collection, diffFilter, query]);

  const activeChallenge = useMemo(() => {
    return filtered.find((c) => c.id === selectedId) || filtered[0] || null;
  }, [filtered, selectedId]);

  return (
    <section aria-labelledby="labs-heading">
      <div className="section-head">
        <div>
          <h2 id="labs-heading">Phòng Lab &amp; Kho bài tập ({filtered.length}/{challenges.length})</h2>
          <p>
            Chọn bài ở danh sách bên trái để xem đề bài, tải tệp chứng cứ, soi Hex nhanh và nộp Flag.
          </p>
        </div>
      </div>

      {/* Single Clean Filter Toolbar */}
      <div className="filter-bar-clean">
        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }}
          />
          <input
            type="search"
            className="input"
            style={{ paddingLeft: '2.1rem' }}
            placeholder="Tìm bài theo tên, giao thức (ICMP, DNS, EVTX)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <select
          aria-label="Lọc theo bộ sưu tập"
          className="select"
          value={collection}
          onChange={(e) => setCollection(e.target.value as CollectionFilter)}
        >
          <option value="all">Tất cả ({challenges.length})</option>
          <option value="starter">Mở đầu (Newbie)</option>
          <option value="lab">Lab có file thật (15)</option>
          <option value="iconic">Kinh điển nổi tiếng</option>
          <option value="auto">Tự động crawl</option>
          <option value="unsolved">Chưa hoàn thành</option>
        </select>

        <select
          aria-label="Lọc theo nhánh Forensics"
          className="select"
          value={trackFilter}
          onChange={(e) => onTrackFilterChange(e.target.value as 'all' | TrackId)}
        >
          <option value="all">Mọi nhánh</option>
          <option value="triage">01 · Triage &amp; Magic</option>
          <option value="file-stego">02 · File &amp; Stego</option>
          <option value="network">03 · Network PCAP</option>
          <option value="disk">04 · Disk &amp; Git</option>
          <option value="memory-logs">05 · Memory &amp; Logs</option>
        </select>

        <select
          aria-label="Lọc theo độ khó"
          className="select"
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value as 'all' | 'easy' | 'medium' | 'hard')}
        >
          <option value="all">Mọi độ khó</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="panel">
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
            Không có bài nào khớp bộ lọc hiện tại. Hãy chọn "Tất cả" hoặc xóa từ khóa tìm kiếm.
          </p>
        </div>
      ) : (
        <div className="labs-layout">
          <div className="challenge-list" role="listbox" aria-label="Danh sách bài tập">
            {filtered.map((item) => {
              const isSelected = activeChallenge?.id === item.id;
              const typeLabel =
                item.source_type === 'lab'
                  ? 'File Lab'
                  : item.source_type === 'local'
                    ? 'Tệp của bạn'
                    : item.auto_crawled
                      ? 'Tự động crawl'
                      : 'Kinh điển';

              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  className="challenge-row"
                  onClick={() => setSelectedId(item.id)}
                >
                  <div className="row-title">
                    {item.solved ? (
                      <CheckCircle2 size={15} style={{ color: 'var(--solved)', flexShrink: 0 }} />
                    ) : (
                      <span className="track-dot" data-track={item.track} />
                    )}
                    <span>{langMode === 'en' ? item.title_en : item.title_vi}</span>
                  </div>
                  <div className="row-meta">
                    <span style={{ textTransform: 'capitalize' }}>{item.difficulty}</span>
                    <span>·</span>
                    <span>{typeLabel}</span>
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
