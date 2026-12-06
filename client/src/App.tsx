import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  FolderInput,
  Globe,
  Layers,
  Menu,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { api, isServerGeminiEnabled } from './api';
import { BrandLogo } from './components/BrandLogo';
import { CrawlerView } from './components/CrawlerView';
import { LabsView } from './components/LabsView';
import { LessonsView } from './components/LessonsView';
import { LocalImportView } from './components/LocalImportView';
import { RoadmapView } from './components/RoadmapView';
import { SettingsDialog, type ThemeChoice } from './components/SettingsDialog';
import { ToolboxView } from './components/ToolboxView';
import { LESSONS, LESSON_STORAGE_KEY } from './data/lessons';
import type { Challenge, CtftimeEvent, LangMode, RoadmapModule, RuntimeMode, SettingsData, TrackId } from './types';

type TabId = 'roadmap' | 'lessons' | 'labs' | 'crawler' | 'local' | 'toolbox';

const TAB_TITLES: Record<TabId, string> = {
  roadmap: 'Lộ trình học CTF Forensics',
  lessons: 'Bài học & Giáo trình Forensics',
  labs: 'Phòng Lab & Kho bài tập',
  crawler: 'Kho Tự động & Dịch thuật',
  local: 'Nhập & Soi tệp từ máy',
  toolbox: 'Toolbox & Cheat Sheet',
};

function readStoredCompletedLessons(): string[] {
  try {
    const raw = localStorage.getItem(LESSON_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((item): item is string => typeof item === 'string')));
  } catch {
    return [];
  }
}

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
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [modules, setModules] = useState<RoadmapModule[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [langMode, setLangMode] = useState<LangMode>('vi');
  const [trackFilter, setTrackFilter] = useState<'all' | TrackId>('all');
  const [selectedLabId, setSelectedLabId] = useState<string>('');
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>(readStoredCompletedLessons);
  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => {
    const initialDone = new Set(readStoredCompletedLessons());
    const firstIncomplete = LESSONS.find((l) => !initialDone.has(l.id));
    return firstIncomplete?.id || LESSONS[0]?.id || '';
  });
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
        byId.set(
          item.id,
          existing
            ? { ...item, solved: existing.solved || item.solved, user_notes: existing.user_notes || item.user_notes }
            : item
        );
      }
      return Array.from(byId.values());
    });
  }, []);

  const runAutoSync = useCallback(
    async (force = false) => {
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
      } finally {
        setSyncStatus('synced');
      }
    },
    [mergeChallenges]
  );

  const loadAll = useCallback(async () => {
    try {
      const mode = await api.runtimeMode();
      setRuntimeMode(mode);
      setServerGeminiEnabled(isServerGeminiEnabled());
      const [mods, chals, sett] = await Promise.all([api.roadmap(), api.challenges(), api.getSettings()]);
      setModules(mods);
      setChallenges(chals);
      setSettings(sett);
      setLangMode(sett.default_lang || 'vi');
      setLoadError('');
      void runAutoSync(false);
    } catch (err) {
      setLoadError((err as Error).message);
    }
  }, [runAutoSync]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    try {
      localStorage.setItem(LESSON_STORAGE_KEY, JSON.stringify(completedLessonIds));
    } catch {}
  }, [completedLessonIds]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const next: ThemeChoice = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
        setTheme(next);
        const meta = document.querySelector('meta[name="color-scheme"]');
        if (meta) meta.setAttribute('content', next === 'system' ? 'light dark' : next);
      } else if (e.key === LESSON_STORAGE_KEY) {
        setCompletedLessonIds(readStoredCompletedLessons());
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
    const total = challenges.length;
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return { solved, total, pct };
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

  const lessonProgressPct = useMemo(() => {
    return LESSONS.length > 0 ? Math.round((completedLessonIds.length / LESSONS.length) * 100) : 0;
  }, [completedLessonIds.length]);

  const toggleLessonCompleted = useCallback((lessonId: string) => {
    setCompletedLessonIds((prev) =>
      prev.includes(lessonId) ? prev.filter((id) => id !== lessonId) : [...prev, lessonId]
    );
  }, []);

  const markLessonCompleted = useCallback((lessonId: string) => {
    setCompletedLessonIds((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]));
  }, []);

  const openLessonInCourse = useCallback((lessonId: string) => {
    setSelectedLessonId(lessonId);
    setActiveTab('lessons');
    setDrawerOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const openChallengeInLabs = (track: 'all' | TrackId, challengeId?: string) => {
    setTrackFilter(track);
    if (challengeId) setSelectedLabId(challengeId);
    setActiveTab('labs');
    setDrawerOpen(false);
  };

  const selectTab = (tab: TabId) => {
    setActiveTab(tab);
    setDrawerOpen(false);
  };

  return (
    <div className="app-layout">
      <div
        className="mobile-backdrop"
        data-open={drawerOpen ? 'true' : undefined}
        onClick={() => setDrawerOpen(false)}
      />

      {/* Left Sidebar Navigation */}
      <aside className="sidebar" data-open={drawerOpen ? 'true' : undefined} aria-label="Thanh điều hướng chính">
        <div>
          <div className="brand" style={{ justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.72rem' }}>
              <BrandLogo size={38} />
              <div>
                <h1 className="brand-title">TraceLab</h1>
                <p className="brand-sub">Digital Forensics Academy</p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm mobile-menu-btn"
              onClick={() => setDrawerOpen(false)}
              aria-label="Đóng menu"
            >
              <X size={15} />
            </button>
          </div>

          <nav className="sidebar-nav">
            <button
              type="button"
              className="nav-item"
              aria-current={activeTab === 'roadmap' ? 'page' : undefined}
              onClick={() => selectTab('roadmap')}
            >
              <span className="nav-item-main">
                <Compass size={17} />
                <span>Lộ trình</span>
              </span>
              <span className="nav-pill">5</span>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={activeTab === 'lessons' ? 'page' : undefined}
              onClick={() => selectTab('lessons')}
            >
              <span className="nav-item-main">
                <BookOpen size={17} />
                <span>Bài học</span>
              </span>
              <span className="nav-pill tabular">
                {completedLessonIds.length}/{LESSONS.length}
              </span>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={activeTab === 'labs' ? 'page' : undefined}
              onClick={() => selectTab('labs')}
            >
              <span className="nav-item-main">
                <Layers size={17} />
                <span>Phòng Lab</span>
              </span>
              <span className="nav-pill tabular">{challenges.length}</span>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={activeTab === 'crawler' ? 'page' : undefined}
              onClick={() => selectTab('crawler')}
            >
              <span className="nav-item-main">
                <Globe size={17} />
                <span>Kho Tự động</span>
              </span>
              {autoFeedItems.length > 0 && <span className="nav-pill tabular">+{autoFeedItems.length}</span>}
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={activeTab === 'local' ? 'page' : undefined}
              onClick={() => selectTab('local')}
            >
              <span className="nav-item-main">
                <FolderInput size={17} />
                <span>Nhập từ máy</span>
              </span>
            </button>

            <button
              type="button"
              className="nav-item"
              aria-current={activeTab === 'toolbox' ? 'page' : undefined}
              onClick={() => selectTab('toolbox')}
            >
              <span className="nav-item-main">
                <Wrench size={17} />
                <span>Toolbox</span>
              </span>
            </button>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="sidebar-progress-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Bài học</span>
              <strong className="tabular mono">
                {completedLessonIds.length}/{LESSONS.length}
              </strong>
            </div>
            <div style={{ height: 5, borderRadius: 999, background: 'var(--bg-surface)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${lessonProgressPct}%`,
                  height: '100%',
                  background: 'var(--accent)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '0.8rem',
                marginTop: '0.2rem',
              }}
            >
              <span style={{ color: 'var(--ink-muted)' }}>Phòng Lab</span>
              <strong className="tabular mono">
                {stats.solved}/{stats.total}
              </strong>
            </div>
            <div style={{ height: 5, borderRadius: 999, background: 'var(--bg-surface)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${stats.pct}%`,
                  height: '100%',
                  background: 'var(--solved)',
                  transition: 'width 0.25s ease',
                }}
              />
            </div>
          </div>

          <div className="sync-status">
            <span className={`sync-dot ${syncStatus === 'syncing' ? 'sync-dot-busy' : ''}`} />
            <span>
              {syncStatus === 'syncing'
                ? 'Đang tự động cập nhật bài...'
                : `Đồng bộ tự động (${autoFeedItems.length} bài)`}
            </span>
          </div>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="workspace-col">
        <header className="topbar-minimal">
          <div className="topbar-title-group">
            <button
              type="button"
              className="btn btn-sm mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Mở menu điều hướng"
            >
              <Menu size={16} />
            </button>
            <span className="topbar-section-title">{TAB_TITLES[activeTab]}</span>
          </div>

          <div className="topbar-actions">
            <div className="seg-group" role="group" aria-label="Ngôn ngữ">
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
              autoFeedCount={autoFeedItems.length}
              completedLessonIds={completedLessonIds}
              onOpenLesson={openLessonInCourse}
              onOpenTrackLabs={openChallengeInLabs}
            />
          )}

          {activeTab === 'lessons' && (
            <LessonsView
              lessons={LESSONS}
              challenges={challenges}
              langMode={langMode}
              selectedLessonId={selectedLessonId}
              completedLessonIds={completedLessonIds}
              onSelectLesson={(lessonId) => {
                setSelectedLessonId(lessonId);
                window.scrollTo(0, 0);
              }}
              onToggleComplete={toggleLessonCompleted}
              onMarkComplete={markLessonCompleted}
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
      </div>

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
