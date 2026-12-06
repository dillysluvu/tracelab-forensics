import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Compass,
  FolderInput,
  Globe,
  Layers,
  Settings,
  Wrench,
} from 'lucide-react';
import { api, isServerGeminiEnabled } from './api';
import { CrawlerView } from './components/CrawlerView';
import { LabsView } from './components/LabsView';
import { LocalImportView } from './components/LocalImportView';
import { RoadmapView } from './components/RoadmapView';
import { SettingsDialog, type ThemeChoice } from './components/SettingsDialog';
import { ToolboxView } from './components/ToolboxView';
import type { Challenge, CtftimeEvent, LangMode, RoadmapModule, RuntimeMode, SettingsData, TrackId } from './types';

type TabId = 'roadmap' | 'labs' | 'crawler' | 'local' | 'toolbox';

function readStoredTheme(): ThemeChoice {
  try {
    const val = localStorage.getItem('color-scheme');
    if (val === 'light' || val === 'dark') return val;
  } catch {}
  return 'system';
}

function applyThemeChoice(choice: ThemeChoice) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  const content = choice === 'system' ? 'light dark' : choice;
  if (meta) meta.setAttribute('content', content);
  try {
    if (choice === 'system') localStorage.removeItem('color-scheme');
    else localStorage.setItem('color-scheme', choice);
  } catch {}
}

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('roadmap');
  const [modules, setModules] = useState<RoadmapModule[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [langMode, setLangMode] = useState<LangMode>('vi');
  const [trackFilter, setTrackFilter] = useState<'all' | TrackId>('all');
  const [selectedLabId, setSelectedLabId] = useState<string>('');
  const [runtimeMode, setRuntimeMode] = useState<RuntimeMode>('vercel-cloud');
  const [serverGeminiEnabled, setServerGeminiEnabled] = useState(false);

  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const [lastSyncedAt, setLastSyncedAt] = useState('');
  const [autoFeedItems, setAutoFeedItems] = useState<Challenge[]>([]);
  const [ctftimeEvents, setCtftimeEvents] = useState<CtftimeEvent[]>([]);

  const [theme, setTheme] = useState<ThemeChoice>(readStoredTheme);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [loadError, setLoadError] = useState('');

  const mergeChallenges = useCallback((incoming: Challenge[]) => {
    if (incoming.length === 0) return;
    setChallenges((prev) => {
      const byId = new Map(prev.map((c) => [c.id, c]));
      for (const item of incoming) {
        const existing = byId.get(item.id);
        byId.set(item.id, existing ? { ...item, solved: existing.solved || item.solved, user_notes: existing.user_notes || item.user_notes } : item);
      }
      return Array.from(byId.values());
    });
  }, []);

  const runAutoSync = useCallback(async (force = false) => {
    setSyncStatus('syncing');
    try {
      const feed = await api.autoFeed(force);
      if (Array.isArray(feed.items) && feed.items.length > 0) {
        setAutoFeedItems(feed.items);
        mergeChallenges(feed.items);
        api.roadmap().then(setModules).catch(() => {});
      }
      if (Array.isArray(feed.ctftime)) {
        setCtftimeEvents(feed.ctftime);
      }
      if (feed.synced_at) setLastSyncedAt(feed.synced_at);
    } catch {
      // Keep baseline catalog usable if offline
    } finally {
      setSyncStatus('synced');
    }
  }, [mergeChallenges]);

  const loadAll = useCallback(async () => {
    try {
      const mode = await api.runtimeMode();
      setRuntimeMode(mode);
      setServerGeminiEnabled(isServerGeminiEnabled());
      const [mods, chals, sett] = await Promise.all([
        api.roadmap(),
        api.challenges(),
        api.getSettings(),
      ]);
      setModules(mods);
      setChallenges(chals);
      setSettings(sett);
      setLangMode(sett.default_lang || 'vi');
      setLoadError('');
      // Automatically crawl live Forensics feed & CTFtime in background (zero click)
      void runAutoSync(false);
    } catch (err) {
      setLoadError((err as Error).message);
    }
  }, [runAutoSync]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next: ThemeChoice = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setTheme(next);
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', next === 'system' ? 'light dark' : next);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const handleThemeChange = (next: ThemeChoice) => {
    setTheme(next);
    applyThemeChoice(next);
  };

  const handleLangChange = async (next: LangMode) => {
    setLangMode(next);
    try {
      const updated = await api.saveSettings({ default_lang: next });
      setSettings(updated);
    } catch {}
  };

  const stats = useMemo(() => {
    const solved = challenges.filter((c) => c.solved).length;
    return { solved, total: challenges.length };
  }, [challenges]);

  const handleChallengeUpdated = (updated: Challenge) => {
    setChallenges((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    api.roadmap().then(setModules).catch(() => {});
  };

  const handleChallengeAdded = (added: Challenge) => {
    setChallenges((prev) => {
      const exists = prev.some((c) => c.id === added.id);
      return exists ? prev.map((c) => (c.id === added.id ? added : c)) : [added, ...prev];
    });
    api.roadmap().then(setModules).catch(() => {});
  };

  const handleChallengeDeleted = (id: string) => {
    setChallenges((prev) => prev.filter((c) => c.id !== id));
    api.roadmap().then(setModules).catch(() => {});
  };

  const openChallengeInLabs = (track: 'all' | TrackId, challengeId?: string) => {
    setTrackFilter(track);
    if (challengeId) setSelectedLabId(challengeId);
    setActiveTab('labs');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">0x</div>
          <div>
            <h1 className="brand-title">TraceLab</h1>
            <p className="brand-sub">Học CTF Forensics thực chiến</p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Điều hướng chính">
          <button
            type="button"
            className="nav-tab"
            aria-current={activeTab === 'roadmap' ? 'page' : undefined}
            onClick={() => setActiveTab('roadmap')}
          >
            <Compass size={16} />
            <span>Lộ trình</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-current={activeTab === 'labs' ? 'page' : undefined}
            onClick={() => setActiveTab('labs')}
          >
            <Layers size={16} />
            <span>Phòng Lab</span>
            <span className="nav-count">{challenges.length}</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-current={activeTab === 'crawler' ? 'page' : undefined}
            onClick={() => setActiveTab('crawler')}
          >
            <Globe size={16} />
            <span>Kho Tự động & Dịch</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-current={activeTab === 'local' ? 'page' : undefined}
            onClick={() => setActiveTab('local')}
          >
            <FolderInput size={16} />
            <span>Tệp của bạn</span>
          </button>
          <button
            type="button"
            className="nav-tab"
            aria-current={activeTab === 'toolbox' ? 'page' : undefined}
            onClick={() => setActiveTab('toolbox')}
          >
            <Wrench size={16} />
            <span>Toolbox</span>
          </button>
        </nav>

        <div className="topbar-right">
          <span className="progress-pill" title="Số bài đã hoàn thành">
            {stats.solved}/{stats.total} đã xong
          </span>

          <div className="seg-group" role="group" aria-label="Chuyển ngôn ngữ hiển thị">
            <button
              type="button"
              className="seg-btn"
              aria-pressed={langMode === 'vi'}
              onClick={() => handleLangChange('vi')}
            >
              VI
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={langMode === 'en'}
              onClick={() => handleLangChange('en')}
            >
              EN
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={langMode === 'bilingual'}
              onClick={() => handleLangChange('bilingual')}
            >
              Song ngữ
            </button>
          </div>

          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setSettingsOpen(true)}
            aria-label="Mở cài đặt"
          >
            <Settings size={15} />
            <span>Cài đặt</span>
          </button>
        </div>
      </header>

      <main className="main-content">
        {loadError && (
          <div className="alert alert-err" style={{ marginBottom: '1rem' }}>
            Không kết nối được backend TraceLab: {loadError}
          </div>
        )}

        {activeTab === 'roadmap' && (
          <RoadmapView
            modules={modules}
            challenges={challenges}
            langMode={langMode}
            syncStatus={syncStatus}
            autoFeedCount={autoFeedItems.length}
            onOpenTrackLabs={openChallengeInLabs}
          />
        )}

        {activeTab === 'labs' && (
          <LabsView
            challenges={challenges}
            langMode={langMode}
            trackFilter={trackFilter}
            initialSelectedId={selectedLabId}
            onTrackFilterChange={setTrackFilter}
            onChallengeUpdated={handleChallengeUpdated}
            onChallengeDeleted={handleChallengeDeleted}
          />
        )}

        {activeTab === 'crawler' && (
          <CrawlerView
            autoFeedItems={autoFeedItems}
            ctftimeEvents={ctftimeEvents}
            syncStatus={syncStatus}
            lastSyncedAt={lastSyncedAt}
            onSyncNow={() => runAutoSync(true)}
            onAddedChallenge={handleChallengeAdded}
            onOpenChallenge={(c) => openChallengeInLabs(c.track, c.id)}
          />
        )}

        {activeTab === 'local' && (
          <LocalImportView
            runtimeMode={runtimeMode}
            onImported={(c) => {
              handleChallengeAdded(c);
              setSelectedLabId(c.id);
            }}
            onOpenLabs={() => setActiveTab('labs')}
          />
        )}

        {activeTab === 'toolbox' && <ToolboxView />}
      </main>

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        runtimeMode={runtimeMode}
        serverGeminiEnabled={serverGeminiEnabled}
        challenges={challenges}
        theme={theme}
        onThemeChange={handleThemeChange}
        langMode={langMode}
        onLangModeChange={handleLangChange}
        settings={settings}
        onSettingsUpdated={setSettings}
      />
    </div>
  );
}
export default App;
