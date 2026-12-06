import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CheckSquare,
  Copy,
  Cpu,
  FileSearch,
  HardDrive,
  Image as ImageIcon,
  Network,
  Play,
  Square,
} from 'lucide-react';
import type { Challenge, LangMode, RoadmapModule, TrackId } from '../types';
import { ForensicRadarDecor } from './BrandLogo';
import { SafeMarkdown } from './SafeMarkdown';

interface RoadmapViewProps {
  modules: RoadmapModule[];
  challenges: Challenge[];
  langMode: LangMode;
  autoFeedCount: number;
  onOpenTrackLabs: (track: 'all' | TrackId, challengeId?: string) => void;
}

const CHECKLIST_STORAGE_KEY = 'tracelab-roadmap-checks';

const SHORT_TRACK: Record<TrackId, string> = {
  triage: 'Triage & Magic',
  'file-stego': 'File & Stego',
  network: 'Network PCAP',
  disk: 'Disk & Git',
  'memory-logs': 'Memory & Logs',
};

function TrackIcon({ track }: { track: TrackId }) {
  if (track === 'triage') return <FileSearch size={17} />;
  if (track === 'file-stego') return <ImageIcon size={17} />;
  if (track === 'network') return <Network size={17} />;
  if (track === 'disk') return <HardDrive size={17} />;
  return <Cpu size={17} />;
}

function ProgressRing({ percent }: { percent: number }) {
  const r = 29;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, percent)) / 100) * circ;
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" aria-label={`Hoàn thành ${percent}%`}>
      <defs>
        <linearGradient id="tl-ring-grad" x1="0" y1="0" x2="76" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <circle cx="38" cy="38" r={r} fill="none" stroke="var(--bg-subtle)" strokeWidth="6" />
      <circle
        cx="38"
        cy="38"
        r={r}
        fill="none"
        stroke="url(#tl-ring-grad)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 38 38)"
      />
      <text
        x="38"
        y="43"
        textAnchor="middle"
        fontSize="14"
        fontWeight="700"
        fill="var(--ink-primary)"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        {percent}%
      </text>
    </svg>
  );
}

export function RoadmapView({
  modules,
  challenges,
  langMode,
  autoFeedCount,
  onOpenTrackLabs,
}: RoadmapViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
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

  const summary = useMemo(() => {
    const total = challenges.length;
    const solved = challenges.filter((c) => c.solved).length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    const labsCount = challenges.filter((c) => c.source_type === 'lab').length;
    const iconicCount = challenges.filter((c) => c.is_iconic).length;
    const nextStarter =
      challenges.find((c) => !c.solved && c.source_type === 'lab' && c.difficulty === 'easy') ||
      challenges.find((c) => !c.solved && c.source_type === 'lab') ||
      challenges[0] ||
      null;
    return { total, solved, pct, labsCount, iconicCount, nextStarter };
  }, [challenges]);

  const activeModule = modules[activeIndex] || modules[0] || null;
  const stageChallenges = useMemo(() => {
    if (!activeModule) return [];
    return challenges.filter((c) => c.track === activeModule.track);
  }, [challenges, activeModule]);

  return (
    <section aria-labelledby="roadmap-heading">
      {/* Clean Blueprint Hero Banner */}
      <div className="hero-banner">
        <ForensicRadarDecor />
        <div className="hero-copy">
          <h2 id="roadmap-heading">Lộ trình Điều tra Số (CTF Forensics)</h2>
          <p>
            Học bài bản theo 5 chặng từ đọc Magic Bytes, Steganography, phân tích PCAP đến Disk &amp; Memory Forensics — thực hành trực tiếp trên 15 file chứng cứ thật.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
            {summary.nextStarter && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenTrackLabs(summary.nextStarter!.track, summary.nextStarter!.id)}
              >
                <Play size={15} />
                <span>
                  Bắt đầu: {langMode === 'en' ? summary.nextStarter.title_en : summary.nextStarter.title_vi}
                </span>
              </button>
            )}
            <button type="button" className="btn" onClick={() => onOpenTrackLabs('all')}>
              <span>Xem toàn bộ {summary.total} bài</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div className="hero-stats-box">
          <ProgressRing percent={summary.pct} />
          <div className="hero-stat-list">
            <div className="hero-stat-row">
              <span>Lab file thật</span>
              <strong>{summary.labsCount}</strong>
            </div>
            <div className="hero-stat-row">
              <span>Bài kinh điển</span>
              <strong>{summary.iconicCount}</strong>
            </div>
            <div className="hero-stat-row">
              <span>Tự động crawl</span>
              <strong>+{autoFeedCount}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 5-Stage Interactive Stepper */}
      <div className="stage-stepper" role="tablist" aria-label="5 chặng lộ trình Forensics">
        {modules.map((mod, idx) => {
          const isSelected = idx === activeIndex;
          const pct = mod.stats.total > 0 ? Math.round((mod.stats.solved / mod.stats.total) * 100) : 0;
          return (
            <button
              key={mod.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className="stage-step-btn"
              onClick={() => setActiveIndex(idx)}
            >
              <div className="stage-step-top">
                <div className="track-icon-box" data-track={mod.track}>
                  <TrackIcon track={mod.track} />
                </div>
                <span className="mono tabular" style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  {mod.stats.solved}/{mod.stats.total}
                </span>
              </div>
              <div>
                <div className="mono" style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  Chặng 0{mod.order_index}
                </div>
                <strong style={{ fontSize: '0.88rem' }}>{SHORT_TRACK[mod.track]}</strong>
              </div>
              <div style={{ height: 4, borderRadius: 999, background: 'var(--bg-subtle)', overflow: 'hidden' }}>
                <div style={{ width: `${pct}%`, height: '100%', background: 'var(--solved)' }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Focused Single-Stage Workspace */}
      {activeModule && (
        <div className="stage-workspace">
          {/* Left Column: Theory + Commands */}
          <div className="panel" style={{ display: 'grid', gap: '1rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.35rem' }}>
                <span className="badge badge-track mono">Chặng 0{activeModule.order_index}</span>
                <span className="badge">
                  {activeModule.stats.solved}/{activeModule.stats.total} bài hoàn thành
                </span>
              </div>
              <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.2rem' }}>
                {langMode === 'en' ? activeModule.title_en : activeModule.title_vi}
              </h3>
              <p style={{ margin: 0, color: 'var(--ink-muted)', maxWidth: '64ch' }}>
                {langMode === 'en' ? activeModule.summary_en : activeModule.summary_vi}
              </p>
            </div>

            <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.9rem' }}>
              {langMode === 'bilingual' ? (
                <div style={{ display: 'grid', gap: '1rem' }}>
                  <div>
                    <div className="badge" style={{ marginBottom: 6 }}>Tiếng Việt</div>
                    <SafeMarkdown content={activeModule.theory_vi} />
                  </div>
                  <div>
                    <div className="badge" style={{ marginBottom: 6 }}>English</div>
                    <SafeMarkdown content={activeModule.theory_en} />
                  </div>
                </div>
              ) : (
                <SafeMarkdown content={langMode === 'en' ? activeModule.theory_en : activeModule.theory_vi} />
              )}
            </div>

            <details className="forensic-details">
              <summary>Lệnh CLI cốt lõi của chặng ({activeModule.commands.length} lệnh)</summary>
              <div className="details-body" style={{ display: 'grid', gap: '0.5rem' }}>
                {activeModule.commands.map((c) => (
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
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{c.label}</div>
                      <code style={{ fontSize: '0.84rem', wordBreak: 'break-all' }}>{c.cmd}</code>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => copyCmd(c.cmd)}>
                      {copiedCmd === c.cmd ? <Check size={13} /> : <Copy size={13} />}
                      <span>{copiedCmd === c.cmd ? 'Đã chép' : 'Chép'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </details>
          </div>

          {/* Right Column: Stage Challenges + Checklist */}
          <div style={{ display: 'grid', gap: '1rem' }}>
            <div className="panel" style={{ display: 'grid', gap: '0.7rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <h4 style={{ margin: 0, fontSize: '1rem' }}>Bài tập thực hành ({stageChallenges.length})</h4>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onOpenTrackLabs(activeModule.track)}
                >
                  <span>Mở tất cả</span>
                  <ArrowRight size={13} />
                </button>
              </div>

              <div style={{ display: 'grid', gap: '0.42rem' }}>
                {stageChallenges.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className="challenge-row"
                    onClick={() => onOpenTrackLabs(activeModule.track, ch.id)}
                  >
                    <div className="row-title">
                      {ch.solved ? (
                        <CheckCircle2 size={15} style={{ color: 'var(--solved)', flexShrink: 0 }} />
                      ) : (
                        <span className="track-dot" data-track={ch.track} />
                      )}
                      <span>{langMode === 'en' ? ch.title_en : ch.title_vi}</span>
                    </div>
                    <div className="row-meta">
                      <span>{ch.difficulty}</span>
                      <span>·</span>
                      <span>
                        {ch.source_type === 'lab'
                          ? 'File Lab'
                          : ch.auto_crawled
                            ? 'Tự động crawl'
                            : 'Kinh điển'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel" style={{ display: 'grid', gap: '0.5rem' }}>
              <h4 style={{ margin: 0, fontSize: '1rem' }}>Checklist kỹ năng cần đạt</h4>
              {activeModule.checklist.map((chk) => {
                const isDone = Boolean(checkedIds[chk.id]);
                return (
                  <button
                    key={chk.id}
                    type="button"
                    onClick={() => toggleCheck(chk.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.55rem',
                      textAlign: 'left',
                      background: 'transparent',
                      border: 'none',
                      padding: '0.3rem 0',
                      cursor: 'pointer',
                      color: isDone ? 'var(--solved)' : 'var(--ink-primary)',
                    }}
                  >
                    {isDone ? (
                      <CheckSquare size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                    ) : (
                      <Square size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                    )}
                    <span style={{ textDecoration: isDone ? 'line-through' : 'none', fontSize: '0.9rem' }}>
                      {langMode === 'en' ? chk.en : chk.vi}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
