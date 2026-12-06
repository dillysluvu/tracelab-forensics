import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Copy,
  Cpu,
  FileSearch,
  FlaskConical,
  HardDrive,
  Image as ImageIcon,
  Network,
  Play,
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

type StageFilter = 'all' | 'incomplete';
type StageState = 'upcoming' | 'in-progress' | 'complete';

const CHECKLIST_STORAGE_KEY = 'tracelab-roadmap-checks';
const MAX_VISIBLE_LABS = 4;

const MINIMAP_LABEL: Record<TrackId, { vi: string; en: string }> = {
  triage: { vi: 'Triage', en: 'Triage' },
  'file-stego': { vi: 'Stego', en: 'Stego' },
  network: { vi: 'Network', en: 'Network' },
  disk: { vi: 'Disk', en: 'Disk' },
  'memory-logs': { vi: 'Memory & Logs', en: 'Memory & Logs' },
};

const DIFF_ORDER: Record<Difficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
};

function TrackIcon({ track }: { track: TrackId }) {
  if (track === 'triage') return <FileSearch size={17} />;
  if (track === 'file-stego') return <ImageIcon size={17} />;
  if (track === 'network') return <Network size={17} />;
  if (track === 'disk') return <HardDrive size={17} />;
  return <Cpu size={17} />;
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
  const [stageFilter, setStageFilter] = useState<StageFilter>('all');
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
    const lessonsPct = totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0;

    const totalChallenges = challenges.length;
    const solvedChallenges = challenges.filter((c) => c.solved).length;
    const labsPct = totalChallenges > 0 ? Math.round((solvedChallenges / totalChallenges) * 100) : 0;
    const handsOnLabsCount = challenges.filter((c) => c.source_type === 'lab').length;
    const iconicCount = challenges.filter((c) => c.is_iconic).length;

    const nextLesson =
      orderedLessons.find((l) => !completedSet.has(l.id)) || orderedLessons[0] || null;
    const allLessonsCompleted = totalLessons > 0 && completedLessons === totalLessons;

    const nextLab =
      challenges.find((c) => !c.solved && c.source_type === 'lab' && c.difficulty === 'easy') ||
      challenges.find((c) => !c.solved && c.source_type === 'lab') ||
      challenges.find((c) => !c.solved) ||
      challenges[0] ||
      null;

    return {
      totalLessons,
      completedLessons,
      lessonsPct,
      totalChallenges,
      solvedChallenges,
      labsPct,
      handsOnLabsCount,
      iconicCount,
      nextLesson,
      allLessonsCompleted,
      nextLab,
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
      const handsOnOnly = trackChallenges.filter((c) => c.source_type === 'lab');
      const visibleCount = Math.min(
        Math.max(handsOnOnly.length, MAX_VISIBLE_LABS),
        5,
        trackChallenges.length,
      );
      const visibleLabs = trackChallenges.slice(0, visibleCount);
      const remainingCount = Math.max(0, trackChallenges.length - visibleLabs.length);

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
        remainingCount,
        labsSolved,
        labsTotal,
        state,
      };
    });
  }, [modules, challenges, completedSet]);

  const visibleStages = useMemo(() => {
    if (stageFilter === 'incomplete') {
      return stageEntries.filter((entry) => entry.state !== 'complete');
    }
    return stageEntries;
  }, [stageEntries, stageFilter]);

  const scrollToStage = (track: TrackId) => {
    const scrollNow = () => {
      const el = document.getElementById(`stage-${track}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const isHiddenByFilter =
      stageFilter === 'incomplete' &&
      !visibleStages.some((entry) => entry.mod.track === track);

    if (isHiddenByFilter) {
      setStageFilter('all');
      requestAnimationFrame(() => requestAnimationFrame(scrollNow));
    } else {
      scrollNow();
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

  return (
    <section className="rm-page" aria-labelledby="roadmap-heading">
      {/* 1. Compact Overview Hero Header */}
      <header className="rm-hero">
        <ForensicRadarDecor />
        <div className="rm-hero-copy">
          <span className="rm-hero-eyebrow">
            {isEn
              ? `5 STAGES · ${summary.totalLessons} LESSONS · ${summary.handsOnLabsCount} HANDS-ON LABS`
              : `5 CHẶNG · ${summary.totalLessons} BÀI HỌC · ${summary.handsOnLabsCount} LAB FILE THẬT`}
          </span>
          <h2 id="roadmap-heading" className="rm-hero-title">
            {isEn
              ? 'CTF Forensics Learning & Practice Roadmap'
              : 'Lộ trình Học & Thực hành CTF Forensics'}
          </h2>
          <p className="rm-hero-desc">
            {isEn ? (
              <>
                Follow a clear 2-step flow:{' '}
                <span className="rm-hero-flow-strong">
                  Learn Theory → Practice Real Evidence Labs → Solve Iconic Cases
                </span>{' '}
                across all 5 stages at a glance.
              </>
            ) : (
              <>
                Đi theo mạch 2 bước rõ ràng:{' '}
                <span className="rm-hero-flow-strong">
                  Học lý thuyết → Thực hành Lab file thật → Giải bài kinh điển
                </span>{' '}
                — quan sát trọn vẹn 5 chặng ngay trên một màn hình.
              </>
            )}
          </p>

          <div className="rm-hero-actions">
            {summary.nextLesson && (
              <button
                type="button"
                className="btn btn-primary rm-cta-primary"
                onClick={() => onOpenLesson(summary.nextLesson!.id)}
              >
                <BookOpen size={15} />
                <span className="rm-cta-text">
                  {isEn
                    ? `${summary.allLessonsCompleted ? 'Review' : 'Continue'}: ${getLessonTitle(summary.nextLesson, langMode)}`
                    : `${summary.allLessonsCompleted ? 'Ôn lại' : 'Tiếp tục học'}: ${getLessonTitle(summary.nextLesson, langMode)}`}
                </span>
              </button>
            )}
            <button
              type="button"
              className="btn"
              onClick={() =>
                summary.nextLab
                  ? onOpenTrackLabs(summary.nextLab.track, summary.nextLab.id)
                  : onOpenTrackLabs('all')
              }
            >
              <Play size={14} />
              <span>{isEn ? 'Next Practice Lab' : 'Thực hành Lab tiếp theo'}</span>
            </button>
          </div>
        </div>

        {/* Dual Progress Metrics Side-by-Side */}
        <div className="rm-metrics-pair" aria-label={isEn ? 'Overall progress' : 'Tiến độ tổng quan'}>
          <div className="rm-metric-card">
            <div className="rm-metric-head">
              <span className="rm-metric-label rm-metric-label-lessons">
                <BookOpen size={14} />
                <span>{isEn ? 'Lessons (Theory)' : 'Bài học (Lý thuyết)'}</span>
              </span>
              <span className="rm-metric-pct tabular">{summary.lessonsPct}%</span>
            </div>
            <div className="rm-metric-value tabular">
              {summary.completedLessons} / {summary.totalLessons}{' '}
              <small>{isEn ? 'lessons' : 'bài'}</small>
            </div>
            <div
              className="rm-progress-track"
              role="progressbar"
              aria-label={isEn ? 'Lesson completion' : 'Tiến độ bài học'}
              aria-valuenow={summary.lessonsPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="rm-progress-fill rm-progress-fill-lessons"
                style={{ width: `${summary.lessonsPct}%` }}
              />
            </div>
            <div className="rm-metric-sub">
              {isEn ? '3 structured lessons per stage' : '3 bài dạy cô đọng mỗi chặng'}
            </div>
          </div>

          <div className="rm-metric-card">
            <div className="rm-metric-head">
              <span className="rm-metric-label rm-metric-label-labs">
                <FlaskConical size={14} />
                <span>{isEn ? 'Practice Labs' : 'Phòng Lab (Thực hành)'}</span>
              </span>
              <span className="rm-metric-pct tabular">{summary.labsPct}%</span>
            </div>
            <div className="rm-metric-value tabular">
              {summary.solvedChallenges} / {summary.totalChallenges}{' '}
              <small>{isEn ? 'cases' : 'bài'}</small>
            </div>
            <div
              className="rm-progress-track"
              role="progressbar"
              aria-label={isEn ? 'Lab completion' : 'Tiến độ phòng Lab'}
              aria-valuenow={summary.labsPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="rm-progress-fill rm-progress-fill-labs"
                style={{ width: `${summary.labsPct}%` }}
              />
            </div>
            <div className="rm-metric-sub">
              {autoFeedCount > 0
                ? isEn
                  ? `${summary.handsOnLabsCount} real files · +${autoFeedCount} crawled`
                  : `${summary.handsOnLabsCount} file thật · +${autoFeedCount} crawl`
                : isEn
                  ? `${summary.handsOnLabsCount} real files · ${summary.iconicCount} iconic`
                  : `${summary.handsOnLabsCount} file thật · ${summary.iconicCount} kinh điển`}
            </div>
          </div>
        </div>
      </header>

      {/* 2. Compact Visual Mini-Map Strip (Quick Jump + Filter Toggle) */}
      <div className="rm-minimap-bar">
        <nav
          className="rm-minimap-nav"
          aria-label={isEn ? 'Quick jump across 5 stages' : 'Chuyển nhanh tới 5 chặng'}
        >
          {stageEntries.map((entry, idx) => {
            const num = String(entry.mod.order_index).padStart(2, '0');
            const label = isEn
              ? MINIMAP_LABEL[entry.mod.track].en
              : MINIMAP_LABEL[entry.mod.track].vi;
            const isLast = idx === stageEntries.length - 1;

            return (
              <div key={entry.mod.id} className="rm-minimap-step">
                <button
                  type="button"
                  className="rm-minimap-pill"
                  data-state={entry.state}
                  onClick={() => scrollToStage(entry.mod.track)}
                  title={`${num} ${label} — ${entry.lessonsDone}/${entry.stageLessons.length} · ${entry.labsSolved}/${entry.labsTotal}`}
                >
                  {entry.state === 'complete' ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <span
                      className="rm-minimap-dot"
                      data-track={entry.mod.track}
                      aria-hidden="true"
                    />
                  )}
                  <span className="rm-minimap-num">{num}</span>
                  <span>{label}</span>
                </button>
                {!isLast && (
                  <span
                    className="rm-minimap-connector"
                    data-done={entry.state === 'complete'}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </nav>

        <div className="rm-filter-wrap">
          <div className="seg-group" role="group" aria-label={isEn ? 'Filter stages' : 'Lọc chặng'}>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={stageFilter === 'all'}
              onClick={() => setStageFilter('all')}
            >
              {isEn ? `All ${stageEntries.length} stages` : `Tất cả ${stageEntries.length} chặng`}
            </button>
            <button
              type="button"
              className="seg-btn"
              aria-pressed={stageFilter === 'incomplete'}
              onClick={() => setStageFilter('incomplete')}
            >
              {isEn ? 'Incomplete' : 'Chưa hoàn thành'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. Full Visual Connected Roadmap Tree (All 5 Stages Visible at Once) */}
      {visibleStages.length === 0 ? (
        <div className="rm-empty-card">
          <CheckCircle2 size={28} style={{ color: 'var(--solved)' }} />
          <h3>
            {isEn ? 'All 5 stages completed!' : 'Bạn đã hoàn thành toàn bộ 5 chặng!'}
          </h3>
          <p>
            {isEn
              ? 'Every lesson and lab across the TraceLab roadmap is done. Switch back to view all stages for review.'
              : 'Tất cả bài học lý thuyết và phòng Lab trên lộ trình TraceLab đều đã hoàn tất. Bạn có thể mở lại toàn bộ 5 chặng để ôn tập.'}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setStageFilter('all')}
          >
            {isEn ? 'Show all 5 stages' : 'Hiển thị tất cả 5 chặng'}
          </button>
        </div>
      ) : (
        <ol className="rm-timeline">
          {visibleStages.map((entry, idx) => {
            const {
              mod,
              stageLessons,
              lessonsDone,
              visibleLabs,
              remainingCount,
              labsSolved,
              labsTotal,
              state,
            } = entry;
            const stageNum = String(mod.order_index).padStart(2, '0');
            const isLast = idx === visibleStages.length - 1;
            const checkedInStage = mod.checklist.filter((c) => Boolean(checkedIds[c.id])).length;

            return (
              <li
                key={mod.id}
                id={`stage-${mod.track}`}
                className="rm-stage-row"
                data-track={mod.track}
              >
                {/* Vertical Timeline Spine & Milestone Node */}
                <div className="rm-spine-col" aria-hidden="true">
                  <div className="rm-milestone-node" data-state={state}>
                    {state === 'complete' ? <Check size={17} strokeWidth={2.75} /> : stageNum}
                  </div>
                  {!isLast && <div className="rm-spine-rail" data-state={state} />}
                </div>

                {/* Stage Card */}
                <article className="rm-stage-card" data-state={state}>
                  {/* Stage Header */}
                  <div className="rm-stage-head">
                    <div className="rm-stage-ident">
                      <div className="track-icon-box" data-track={mod.track}>
                        <TrackIcon track={mod.track} />
                      </div>
                      <div className="rm-stage-titles">
                        <span className="rm-stage-kicker">
                          {isEn ? `Stage ${stageNum}` : `Chặng ${stageNum}`}
                        </span>
                        <h3 className="rm-stage-title">
                          {isEn ? mod.title_en : mod.title_vi}
                        </h3>
                        <p className="rm-stage-goal">
                          {isEn ? mod.summary_en : mod.summary_vi}
                        </p>
                      </div>
                    </div>

                    <div
                      className="rm-stage-progress-pill tabular"
                      data-complete={state === 'complete'}
                    >
                      {state === 'complete' && <CheckCircle2 size={14} aria-hidden="true" />}
                      <span>
                        {isEn
                          ? `Lessons ${lessonsDone}/${stageLessons.length} · Labs ${labsSolved}/${labsTotal}`
                          : `Bài học ${lessonsDone}/${stageLessons.length} · Lab ${labsSolved}/${labsTotal}`}
                      </span>
                    </div>
                  </div>

                  {/* Clear 2-Lane Visual Flow: 1. Học lý thuyết -> 2. Thực hành Lab */}
                  <div className="rm-lanes">
                    {/* Left Lane: 1. Học lý thuyết */}
                    <div className="rm-lane rm-lane-lessons">
                      <div className="rm-lane-head">
                        <span className="rm-lane-title">
                          <span className="rm-lane-step-badge">1</span>
                          <span>{isEn ? 'Learn Theory' : 'Học lý thuyết'}</span>
                        </span>
                        <span className="rm-lane-count tabular">
                          {lessonsDone}/{stageLessons.length}
                        </span>
                      </div>

                      <div className="rm-lane-list">
                        {stageLessons.map((lesson) => {
                          const isDone = completedSet.has(lesson.id);
                          const stepCode = `${lesson.stageNumber}.${lesson.orderInStage}`;
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              className="rm-node-btn"
                              data-done={isDone}
                              onClick={() => onOpenLesson(lesson.id)}
                            >
                              <span className="rm-node-main">
                                {isDone ? (
                                  <CheckCircle2
                                    size={16}
                                    className="rm-node-status-done"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <span className="rm-node-status-ring" aria-hidden="true" />
                                )}
                                <span className="rm-lesson-code">{stepCode}</span>
                                <span className="rm-node-title">
                                  {getLessonTitle(lesson, langMode)}
                                </span>
                              </span>
                              <span className="rm-node-right">
                                <span className="rm-duration-pill tabular">
                                  ~{lesson.durationMin}
                                  {isEn ? 'm' : 'p'}
                                </span>
                                <ChevronRight
                                  size={14}
                                  className="rm-node-chevron"
                                  aria-hidden="true"
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Flow Connector Arrow */}
                    <div className="rm-lane-bridge" aria-hidden="true">
                      <span className="rm-bridge-circle">
                        <ArrowRight size={14} />
                      </span>
                    </div>

                    {/* Right Lane: 2. Thực hành Lab */}
                    <div className="rm-lane rm-lane-labs">
                      <div className="rm-lane-head">
                        <span className="rm-lane-title">
                          <span className="rm-lane-step-badge">2</span>
                          <span>{isEn ? 'Practice Labs' : 'Thực hành Lab'}</span>
                        </span>
                        <span className="rm-lane-count tabular">
                          {labsSolved}/{labsTotal}
                        </span>
                      </div>

                      <div className="rm-lane-list">
                        {visibleLabs.map((lab) => (
                          <button
                            key={lab.id}
                            type="button"
                            className="rm-node-btn"
                            data-done={lab.solved}
                            onClick={() => onOpenTrackLabs(mod.track, lab.id)}
                          >
                            <span className="rm-node-main">
                              {lab.solved ? (
                                <CheckCircle2
                                  size={16}
                                  className="rm-node-status-done"
                                  aria-hidden="true"
                                />
                              ) : (
                                <span className="rm-node-status-ring" aria-hidden="true" />
                              )}
                              <span className="rm-node-title">
                                {isEn ? lab.title_en : lab.title_vi}
                              </span>
                            </span>
                            <span className="rm-node-right">
                              <span className="rm-diff-chip">
                                <span
                                  className="rm-diff-dot"
                                  data-diff={lab.difficulty}
                                  aria-hidden="true"
                                />
                                <span>{formatDifficulty(lab.difficulty, langMode)}</span>
                              </span>
                            </span>
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="rm-lane-more-btn"
                        onClick={() => onOpenTrackLabs(mod.track)}
                      >
                        <span>
                          {remainingCount > 0
                            ? isEn
                              ? `+${remainingCount} more iconic cases`
                              : `+${remainingCount} bài kinh điển khác`
                            : isEn
                              ? `Open all ${labsTotal} labs in track`
                              : `Mở toàn bộ ${labsTotal} bài chặng này`}
                        </span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Collapsible Quick Commands & Checklist Footer (<details>, no heading inside <summary>) */}
                  <details className="rm-stage-details">
                    <summary>
                      <span className="rm-summary-left">
                        <ChevronRight size={15} className="rm-summary-chevron" aria-hidden="true" />
                        <Terminal size={14} aria-hidden="true" />
                        <span>
                          {isEn
                            ? 'Quick CLI Commands & Skill Checklist'
                            : 'Lệnh CLI nhanh & Checklist kỹ năng'}
                        </span>
                      </span>
                      <span className="rm-summary-meta tabular">
                        {isEn
                          ? `${mod.commands.length} cmds · ${checkedInStage}/${mod.checklist.length} skills`
                          : `${mod.commands.length} lệnh · ${checkedInStage}/${mod.checklist.length} kỹ năng`}
                      </span>
                    </summary>

                    <div className="rm-details-body">
                      {/* Commands Column */}
                      <div className="rm-details-col">
                        <span className="rm-details-col-label">
                          {isEn ? 'Core CLI Commands' : 'Lệnh CLI cốt lõi'}
                        </span>
                        {mod.commands.map((c) => {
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

                      {/* Checklist Column */}
                      <div className="rm-details-col">
                        <span className="rm-details-col-label">
                          {isEn ? 'Skill Checklist' : 'Checklist kỹ năng cần đạt'}
                        </span>
                        <div>
                          {mod.checklist.map((chk) => {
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
                                  <CheckSquare size={16} className="rm-check-icon" aria-hidden="true" />
                                ) : (
                                  <Square size={16} className="rm-check-icon" aria-hidden="true" />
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
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
