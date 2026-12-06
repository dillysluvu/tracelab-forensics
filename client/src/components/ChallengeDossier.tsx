import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileSearch,
  Flag,
  Languages,
  Save,
  Trash2,
} from 'lucide-react';
import { api } from '../api';
import type { Challenge, HexPreview, LangMode } from '../types';
import { SafeMarkdown } from './SafeMarkdown';

interface ChallengeDossierProps {
  challenge: Challenge;
  langMode: LangMode;
  onUpdated: (updated: Challenge) => void;
  onDeleted: (id: string) => void;
}

const TRACK_LABELS: Record<string, string> = {
  triage: '01 · Triage & Magic Bytes',
  'file-stego': '02 · File & Stego',
  network: '03 · Network PCAP',
  disk: '04 · Disk & Git',
  'memory-logs': '05 · Memory & Logs',
};

type DossierTab = 'brief' | 'hints' | 'writeup' | 'notes';

export function ChallengeDossier({
  challenge,
  langMode,
  onUpdated,
  onDeleted,
}: ChallengeDossierProps) {
  const [dossierTab, setDossierTab] = useState<DossierTab>('brief');
  const [flagInput, setFlagInput] = useState('');
  const [submitFeedback, setSubmitFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [notes, setNotes] = useState(challenge.user_notes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSavedMsg, setNotesSavedMsg] = useState('');

  const [hexPreview, setHexPreview] = useState<HexPreview | null>(null);
  const [loadingHex, setLoadingHex] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    setDossierTab('brief');
    setFlagInput('');
    setSubmitFeedback(null);
    setNotes(challenge.user_notes || '');
    setNotesSavedMsg('');
    setHexPreview(null);
    setActionError('');
  }, [challenge.id, challenge.user_notes]);

  const handleSubmitFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagInput.trim()) return;
    setSubmitting(true);
    setSubmitFeedback(null);
    try {
      const res = await api.submitFlag(challenge.id, flagInput.trim());
      setSubmitFeedback({ ok: res.correct, text: res.message });
      if (res.correct) {
        onUpdated({ ...challenge, solved: true });
      }
    } catch (err) {
      setSubmitFeedback({ ok: false, text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStudySolved = async () => {
    try {
      const updated = await api.saveNotes(challenge.id, { solved: !challenge.solved });
      onUpdated(updated);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setNotesSavedMsg('');
    try {
      const updated = await api.saveNotes(challenge.id, { user_notes: notes });
      onUpdated(updated);
      setNotesSavedMsg('Đã lưu ghi chú');
      setTimeout(() => setNotesSavedMsg(''), 1800);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleHexPreview = async (filename: string, fileUrl?: string) => {
    setLoadingHex(true);
    setActionError('');
    try {
      const data = await api.hexPreview(challenge.id, filename, fileUrl);
      setHexPreview(data);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setLoadingHex(false);
    }
  };

  const handleRetranslate = async () => {
    setTranslating(true);
    setActionError('');
    try {
      const res = await api.retranslateChallenge(challenge);
      onUpdated(res.challenge);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setTranslating(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.deleteChallenge(challenge.id);
      onDeleted(challenge.id);
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  const title =
    langMode === 'en'
      ? challenge.title_en
      : langMode === 'vi'
        ? challenge.title_vi
        : `${challenge.title_vi} — ${challenge.title_en}`;

  return (
    <div className="panel" style={{ display: 'grid', gap: '1rem' }}>
      {/* Clean Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ display: 'grid', gap: '0.25rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            <span className="track-dot" data-track={challenge.track} />
            <span>{TRACK_LABELS[challenge.track] || challenge.track}</span>
            <span>·</span>
            <span style={{ textTransform: 'capitalize', fontWeight: 600 }}>{challenge.difficulty}</span>
            <span>·</span>
            <span>{challenge.source_name}</span>
            {challenge.solved && (
              <>
                <span>·</span>
                <span style={{ color: 'var(--solved)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <CheckCircle2 size={13} /> Đã xong
                </span>
              </>
            )}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.28rem', lineHeight: 1.3 }}>{title}</h3>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleRetranslate}
            disabled={translating}
            title="Dịch lại đề bài và hướng dẫn sang Tiếng Việt"
          >
            <Languages size={14} />
            <span>{translating ? 'Đang dịch...' : 'Dịch lại VI'}</span>
          </button>

          {challenge.source_url && (
            <a className="btn btn-sm" href={challenge.source_url} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={14} />
              <span>Nguồn</span>
            </a>
          )}

          {challenge.source_type !== 'lab' && (
            <button type="button" className="btn btn-sm" onClick={handleDelete} title="Xóa bài khỏi kho">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {actionError && <div className="alert alert-err">{actionError}</div>}

      {/* Internal Dossier Tabs */}
      <div className="dossier-tabs" role="tablist" aria-label="Chi tiết hồ sơ bài tập">
        <button
          type="button"
          role="tab"
          aria-selected={dossierTab === 'brief'}
          className="dossier-tab"
          onClick={() => setDossierTab('brief')}
        >
          Đề bài &amp; Chứng cứ
        </button>
        {challenge.hints.length > 0 && (
          <button
            type="button"
            role="tab"
            aria-selected={dossierTab === 'hints'}
            className="dossier-tab"
            onClick={() => setDossierTab('hints')}
          >
            Gợi ý ({challenge.hints.length})
          </button>
        )}
        {(challenge.writeup_vi || challenge.writeup_en) && (
          <button
            type="button"
            role="tab"
            aria-selected={dossierTab === 'writeup'}
            className="dossier-tab"
            onClick={() => setDossierTab('writeup')}
          >
            Hướng dẫn giải
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={dossierTab === 'notes'}
          className="dossier-tab"
          onClick={() => setDossierTab('notes')}
        >
          Ghi chú{notes.trim() ? ' •' : ''}
        </button>
      </div>

      {/* Tab 1: Brief, Evidence Files & Flag Submission */}
      {dossierTab === 'brief' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="dossier-prose">
            {langMode === 'bilingual' ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div>
                  <div className="badge" style={{ marginBottom: 6 }}>Tiếng Việt</div>
                  <SafeMarkdown content={challenge.description_vi} />
                </div>
                <div>
                  <div className="badge" style={{ marginBottom: 6 }}>English</div>
                  <SafeMarkdown content={challenge.description_en} />
                </div>
              </div>
            ) : (
              <SafeMarkdown content={langMode === 'en' ? challenge.description_en : challenge.description_vi} />
            )}
          </div>

          {challenge.files.length > 0 && (
            <div style={{ display: 'grid', gap: '0.5rem' }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--ink-secondary)' }}>
                Tệp chứng cứ
              </div>
              {challenge.files.map((f) => (
                <div
                  key={f.name}
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                    padding: '0.65rem 0.85rem',
                    borderRadius: 'var(--radius-sm)',
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-subtle)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div className="mono" style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                      {f.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                      {(f.size / 1024).toFixed(1)} KB
                      {f.sha256 ? ` · SHA256: ${f.sha256.slice(0, 12)}...` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    {f.source !== 'browser' ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => handleHexPreview(f.name, f.url)}
                          disabled={loadingHex}
                        >
                          <FileSearch size={14} />
                          <span>Soi Hex</span>
                        </button>
                        <a
                          className="btn btn-sm btn-primary"
                          href={
                            f.url ||
                            `/api/challenges/${encodeURIComponent(challenge.id)}/files/${encodeURIComponent(f.name)}`
                          }
                          download={f.name}
                        >
                          <Download size={14} />
                          <span>Tải file</span>
                        </a>
                      </>
                    ) : (
                      <span className="badge">Tệp cục bộ (xem tab Hướng dẫn giải)</span>
                    )}
                  </div>
                </div>
              ))}

              {hexPreview && (
                <div className="panel" style={{ background: 'var(--bg-canvas)', marginTop: '0.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div>
                      <strong className="mono">{hexPreview.filename}</strong>
                      <div style={{ fontSize: '0.82rem', color: 'var(--evidence)' }}>
                        Magic: {hexPreview.magic}
                      </div>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => setHexPreview(null)}>
                      Đóng
                    </button>
                  </div>
                  <pre className="hex-dump">{hexPreview.hexDump}</pre>
                  {hexPreview.stringsPreview.length > 0 && (
                    <div style={{ marginTop: '0.6rem' }}>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                        Chuỗi ASCII nổi bật:
                      </div>
                      <pre className="hex-dump">{hexPreview.stringsPreview.join('\n')}</pre>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.9rem' }}>
            {challenge.has_flag_check ? (
              <form onSubmit={handleSubmitFlag} style={{ display: 'grid', gap: '0.5rem' }}>
                <label htmlFor={`flag-${challenge.id}`} style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  Nộp Flag ({challenge.flag_format})
                </label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    id={`flag-${challenge.id}`}
                    type="text"
                    className="input mono"
                    placeholder={`Nhập flag dạng ${challenge.flag_format}`}
                    value={flagInput}
                    onChange={(e) => setFlagInput(e.target.value)}
                  />
                  <button type="submit" className="btn btn-primary" disabled={submitting} style={{ whiteSpace: 'nowrap' }}>
                    <Flag size={15} />
                    <span>{submitting ? 'Đang chấm...' : 'Kiểm tra'}</span>
                  </button>
                </div>
                {submitFeedback && (
                  <div className={`alert ${submitFeedback.ok ? 'alert-ok' : 'alert-err'}`}>
                    {submitFeedback.text}
                  </div>
                )}
              </form>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.6rem' }}>
                <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  Định dạng Flag tham khảo: <code className="md-inline-code">{challenge.flag_format}</code>
                </span>
                <button
                  type="button"
                  className={`btn ${challenge.solved ? 'btn-solved' : 'btn-primary'}`}
                  onClick={handleToggleStudySolved}
                >
                  <CheckCircle2 size={15} />
                  <span>{challenge.solved ? 'Đã hoàn thành' : 'Đánh dấu đã học xong'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Progressive Hints */}
      {dossierTab === 'hints' && (
        <div>
          {challenge.hints.map((h, i) => (
            <details key={i} className="forensic-details" open={i === 0}>
              <summary>Gợi ý #{i + 1}</summary>
              <div className="details-body">
                <SafeMarkdown content={langMode === 'en' ? h.en : h.vi} />
              </div>
            </details>
          ))}
        </div>
      )}

      {/* Tab 3: Walkthrough / Writeup */}
      {dossierTab === 'writeup' && (
        <div>
          {challenge.has_flag_check && !challenge.solved ? (
            <details className="forensic-details">
              <summary>Mở xem lời giải chi tiết (Spoiler Warning)</summary>
              <div className="details-body">
                <SafeMarkdown
                  content={
                    langMode === 'en'
                      ? challenge.writeup_en || challenge.writeup_vi
                      : challenge.writeup_vi || challenge.writeup_en
                  }
                />
              </div>
            </details>
          ) : langMode === 'bilingual' && challenge.writeup_en && challenge.writeup_vi !== challenge.writeup_en ? (
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div className="badge" style={{ marginBottom: 6 }}>Tiếng Việt</div>
                <SafeMarkdown content={challenge.writeup_vi} />
              </div>
              <div>
                <div className="badge" style={{ marginBottom: 6 }}>English</div>
                <SafeMarkdown content={challenge.writeup_en} />
              </div>
            </div>
          ) : (
            <SafeMarkdown
              content={
                langMode === 'en'
                  ? challenge.writeup_en || challenge.writeup_vi
                  : challenge.writeup_vi || challenge.writeup_en
              }
            />
          )}
        </div>
      )}

      {/* Tab 4: Personal Notes */}
      {dossierTab === 'notes' && (
        <div style={{ display: 'grid', gap: '0.6rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <label htmlFor={`notes-${challenge.id}`} style={{ fontWeight: 600, fontSize: '0.92rem' }}>
              Ghi chú điều tra cá nhân
            </label>
            {notesSavedMsg && <span style={{ fontSize: '0.82rem', color: 'var(--solved)' }}>{notesSavedMsg}</span>}
          </div>
          <textarea
            id={`notes-${challenge.id}`}
            className="textarea"
            style={{ minHeight: 180 }}
            placeholder="Ghi lại offset, bộ lọc tshark, lệnh Python hoặc key giải mã bạn tìm được..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSaveNotes} disabled={savingNotes}>
              <Save size={14} />
              <span>{savingNotes ? 'Đang lưu...' : 'Lưu ghi chú'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
