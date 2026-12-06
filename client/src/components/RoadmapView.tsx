import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, CheckCircle2, CheckSquare, Copy, Play, Sparkles, Square } from 'lucide-react';
import type { Challenge, LangMode, RoadmapModule, TrackId } from '../types';
import { SafeMarkdown } from './SafeMarkdown';

interface RoadmapViewProps {
  modules: RoadmapModule[];
  challenges: Challenge[];
  langMode: LangMode;
  syncStatus: 'idle' | 'syncing' | 'synced';
  autoFeedCount: number;
  onOpenTrackLabs: (track: TrackId, challengeId?: string) => void;
}

const CHECKLIST_STORAGE_KEY = 'tracelab-roadmap-checks';

const SHORT_TRACK: Record<TrackId, string> = {
  triage: 'Triage & Magic',
  'file-stego': 'File & Stego',
  network: 'Network PCAP',
  disk: 'Disk & Git',
  'memory-logs': 'Memory & Logs',
};

export function RoadmapView({
  modules,
  challenges,
  langMode,
  syncStatus,
  autoFeedCount,
  onOpenTrackLabs,
}: RoadmapViewProps) {
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {}
  }, [checkedIds]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyCmd = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1500);
    } catch {}
  };

  const overview = useMemo(() => {
    const total = challenges.length;
    const solved = challenges.filter((c) => c.solved).length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    const nextStarter =
      challenges.find((c) => !c.solved && c.source_type === 'lab' && c.difficulty === 'easy') ||
      challenges.find((c) => !c.solved && c.source_type === 'lab') ||
      challenges[0] ||
      null;
    const starters = challenges.filter((c) => c.is_starter && c.source_type === 'lab').slice(0, 4);
    const iconic = challenges.filter((c) => c.is_iconic).slice(0, 4);
    return { total, solved, pct, nextStarter, starters, iconic };
  }, [challenges]);

  return (
    <section aria-labelledby="roadmap-heading">
      {/* Command Overview Hero */}
      <div className="hero-dossier">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
          <div style={{ display: 'grid', gap: '0.35rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
              <span className="sync-pill">
                <span className={`sync-dot ${syncStatus === 'syncing' ? 'sync-dot-busy' : ''}`} />
                {syncStatus === 'syncing'
                  ? 'Đang tự động crawl bài mới...'
                  : `Tự động đồng bộ (${autoFeedCount} bài mới + ${overview.total} tổng kho)`}
              </span>
              <span className="badge badge-track">{overview.solved}/{overview.total} hoàn thành ({overview.pct}%)</span>
            </div>
            <h2 id="roadmap-heading" style={{ margin: 0, fontSize: '1.5rem' }}>
              Lộ trình Điều tra Số (CTF Forensics)
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-muted)', maxWidth: '72ch' }}>
              Học theo 5 chặng từ phân tích byte mở đầu, giấu tin Stego, bắt gói tin PCAP đến khôi phục đĩa & bộ nhớ RAM — kết hợp 15 lab có file thật và kho bài kinh điển tự động cập nhật.
            </p>
          </div>

          {overview.nextStarter && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenTrackLabs(overview.nextStarter!.track, overview.nextStarter!.id)}
            >
              <Play size={15} />
              <span>Làm tiếp: {langMode === 'en' ? overview.nextStarter.title_en : overview.nextStarter.title_vi}</span>
            </button>
          )}
        </div>

        {/* 5-Track Mini Mastery Strip */}
        <div className="track-strip">
          {modules.map((mod) => {
            const pct = mod.stats.total > 0 ? Math.round((mod.stats.solved / mod.stats.total) * 100) : 0;
            return (
              <button
                key={mod.id}
                type="button"
                className="track-chip"
                data-track={mod.track}
                onClick={() => onOpenTrackLabs(mod.track)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>0{mod.order_index}</span>
                  <span className="mono" style={{ fontSize: '0.75rem', fontWeight: 600 }}>{mod.stats.solved}/{mod.stats.total}</span>
                </div>
                <strong style={{ fontSize: '0.88rem' }}>{SHORT_TRACK[mod.track]}</strong>
                <div style={{ height: 4, background: 'var(--bg-surface)', borderRadius: 999, overflow: 'hidden', marginTop: 2 }}>
                  <div style={{ width: `${pct}%`, height: '100%', background: 'var(--solved)' }} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Curated Starter & Famous Classics Quick Strip */}
        {overview.iconic.length > 0 && (
          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.8rem', display: 'grid', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.86rem', fontWeight: 600 }}>
              <Sparkles size={15} style={{ color: 'var(--evidence)' }} />
              <span>Bài mở đầu & Tuyển tập kinh điển nổi tiếng (picoCTF / DFIR)</span>
            </div>
            <div className="stage-lab-pills">
              {overview.starters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className="lab-pill-btn"
                  data-solved={ch.solved ? 'true' : undefined}
                  onClick={() => onOpenTrackLabs(ch.track, ch.id)}
                >
                  {ch.solved && <CheckCircle2 size={13} />}
                  <span className="badge badge-easy" style={{ padding: '0 4px', fontSize: '0.7rem' }}>Mở đầu</span>
                  <span>{langMode === 'en' ? ch.title_en : ch.title_vi}</span>
                </button>
              ))}
              {overview.iconic.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  className="lab-pill-btn"
                  data-solved={ch.solved ? 'true' : undefined}
                  onClick={() => onOpenTrackLabs(ch.track, ch.id)}
                >
                  <span className="badge badge-iconic" style={{ padding: '0 4px', fontSize: '0.7rem' }}>Kinh điển</span>
                  <span>{langMode === 'en' ? ch.title_en : ch.title_vi}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5 Sequential Roadmap Stages */}
      <div className="roadmap-timeline">
        {modules.map((mod) => {
          const pct = mod.stats.total > 0 ? Math.round((mod.stats.solved / mod.stats.total) * 100) : 0;
          const title = langMode === 'en' ? mod.title_en : langMode === 'vi' ? mod.title_vi : `${mod.title_vi} (${mod.title_en})`;
          const summary = langMode === 'en' ? mod.summary_en : mod.summary_vi;
          const stageChallenges = challenges.filter((c) => c.track === mod.track);

          return (
            <article key={mod.id} className="roadmap-card" data-track={mod.track}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span className="badge badge-track mono">Chặng 0{mod.order_index}</span>
                    <span className="badge">
                      {mod.stats.solved}/{mod.stats.total} bài hoàn thành ({pct}%)
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
                  <p style={{ margin: '0.3rem 0 0', color: 'var(--ink-muted)', maxWidth: '76ch' }}>{summary}</p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onOpenTrackLabs(mod.track)}
                >
                  <span>Mở toàn bộ chặng ({stageChallenges.length})</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              {stageChallenges.length > 0 && (
                <div className="stage-lab-pills">
                  {stageChallenges.slice(0, 6).map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      className="lab-pill-btn"
                      data-solved={ch.solved ? 'true' : undefined}
                      onClick={() => onOpenTrackLabs(mod.track, ch.id)}
                    >
                      {ch.solved && <CheckCircle2 size={13} />}
                      <span>{langMode === 'en' ? ch.title_en : ch.title_vi}</span>
                    </button>
                  ))}
                </div>
              )}

              <details className="forensic-details" open={mod.order_index === 1}>
                <summary>Lý thuyết trọng tâm & Checklist thực hành</summary>
                <div className="details-body" style={{ display: 'grid', gap: '1rem' }}>
                  {langMode === 'bilingual' ? (
                    <div className="grid-2">
                      <div>
                        <div className="badge" style={{ marginBottom: 6 }}>Tiếng Việt</div>
                        <SafeMarkdown content={mod.theory_vi} />
                      </div>
                      <div>
                        <div className="badge" style={{ marginBottom: 6 }}>English</div>
                        <SafeMarkdown content={mod.theory_en} />
                      </div>
                    </div>
                  ) : (
                    <SafeMarkdown content={langMode === 'en' ? mod.theory_en : mod.theory_vi} />
                  )}

                  <div>
                    <h4 style={{ margin: '0 0 0.45rem', fontSize: '0.95rem' }}>Mục tiêu cần đạt (Checklist)</h4>
                    <div style={{ display: 'grid', gap: '0.35rem' }}>
                      {mod.checklist.map((chk) => {
                        const isDone = Boolean(checkedIds[chk.id]);
                        return (
                          <button
                            key={chk.id}
                            type="button"
                            onClick={() => toggleCheck(chk.id)}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.55rem',
                              textAlign: 'left',
                              background: 'transparent',
                              border: 'none',
                              padding: '0.25rem 0',
                              cursor: 'pointer',
                              color: isDone ? 'var(--solved)' : 'var(--ink-primary)',
                            }}
                          >
                            {isDone ? <CheckSquare size={17} /> : <Square size={17} />}
                            <span style={{ textDecoration: isDone ? 'line-through' : 'none' }}>
                              {langMode === 'en' ? chk.en : chk.vi}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </details>

              <details className="forensic-details">
                <summary>Lệnh CLI cốt lõi ({mod.commands.length} lệnh)</summary>
                <div className="details-body" style={{ display: 'grid', gap: '0.55rem' }}>
                  {mod.commands.map((c) => (
                    <div
                      key={c.cmd}
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.5rem 0.65rem',
                        background: 'var(--bg-code)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{c.label}</div>
                        <code style={{ fontSize: '0.85rem' }}>{c.cmd}</code>
                      </div>
                      <button type="button" className="btn btn-sm" onClick={() => copyCmd(c.cmd)}>
                        {copiedCmd === c.cmd ? <Check size={13} /> : <Copy size={13} />}
                        <span>{copiedCmd === c.cmd ? 'Đã chép' : 'Chép'}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </details>
            </article>
          );
        })}
      </div>
    </section>
  );
}
