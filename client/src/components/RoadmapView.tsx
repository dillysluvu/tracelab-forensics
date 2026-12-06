import { useEffect, useState } from 'react';
import { ArrowRight, Check, CheckSquare, Copy, Square } from 'lucide-react';
import type { LangMode, RoadmapModule, TrackId } from '../types';
import { SafeMarkdown } from './SafeMarkdown';

interface RoadmapViewProps {
  modules: RoadmapModule[];
  langMode: LangMode;
  onOpenTrackLabs: (track: TrackId) => void;
}

const CHECKLIST_STORAGE_KEY = 'tracelab-roadmap-checks';

export function RoadmapView({ modules, langMode, onOpenTrackLabs }: RoadmapViewProps) {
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

  return (
    <section aria-labelledby="roadmap-heading">
      <div className="page-header">
        <div>
          <h2 id="roadmap-heading">Lộ trình học CTF Forensics (5 Chặng chuẩn)</h2>
          <p>
            Đi tuần tự từ kiểm tra nhanh tệp lạ, tách tệp & giấu tin, phân tích PCAP mạng, khôi phục ảnh đĩa cho đến điều tra RAM và nhật ký hệ thống.
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gap: '1rem' }}>
        {modules.map((mod) => {
          const pct = mod.stats.total > 0 ? Math.round((mod.stats.solved / mod.stats.total) * 100) : 0;
          const title = langMode === 'en' ? mod.title_en : langMode === 'vi' ? mod.title_vi : `${mod.title_vi} (${mod.title_en})`;
          const summary = langMode === 'en' ? mod.summary_en : mod.summary_vi;

          return (
            <article key={mod.id} className="panel" style={{ display: 'grid', gap: '0.85rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <span className="badge badge-track mono">0{mod.order_index}</span>
                    <span className="badge">
                      {mod.stats.solved}/{mod.stats.total} bài hoàn thành ({pct}%)
                    </span>
                  </div>
                  <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{title}</h3>
                  <p style={{ margin: '0.3rem 0 0', color: 'var(--ink-muted)', maxWidth: '76ch' }}>{summary}</p>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => onOpenTrackLabs(mod.track)}
                >
                  <span>Luyện bài tập chặng này</span>
                  <ArrowRight size={15} />
                </button>
              </div>

              <div
                aria-label={`Tiến độ ${title}`}
                style={{
                  height: 6,
                  borderRadius: 999,
                  background: 'var(--bg-subtle)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    background: 'var(--solved)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>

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
