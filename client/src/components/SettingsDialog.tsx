import { useEffect, useId, useRef, useState } from 'react';
import { Download, KeyRound, Monitor, Moon, Sun, X } from 'lucide-react';
import { api } from '../api';
import { exportCloudBackup } from '../cloudStore';
import type { Challenge, LangMode, RuntimeMode, SettingsData } from '../types';

export type ThemeChoice = 'system' | 'light' | 'dark';

interface SettingsDialogProps {
  open: boolean;
  onClose: () => void;
  runtimeMode: RuntimeMode;
  serverGeminiEnabled: boolean;
  challenges: Challenge[];
  theme: ThemeChoice;
  onThemeChange: (t: ThemeChoice) => void;
  langMode: LangMode;
  onLangModeChange: (l: LangMode) => void;
  settings: SettingsData | null;
  onSettingsUpdated: (s: SettingsData) => void;
}

export function SettingsDialog({
  open,
  onClose,
  runtimeMode,
  serverGeminiEnabled,
  challenges,
  theme,
  onThemeChange,
  langMode,
  onLangModeChange,
  settings,
  onSettingsUpdated,
}: SettingsDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [provider, setProvider] = useState<'free' | 'gemini'>(settings?.translation_provider || 'free');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (settings) {
      setProvider(settings.translation_provider);
    }
  }, [settings]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  // Fallback for browsers without native closedby="any" light-dismiss
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const onBackdropClick = (event: MouseEvent) => {
      if (event.target !== dlg) return;
      const rect = dlg.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dlg.close();
    };
    dlg.addEventListener('click', onBackdropClick);
    return () => dlg.removeEventListener('click', onBackdropClick);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const payload: Partial<SettingsData> & { gemini_api_key?: string } = {
        translation_provider: provider,
        default_lang: langMode,
      };
      if (apiKeyInput.trim()) {
        payload.gemini_api_key = apiKeyInput.trim();
      }
      const updated = await api.saveSettings(payload);
      onSettingsUpdated(updated);
      setApiKeyInput('');
      setStatusMsg({ ok: true, text: 'Đã lưu cấu hình thành công.' });
    } catch (err) {
      setStatusMsg({ ok: false, text: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const handleTestGemini = async () => {
    setTesting(true);
    setStatusMsg(null);
    try {
      const res = await api.testGemini(apiKeyInput.trim());
      setStatusMsg({ ok: true, text: `Gemini OK — bản dịch thử: "${res.sample}"` });
    } catch (err) {
      setStatusMsg({ ok: false, text: (err as Error).message });
    } finally {
      setTesting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="modal-header">
        <h3 id={titleId}>Cài đặt & Tùy chọn dịch thuật</h3>
        <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Đóng cài đặt">
          <X size={16} />
        </button>
      </div>

      <div className="modal-body">
        <div>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>
            Giao diện màu (Color Scheme)
          </label>
          <div className="seg-group" role="group" aria-label="Chọn giao diện">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={theme === 'system'}
              onClick={() => onThemeChange('system')}
            >
              <Monitor size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Hệ thống
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={theme === 'light'}
              onClick={() => onThemeChange('light')}
            >
              <Sun size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Sáng
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={theme === 'dark'}
              onClick={() => onThemeChange('dark')}
            >
              <Moon size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />
              Tối
            </button>
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>
            Ngôn ngữ hiển thị mặc định
          </label>
          <div className="seg-group" role="group" aria-label="Ngôn ngữ hiển thị">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={langMode === 'vi'}
              onClick={() => onLangModeChange('vi')}
            >
              Tiếng Việt
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={langMode === 'en'}
              onClick={() => onLangModeChange('en')}
            >
              English
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={langMode === 'bilingual'}
              onClick={() => onLangModeChange('bilingual')}
            >
              Song ngữ (EN + VI)
            </button>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.9rem' }}>
          {serverGeminiEnabled && (
            <div className="alert alert-ok" style={{ marginBottom: '0.75rem' }}>
              Gemini AI từ Server đang được bật sẵn cho mọi bài tự động crawl & dịch thuật.
            </div>
          )}
          <label htmlFor="provider-select" style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>
            Bộ máy dịch Anh ↔ Việt (tự động giữ nguyên khối code/lệnh)
          </label>
          <select
            id="provider-select"
            className="select"
            value={provider}
            onChange={(e) => setProvider(e.target.value as 'free' | 'gemini')}
          >
            <option value="free">Tự động miễn phí (Google / MyMemory + Cache SQLite)</option>
            <option value="gemini">Gemini API (dịch thuật ngữ CTF chuyên sâu hơn)</option>
          </select>

          <div style={{ marginTop: '0.75rem' }}>
            <label htmlFor="gemini-key" style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, marginBottom: '0.35rem' }}>
              <KeyRound size={15} />
              <span>Gemini API Key (tùy chọn)</span>
            </label>
            <input
              id="gemini-key"
              type="password"
              className="input"
              placeholder={
                settings?.has_gemini_key
                  ? `Đang lưu: ${settings.gemini_key_masked} (nhập mới để thay)`
                  : 'AIza... (bỏ trống nếu dùng dịch miễn phí)'
              }
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button type="button" className="btn btn-sm" onClick={handleTestGemini} disabled={testing}>
                {testing ? 'Đang kiểm tra...' : 'Thử kết nối Gemini'}
              </button>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.9rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong>Sao lưu tiến độ học tập</strong>
            <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Chế độ: {runtimeMode === 'vercel-cloud' ? 'Vercel Cloud (lưu trên trình duyệt)' : 'Local Server (SQLite)'}
            </div>
          </div>
          {runtimeMode === 'local' ? (
            <a className="btn btn-sm" href="/api/export" download>
              <Download size={14} />
              <span>Tải JSON</span>
            </a>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => exportCloudBackup(challenges)}>
              <Download size={14} />
              <span>Tải JSON</span>
            </button>
          )}
        </div>

        {statusMsg && (
          <div className={`alert ${statusMsg.ok ? 'alert-ok' : 'alert-err'}`}>{statusMsg.text}</div>
        )}
      </div>

      <div className="modal-footer">
        <button type="button" className="btn" onClick={onClose}>
          Đóng
        </button>
        <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </button>
      </div>
    </dialog>
  );
}
