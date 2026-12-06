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
  triage: 'Triage & Magic Bytes',
  'file-stego': 'File & Stego',
  network: 'Network (PCAP)',
  disk: 'Disk & Git',
  'memory-logs': 'Memory & Logs',
};

export function ChallengeDossier({
  challenge,
  langMode,
  onUpdated,
  onDeleted,
}: ChallengeDossierProps) {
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
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem' }}>
        <div style={{ display: 'grid', gap: '0.35rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', alignItems: 'center' }}>
            <span className="badge badge-track">{TRACK_LABELS[challenge.track] || challenge.track}</span>
            <span className={`badge badge-${challenge.difficulty}`}>{challenge.difficulty}</span>
            <span className="badge">{challenge.source_name}</span>
            {challenge.solved && (
              <span className="badge badge-easy">
                <CheckCircle2 size={13} /> Đã hoàn thành
              </span>
            )}
          </div>
          <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{title}</h3>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleRetranslate}
            disabled={translating}
            title="Dịch lại đề bài và hướng dẫn sang Tiếng Việt bằng cấu hình dịch hiện tại"
          >
            <Languages size={14} />
            <span>{translating ? 'Đang dịch...' : 'Dịch lại VI'}</span>
          </button>

          {challenge.source_url && (
            <a
              className="btn btn-sm"
              href={challenge.source_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={14} />
              <span>Nguồn gốc</span>
            </a>
          )}

          {challenge.source_type !== 'lab' && (
            <button type="button" className="btn btn-sm" onClick={handleDelete} title="Xóa bài khỏi thư viện">
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {actionError && <div className="alert alert-err">{actionError}</div>}

      <div className="dossier-prose">
        {langMode === 'bilingual' ? (
          <div className="grid-2">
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
        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem' }}>
          <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem' }}>Tệp chứng cứ đính kèm</h4>
          <div style={{ display: 'grid', gap: '0.5rem' }}>
            {challenge.files.map((f) => (
              <div
                key={f.name}
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                  padding: '0.6rem 0.75rem',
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
                    {f.sha256 ? ` · SHA256: ${f.sha256.slice(0, 14)}...` : ''}
                    {f.fileType ? ` · ${f.fileType.slice(0, 60)}` : ''}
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
                        <span>Soi nhanh Hex & Strings</span>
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
                        <span>Tải về</span>
                      </a>
                    </>
                  ) : (
                    <span className="badge">Tệp cục bộ trên trình duyệt (xem Triage ở dưới)</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {hexPreview && (
            <div className="panel" style={{ marginTop: '0.7rem', background: 'var(--bg-canvas)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <div>
                  <strong className="mono">{hexPreview.filename}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--evidence)' }}>
                    Magic signature: {hexPreview.magic}
                  </div>
                </div>
                <button type="button" className="btn btn-sm" onClick={() => setHexPreview(null)}>
                  Đóng soi nhanh
                </button>
              </div>
              <pre className="hex-dump">{hexPreview.hexDump}</pre>
              {hexPreview.stringsPreview.length > 0 && (
                <div style={{ marginTop: '0.6rem' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginBottom: '0.25rem' }}>
                    Chuỗi ASCII trích được (4 KB đầu):
                  </div>
                  <pre className="hex-dump">{hexPreview.stringsPreview.join('\n')}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Flag submission or Study completion */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem' }}>
        {challenge.has_flag_check ? (
          <form onSubmit={handleSubmitFlag} style={{ display: 'grid', gap: '0.55rem' }}>
            <label htmlFor={`flag-${challenge.id}`} style={{ fontWeight: 600, fontSize: '0.94rem' }}>
              Nộp Flag ({challenge.flag_format})
            </label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <input
                id={`flag-${challenge.id}`}
                type="text"
                className="input mono"
                placeholder={`Nhập flag theo dạng ${challenge.flag_format}`}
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
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              Định dạng Flag: <code className="md-inline-code">{challenge.flag_format}</code> (bài nghiên cứu / file cục bộ)
            </span>
            <button
              type="button"
              className={`btn ${challenge.solved ? 'btn-solved' : 'btn-primary'}`}
              onClick={handleToggleStudySolved}
            >
              <CheckCircle2 size={15} />
              <span>{challenge.solved ? 'Đã hoàn thành (bấm để bỏ đánh dấu)' : 'Đánh dấu đã hoàn thành'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Progressive Hints */}
      {challenge.hints.length > 0 && (
        <div>
          <h4 style={{ margin: '0 0 0.45rem', fontSize: '0.96rem' }}>Gợi ý từng bước</h4>
          {challenge.hints.map((h, i) => (
            <details key={i} className="forensic-details">
              <summary>Gợi ý #{i + 1}</summary>
              <div className="details-body">
                <SafeMarkdown content={langMode === 'en' ? h.en : h.vi} />
              </div>
            </details>
          ))}
        </div>
      )}

      {/* Walkthrough / Writeup */}
      {(challenge.writeup_vi || challenge.writeup_en) && (
        <details className="forensic-details">
          <summary>Hướng dẫn giải chi tiết (Writeup / Triage Notes)</summary>
          <div className="details-body">
            {langMode === 'bilingual' && challenge.writeup_en && challenge.writeup_vi !== challenge.writeup_en ? (
              <div className="grid-2">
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
        </details>
      )}

      {/* Personal Investigation Notes */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem', display: 'grid', gap: '0.45rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label htmlFor={`notes-${challenge.id}`} style={{ fontWeight: 600, fontSize: '0.94rem' }}>
            Ghi chú điều tra cá nhân
          </label>
          {notesSavedMsg && <span style={{ fontSize: '0.82rem', color: 'var(--solved)' }}>{notesSavedMsg}</span>}
        </div>
        <textarea
          id={`notes-${challenge.id}`}
          className="textarea"
          placeholder="Ghi lại offset, bộ lọc tshark, lệnh Python hoặc key giải mã bạn tìm được..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-sm" onClick={handleSaveNotes} disabled={savingNotes}>
            <Save size={14} />
            <span>{savingNotes ? 'Đang lưu...' : 'Lưu ghi chú'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
