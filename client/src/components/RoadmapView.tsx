import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Cpu,
  FileSearch,
  FlaskConical,
  HardDrive,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Network,
  Square,
  Terminal,
} from 'lucide-react';
import type { Challenge, Difficulty, LangMode, RoadmapModule, TrackId } from '../types';
import { LESSONS, getLessonsByTrack, type Lesson } from '../data/lessons';
import { ForensicRadarDecor } from './BrandLogo';
import '../styles/roadmap.css';

export interface RoadmapViewProps {
  modules: RoadmapModule[];
  challenges: Challenge[];
  langMode: LangMode;
  autoFeedCount: number;
  completedLessonIds: string[];
  onOpenLesson: (lessonId: string) => void;
  onOpenTrackLabs: (track: 'all' | TrackId, challengeId?: string) => void;
}

type ViewMode = 'focus' | 'all';
type StageState = 'upcoming' | 'in-progress' | 'complete';

const CHECKLIST_STORAGE_KEY = 'tracelab-roadmap-checks';
const MAX_VISIBLE_LABS = 4;

const STAGE_SHORT_NAME: Record<TrackId, { vi: string; en: string }> = {
  triage: { vi: 'Triage & Magic', en: 'Triage & Magic' },
  'file-stego': { vi: 'File & Stego', en: 'File & Stego' },
  network: { vi: 'Network PCAP', en: 'Network PCAP' },
  disk: { vi: 'Disk & Git', en: 'Disk & Git' },
  'memory-logs': { vi: 'Memory & Logs', en: 'Memory & Logs' },
};

const STAGE_GOAL: Record<TrackId, { vi: string; en: string }> = {
  triage: {
    vi: 'Xác định định dạng thật, sửa Magic Bytes & đọc metadata EXIF.',
    en: 'Identify real file types, repair Magic Bytes & read EXIF metadata.',
  },
  'file-stego': {
    vi: 'Tách tệp lồng sau EOF và giải mã dữ liệu ẩn LSB ảnh/WAV.',
    en: 'Carve files past EOF markers & decode image/WAV LSB payloads.',
  },
  network: {
    vi: 'Lọc PCAP, khôi phục luồng HTTP, DNS tunneling & USB HID.',
    en: 'Filter PCAPs, rebuild HTTP streams, DNS exfil & USB HID keys.',
  },
  disk: {
    vi: 'Khôi phục tệp đã xóa từ ảnh đĩa & truy vết lịch sử Git.',
    en: 'Carve deleted files from disk images & trace Git history.',
  },
  'memory-logs': {
    vi: 'Dựng timeline log, soi dump RAM & giải mã payload XOR/Base64.',
    en: 'Build log timelines, inspect RAM dumps & decode XOR/Base64.',
  },
};

const DIFF_ORDER: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
};

function stripStagePrefix(raw: string): string {
  return raw.replace(/^(?:Chặng|Stage)\s*\d+\s*[:\-–]\s*/i, '').trim();
}

function TrackIcon({ track, size = 16 }: { track: TrackId; size?: number }) {
  if (track === 'triage') return <FileSearch size={size} />;
  if (track === 'file-stego') return <ImageIcon size={size} />;
  if (track === 'network') return <Network size={size} />;
  if (track === 'disk') return <HardDrive size={size} />;
  return <Cpu size={size} />;
}

function StageProgressRing({ pct, complete }: { pct: number; complete: boolean }) {
  const radius = 12.5;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circumference * (1 - clamped / 100);

  return (
    <span className="rm-ring" data-complete={complete} aria-hidden="true">
      <svg viewBox="0 0 32 32" width="32" height="32" className="rm-ring-svg">
        <circle className="rm-ring-track" cx="16" cy="16" r={radius} />
        <circle
          className="rm-ring-fill"
          cx="16"
          cy="16"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="rm-ring-label tabular">
        {complete ? <Check size={12} strokeWidth={3} /> : `${clamped}%`}
      </span>
    </span>
  );
}

function formatDifficulty(diff: Difficulty, langMode: LangMode): string {
  if (langMode === 'en') {
    if (diff === 'easy') return 'Easy';
    if (diff === 'medium') return 'Med';
    return 'Hard';
  }
  if (diff === 'easy') return 'Dễ';
  if (diff === 'medium') return 'TB';
  return 'Khó';
}

function getLessonTitle(lesson: Lesson, langMode: LangMode): string {
  return langMode === 'en' ? lesson.title_en : lesson.title_vi;
}

function prioritizeTrackChallenges(trackChallenges: Challenge[]): Challenge[] {
  return [...trackChallenges].sort((a, b) => {
    const aIsLab = a.source_type === 'lab' ? 0 : 1;
    const bIsLab = b.source_type === 'lab' ? 0 : 1;
    if (aIsLab !== bIsLab) return aIsLab - bIsLab;

    const aStarter = a.is_starter ? 0 : 1;
    const bStarter = b.is_starter ? 0 : 1;
    if (aStarter !== bStarter) return aStarter - bStarter;

    const aDiff = DIFF_ORDER[a.difficulty] ?? 1;
    const bDiff = DIFF_ORDER[b.difficulty] ?? 1;
    if (aDiff !== bDiff) return aDiff - bDiff;

    const aIconic = a.is_iconic ? 0 : 1;
    const bIconic = b.is_iconic ? 0 : 1;
    return aIconic - bIconic;
  });
}

export function RoadmapView({
  modules,
  challenges,
  langMode,
  autoFeedCount,
  completedLessonIds,
  onOpenLesson,
  onOpenTrackLabs,
}: RoadmapViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('focus');
  const [selectedTrack, setSelectedTrack] = useState<TrackId | null>(null);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_KEY) || '{}');
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [checkedIds]);

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);

  const orderedLessons = useMemo(
    () =>
      [...LESSONS].sort(
        (a, b) => a.stageNumber - b.stageNumber || a.orderInStage - b.orderInStage,
      ),
    [],
  );

  const summary = useMemo(() => {
    const totalLessons = orderedLessons.length;
    const completedLessons = orderedLessons.filter((l) => completedSet.has(l.id)).length;
    const totalChallenges = challenges.length;
    const solvedChallenges = challenges.filter((c) => c.solved).length;
    const nextLesson =
      orderedLessons.find((l) => !completedSet.has(l.id)) || orderedLessons[0] || null;
    const allLessonsCompleted = totalLessons > 0 && completedLessons === totalLessons;

    return {
      totalLessons,
      completedLessons,
      totalChallenges,
      solvedChallenges,
      nextLesson,
      allLessonsCompleted,
    };
  }, [orderedLessons, completedSet, challenges]);

  const stageEntries = useMemo(() => {
    const sortedModules = [...modules].sort((a, b) => a.order_index - b.order_index);
    return sortedModules.map((mod) => {
      const stageLessons = [...getLessonsByTrack(mod.track)].sort(
        (a, b) => a.orderInStage - b.orderInStage,
      );
      const lessonsDone = stageLessons.filter((l) => completedSet.has(l.id)).length;

      const trackChallenges = prioritizeTrackChallenges(
        challenges.filter((c) => c.track === mod.track),
      );
      const labsSolved = trackChallenges.filter((c) => c.solved).length;
      const labsTotal = trackChallenges.length;
      const visibleLabs = trackChallenges.slice(0, MAX_VISIBLE_LABS);

      const totalItems = stageLessons.length + labsTotal;
      const doneItems = lessonsDone + labsSolved;
      const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

      const allLessonsDone = stageLessons.length > 0 && lessonsDone === stageLessons.length;
      const allLabsDone = labsTotal > 0 ? labsSolved === labsTotal : true;
      const hasAnyProgress = lessonsDone > 0 || labsSolved > 0;

      let state: StageState = 'upcoming';
      if (allLessonsDone && allLabsDone) {
        state = 'complete';
      } else if (hasAnyProgress) {
        state = 'in-progress';
      }

      return {
        mod,
        stageLessons,
        lessonsDone,
        trackChallenges,
        visibleLabs,
        labsSolved,
        labsTotal,
        pct,
        state,
      };
    });
  }, [modules, challenges, completedSet]);

  const defaultTrack = useMemo<TrackId | null>(() => {
    const firstActive = stageEntries.find((e) => e.state !== 'complete');
    return (firstActive ?? stageEntries[0])?.mod.track ?? null;
  }, [stageEntries]);

  const activeTrack = selectedTrack ?? defaultTrack;

  const activeIndex = useMemo(() => {
    if (!activeTrack) return 0;
    const idx = stageEntries.findIndex((e) => e.mod.track === activeTrack);
    return idx >= 0 ? idx : 0;
  }, [stageEntries, activeTrack]);

  const activeStage = stageEntries[activeIndex] ?? null;

  const handleSelectStage = (track: TrackId) => {
    setSelectedTrack(track);
    if (viewMode !== 'focus') {
      setViewMode('focus');
    }
  };

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyCmd = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      window.setTimeout(() => {
        setCopiedCmd((curr) => (curr === cmd ? null : curr));
      }, 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const isEn = langMode === 'en';

  const ctaLabel = isEn
    ? summary.allLessonsCompleted
      ? 'Review Lessons'
      : summary.completedLessons > 0
        ? 'Continue Learning'
        : 'Start Learning'
    : summary.allLessonsCompleted
      ? 'Ôn lại bài học'
      : summary.completedLessons > 0
        ? 'Học bài tiếp theo'
        : 'Bắt đầu học';

  const labsPillTitle =
    autoFeedCount > 0
      ? isEn
        ? `${summary.solvedChallenges}/${summary.totalChallenges} solved (+${autoFeedCount} synced)`
        : `${summary.solvedChallenges}/${summary.totalChallenges} đã giải (+${autoFeedCount} tự động)`
      : undefined;

  return (
    <section className="rm-page" aria-labelledby="roadmap-heading">
      {/* 1. Compact Header Strip */}
      <header className="rm-header">
        <ForensicRadarDecor />
        <div className="rm-header-left">
          <h2 id="roadmap-heading" className="rm-header-title">
            {isEn ? 'CTF Forensics Roadmap' : 'Lộ trình CTF Forensics'}
          </h2>
          <p className="rm-header-tagline">
            {isEn
              ? '5 stages · Learn Theory → Practice Labs'
              : '5 chặng · Học lý thuyết → Thực hành Lab'}
          </p>
        </div>

        <div className="rm-header-right">
          <div className="rm-stat-pills" aria-label={isEn ? 'Overall progress' : 'Tiến độ tổng quan'}>
            <span className="rm-stat-pill" data-kind="lessons">
              <BookOpen size={14} aria-hidden="true" />
              <span className="rm-stat-label">{isEn ? 'Lessons' : 'Bài học'}</span>
              <strong className="rm-stat-val tabular">
                {summary.completedLessons}/{summary.totalLessons}
              </strong>
            </span>
            <span className="rm-stat-pill" data-kind="labs" title={labsPillTitle}>
              <FlaskConical size={14} aria-hidden="true" />
              <span className="rm-stat-label">{isEn ? 'Labs' : 'Phòng Lab'}</span>
              <strong className="rm-stat-val tabular">
                {summary.solvedChallenges}/{summary.totalChallenges}
              </strong>
            </span>
          </div>

          {summary.nextLesson && (
            <button
              type="button"
              className="btn btn-primary rm-cta-btn"
              onClick={() => onOpenLesson(summary.nextLesson!.id)}
            >
              <span>{ctaLabel}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </header>

      {/* 2. Skill Map Toolbar + 5-Stage Connected Interactive Skill Map */}
      <div className="rm-map-section">
        <div className="rm-map-bar">
          <span className="rm-map-kicker">
            {isEn ? '5-Stage Skill Map' : 'Bản đồ kỹ năng 5 chặng'}
          </span>

          <div
            className="seg-group rm-view-switch"
            role="group"
            aria-label={isEn ? 'Roadmap display mode' : 'Chế độ hiển thị lộ trình'}
          >
            <button
              type="button"
              className="seg-btn rm-seg-btn"
              aria-pressed={viewMode === 'focus'}
              onClick={() => setViewMode('focus')}
            >
              <LayoutGrid size={13} aria-hidden="true" />
              <span>{isEn ? 'Focused Map' : 'Sơ đồ tập trung'}</span>
            </button>
            <button
              type="button"
              className="seg-btn rm-seg-btn"
              aria-pressed={viewMode === 'all'}
              onClick={() => setViewMode('all')}
            >
              <List size={13} aria-hidden="true" />
              <span>{isEn ? 'All 5 Stages' : 'Toàn bộ 5 chặng'}</span>
            </button>
          </div>
        </div>

        <ol className="rm-skill-map" aria-label={isEn ? '5 forensics stages' : '5 chặng Forensics'}>
          {stageEntries.map((entry, idx) => {
            const num = String(entry.mod.order_index).padStart(2, '0');
            const shortName = isEn
              ? STAGE_SHORT_NAME[entry.mod.track].en
              : STAGE_SHORT_NAME[entry.mod.track].vi;
            const isSelected = viewMode === 'focus' && entry.mod.track === activeStage?.mod.track;
            const isLast = idx === stageEntries.length - 1;

            return (
              <li
                key={entry.mod.id}
                className="rm-node-wrap"
                data-track={entry.mod.track}
                data-done={entry.state === 'complete'}
                data-progress={entry.state === 'in-progress'}
              >
                <button
                  type="button"
                  className="rm-node-tile"
                  data-track={entry.mod.track}
                  data-state={entry.state}
                  data-selected={isSelected}
                  data-pointer={isSelected && viewMode === 'focus'}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectStage(entry.mod.track)}
                >
                  <span className="rm-tile-top">
                    <span className="rm-tile-ident">
                      <span className="rm-tile-icon" data-track={entry.mod.track}>
                        <TrackIcon track={entry.mod.track} size={15} />
                      </span>
                      <span className="rm-tile-num tabular">{num}</span>
                    </span>
                    <StageProgressRing pct={entry.pct} complete={entry.state === 'complete'} />
                  </span>

                  <span className="rm-tile-name">{shortName}</span>

                  <span className="rm-tile-telemetry tabular">
                    {isEn
                      ? `${entry.lessonsDone}/${entry.stageLessons.length} Lsn · ${entry.labsSolved}/${entry.labsTotal} Lab`
                      : `${entry.lessonsDone}/${entry.stageLessons.length} Bài · ${entry.labsSolved}/${entry.labsTotal} Lab`}
                  </span>
                </button>

                {!isLast && (
                  <span
                    className="rm-node-connector"
                    data-state={entry.state}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>

      {/* 3. Focused Stage Workspace (DEFAULT) OR All 5 Stages Compact Overview */}
      {viewMode === 'focus' && activeStage ? (
        <article
          key={activeStage.mod.id}
          className="rm-focus-card"
          data-track={activeStage.mod.track}
          data-state={activeStage.state}
        >
          {/* Crisp Single-Line Header */}
          <div className="rm-focus-head">
            <div className="rm-focus-ident">
              <div className="track-icon-box rm-focus-icon" data-track={activeStage.mod.track}>
                <TrackIcon track={activeStage.mod.track} size={18} />
              </div>
              <div className="rm-focus-titles">
                <div className="rm-focus-title-row">
                  <span className="rm-focus-num tabular">
                    {String(activeStage.mod.order_index).padStart(2, '0')}
                  </span>
                  <h3 className="rm-focus-title">
                    {stripStagePrefix(isEn ? activeStage.mod.title_en : activeStage.mod.title_vi)}
                  </h3>
                </div>
                <p className="rm-focus-goal">
                  {isEn
                    ? STAGE_GOAL[activeStage.mod.track].en
                    : STAGE_GOAL[activeStage.mod.track].vi}
                </p>
              </div>
            </div>

            <div className="rm-focus-meta">
              <span
                className="rm-stage-badge tabular"
                data-complete={activeStage.state === 'complete'}
              >
                {activeStage.state === 'complete' && <CheckCircle2 size={14} aria-hidden="true" />}
                <span>
                  {isEn
                    ? `${activeStage.lessonsDone}/${activeStage.stageLessons.length} Lsn · ${activeStage.labsSolved}/${activeStage.labsTotal} Lab`
                    : `${activeStage.lessonsDone}/${activeStage.stageLessons.length} Bài · ${activeStage.labsSolved}/${activeStage.labsTotal} Lab`}
                </span>
              </span>

              <div className="rm-stage-nav" role="group" aria-label={isEn ? 'Switch stage' : 'Chuyển chặng'}>
                <button
                  type="button"
                  className="rm-nav-step-btn"
                  disabled={activeIndex <= 0}
                  aria-label={isEn ? 'Previous stage' : 'Chặng trước'}
                  onClick={() => {
                    const prev = stageEntries[activeIndex - 1];
                    if (prev) setSelectedTrack(prev.mod.track);
                  }}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  className="rm-nav-step-btn"
                  disabled={activeIndex >= stageEntries.length - 1}
                  aria-label={isEn ? 'Next stage' : 'Chặng tiếp theo'}
                  onClick={() => {
                    const next = stageEntries[activeIndex + 1];
                    if (next) setSelectedTrack(next.mod.track);
                  }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </div>

          {/* 2-Column Action Flow: Step 1 Lessons -> Step 2 Practice Labs */}
          <div className="rm-action-flow">
            {/* Step 1: Bài học */}
            <div className="rm-lane">
              <div className="rm-lane-head">
                <span className="rm-lane-title">
                  <span className="rm-step-chip">1</span>
                  <span>{isEn ? 'Step 1: Lessons' : 'Bước 1: Bài học'}</span>
                </span>
                <span className="rm-lane-count tabular">
                  {activeStage.lessonsDone}/{activeStage.stageLessons.length}
                </span>
              </div>

              <div className="rm-item-list">
                {activeStage.stageLessons.map((lesson) => {
                  const isDone = completedSet.has(lesson.id);
                  const stepCode = `${lesson.stageNumber}.${lesson.orderInStage}`;
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      className="rm-item-row"
                      data-done={isDone}
                      onClick={() => onOpenLesson(lesson.id)}
                    >
                      <span className="rm-item-main">
                        {isDone ? (
                          <CheckCircle2 size={16} className="rm-status-done" aria-hidden="true" />
                        ) : (
                          <span className="rm-status-ring" aria-hidden="true" />
                        )}
                        <span className="rm-lesson-code tabular">{stepCode}</span>
                        <span className="rm-item-title">{getLessonTitle(lesson, langMode)}</span>
                      </span>
                      <span className="rm-item-right">
                        <span className="rm-duration-pill tabular">
                          ~{lesson.durationMin}
                          {isEn ? 'm' : 'p'}
                        </span>
                        <ChevronRight size={14} className="rm-item-chevron" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flow Connector */}
            <div className="rm-flow-bridge" aria-hidden="true">
              <span className="rm-bridge-arrow">
                <ArrowRight size={14} />
              </span>
            </div>

            {/* Step 2: Thực hành Lab */}
            <div className="rm-lane">
              <div className="rm-lane-head">
                <span className="rm-lane-title">
                  <span className="rm-step-chip">2</span>
                  <span>{isEn ? 'Step 2: Practice Labs' : 'Bước 2: Thực hành Lab'}</span>
                </span>
                <span className="rm-lane-count tabular">
                  {activeStage.labsSolved}/{activeStage.labsTotal}
                </span>
              </div>

              <div className="rm-item-list">
                {activeStage.visibleLabs.map((lab) => (
                  <button
                    key={lab.id}
                    type="button"
                    className="rm-item-row"
                    data-done={lab.solved}
                    onClick={() => onOpenTrackLabs(activeStage.mod.track, lab.id)}
                  >
                    <span className="rm-item-main">
                      {lab.solved ? (
                        <CheckCircle2 size={16} className="rm-status-done" aria-hidden="true" />
                      ) : (
                        <span className="rm-status-ring" aria-hidden="true" />
                      )}
                      <span className="rm-item-title">{isEn ? lab.title_en : lab.title_vi}</span>
                    </span>
                    <span className="rm-item-right">
                      <span className="rm-diff-chip">
                        <span className="rm-diff-dot" data-diff={lab.difficulty} aria-hidden="true" />
                        <span>{formatDifficulty(lab.difficulty, langMode)}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="rm-all-labs-btn"
                onClick={() => onOpenTrackLabs(activeStage.mod.track)}
              >
                <span>
                  {isEn
                    ? `View all ${activeStage.labsTotal} labs in this stage`
                    : `Xem tất cả ${activeStage.labsTotal} bài chặng này`}
                </span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Compact Collapsible CLI & Checklist (No heading inside <summary>) */}
          <details className="rm-details">
            <summary>
              <span className="rm-summary-left">
                <ChevronRight size={15} className="rm-summary-chevron" aria-hidden="true" />
                <Terminal size={14} aria-hidden="true" />
                <span>{isEn ? 'Quick CLI & Checklist' : 'Lệnh CLI nhanh & Checklist'}</span>
              </span>
              <span className="rm-summary-meta tabular">
                {(() => {
                  const checkedCount = activeStage.mod.checklist.filter((c) =>
                    Boolean(checkedIds[c.id]),
                  ).length;
                  return isEn
                    ? `${activeStage.mod.commands.length} cmds · ${checkedCount}/${activeStage.mod.checklist.length}`
                    : `${activeStage.mod.commands.length} lệnh · ${checkedCount}/${activeStage.mod.checklist.length}`;
                })()}
              </span>
            </summary>

            <div className="rm-details-body">
              <div className="rm-details-col">
                <span className="rm-details-label">{isEn ? 'CLI Commands' : 'Lệnh CLI nhanh'}</span>
                {activeStage.mod.commands.map((c) => {
                  const isCopied = copiedCmd === c.cmd;
                  return (
                    <div key={c.cmd} className="rm-cmd-row">
                      <div className="rm-cmd-info">
                        <span className="rm-cmd-label">{c.label}</span>
                        <code className="rm-cmd-code">{c.cmd}</code>
                      </div>
                      <button
                        type="button"
                        className="rm-cmd-copy"
                        onClick={() => copyCmd(c.cmd)}
                      >
                        {isCopied ? <Check size={12} /> : <Copy size={12} />}
                        <span>
                          {isCopied
                            ? isEn
                              ? 'Copied'
                              : 'Đã chép'
                            : isEn
                              ? 'Copy'
                              : 'Chép'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="rm-details-col">
                <span className="rm-details-label">
                  {isEn ? 'Skill Checklist' : 'Checklist kỹ năng'}
                </span>
                <div className="rm-check-list">
                  {activeStage.mod.checklist.map((chk) => {
                    const isChecked = Boolean(checkedIds[chk.id]);
                    return (
                      <button
                        key={chk.id}
                        type="button"
                        className="rm-check-item"
                        data-checked={isChecked}
                        aria-pressed={isChecked}
                        onClick={() => toggleCheck(chk.id)}
                      >
                        {isChecked ? (
                          <CheckSquare size={15} className="rm-check-icon" aria-hidden="true" />
                        ) : (
                          <Square size={15} className="rm-check-icon" aria-hidden="true" />
                        )}
                        <span>{isEn ? chk.en : chk.vi}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </details>
        </article>
      ) : viewMode === 'all' && stageEntries.length > 0 ? (
        /* Compact 5-Row Overview Table/Timeline (Zero Paragraphs) */
        <div className="rm-overview-card" role="region" aria-label={isEn ? 'All 5 stages overview' : 'Tổng quan 5 chặng'}>
          <div className="rm-ov-head" aria-hidden="true">
            <span>{isEn ? 'Stage' : 'Chặng'}</span>
            <span>{isEn ? 'Lessons (Theory)' : 'Bài học lý thuyết'}</span>
            <span className="rm-ov-head-right">{isEn ? 'Labs' : 'Phòng Lab'}</span>
          </div>

          <ol className="rm-ov-list">
            {stageEntries.map((entry) => {
              const num = String(entry.mod.order_index).padStart(2, '0');
              const shortName = isEn
                ? STAGE_SHORT_NAME[entry.mod.track].en
                : STAGE_SHORT_NAME[entry.mod.track].vi;

              return (
                <li
                  key={entry.mod.id}
                  className="rm-ov-row"
                  data-track={entry.mod.track}
                  data-state={entry.state}
                >
                  <button
                    type="button"
                    className="rm-ov-stage-btn"
                    onClick={() => handleSelectStage(entry.mod.track)}
                    title={stripStagePrefix(isEn ? entry.mod.title_en : entry.mod.title_vi)}
                  >
                    <span className="rm-ov-num tabular">{num}</span>
                    <span className="rm-tile-icon" data-track={entry.mod.track}>
                      <TrackIcon track={entry.mod.track} size={14} />
                    </span>
                    <span className="rm-ov-name">{shortName}</span>
                    <span className="rm-ov-pct tabular">{entry.pct}%</span>
                  </button>

                  <div className="rm-ov-lessons">
                    {entry.stageLessons.map((lesson) => {
                      const isDone = completedSet.has(lesson.id);
                      const stepCode = `${lesson.stageNumber}.${lesson.orderInStage}`;
                      const title = getLessonTitle(lesson, langMode);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          className="rm-ov-lesson-chip"
                          data-done={isDone}
                          title={`${stepCode} ${title}`}
                          onClick={() => onOpenLesson(lesson.id)}
                        >
                          {isDone ? (
                            <Check size={12} className="rm-status-done" aria-hidden="true" />
                          ) : (
                            <span className="rm-ov-code tabular">{stepCode}</span>
                          )}
                          <span className="rm-ov-lesson-text">{title}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rm-ov-labs">
                    <button
                      type="button"
                      className="rm-ov-labs-chip tabular"
                      data-done={entry.labsTotal > 0 && entry.labsSolved === entry.labsTotal}
                      onClick={() => onOpenTrackLabs(entry.mod.track)}
                    >
                      <FlaskConical size={13} aria-hidden="true" />
                      <span>
                        {entry.labsSolved}/{entry.labsTotal} Lab
                      </span>
                      <ArrowRight size={12} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
