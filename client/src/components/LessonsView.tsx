import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Circle,
  Clock,
  Copy,
  FlaskConical,
  HelpCircle,
  RotateCcw,
  Target,
  Terminal,
  XCircle,
} from 'lucide-react';
import { LESSONS, type Lesson } from '../data/lessons';
import type { Challenge, Difficulty, LangMode, TrackId } from '../types';
import { SafeMarkdown } from './SafeMarkdown';
import '../styles/lessons.css';

export interface LessonsViewProps {
  lessons?: Lesson[];
  challenges: Challenge[];
  langMode: LangMode;
  selectedLessonId: string;
  completedLessonIds: string[];
  onSelectLesson: (lessonId: string) => void;
  onToggleComplete: (lessonId: string) => void;
  onMarkComplete?: (lessonId: string) => void;
  onOpenTrackLabs: (track: 'all' | TrackId, challengeId?: string) => void;
}

type LessonTab = 'lecture' | 'commands' | 'practice';

const STAGE_SHORT_LABELS: Record<TrackId, string> = {
  triage: 'Triage',
  'file-stego': 'Stego',
  network: 'Network',
  disk: 'Disk',
  'memory-logs': 'Memory',
};

const TRACK_LABELS: Record<TrackId, string> = {
  triage: 'Triage & Magic',
  'file-stego': 'File & Stego',
  network: 'Network PCAP',
  disk: 'Disk & Git',
  'memory-logs': 'Memory & Logs',
};

const LEVEL_LABELS: Record<Lesson['level'], { vi: string; en: string }> = {
  beginner: { vi: 'Cơ bản', en: 'Beginner' },
  intermediate: { vi: 'Trung cấp', en: 'Intermediate' },
  advanced: { vi: 'Nâng cao', en: 'Advanced' },
};

const DIFFICULTY_LABELS: Record<Difficulty, { vi: string; en: string }> = {
  easy: { vi: 'Dễ', en: 'Easy' },
  medium: { vi: 'Trung bình', en: 'Medium' },
  hard: { vi: 'Khó', en: 'Hard' },
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function padStage(stageNumber: number): string {
  return String(stageNumber).padStart(2, '0');
}

function renderInlineCode(text: string): ReactNode {
  if (!text.includes('`')) return text;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code key={idx} className="md-inline-code">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export function LessonsView({
  lessons = LESSONS,
  challenges,
  langMode,
  selectedLessonId,
  completedLessonIds,
  onSelectLesson,
  onToggleComplete,
  onMarkComplete,
  onOpenTrackLabs,
}: LessonsViewProps) {
  const [mobileOutlineOpen, setMobileOutlineOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<LessonTab>('lecture');
  const [copiedCmdKey, setCopiedCmdKey] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, Record<string, number>>>({});

  const isEn = langMode === 'en';
  const isBilingual = langMode === 'bilingual';

  const completedSet = useMemo(() => new Set(completedLessonIds), [completedLessonIds]);

  const sortedLessons = useMemo(() => {
    return [...lessons].sort((a, b) => {
      if (a.stageNumber !== b.stageNumber) return a.stageNumber - b.stageNumber;
      return a.orderInStage - b.orderInStage;
    });
  }, [lessons]);

  const stageGroups = useMemo(() => {
    const map = new Map<number, { stageNumber: number; track: TrackId; items: Lesson[] }>();
    for (const lesson of sortedLessons) {
      const existing = map.get(lesson.stageNumber);
      if (existing) {
        existing.items.push(lesson);
      } else {
        map.set(lesson.stageNumber, {
          stageNumber: lesson.stageNumber,
          track: lesson.track,
          items: [lesson],
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.stageNumber - b.stageNumber);
  }, [sortedLessons]);

  const activeIndex = useMemo(() => {
    const idx = sortedLessons.findIndex((l) => l.id === selectedLessonId);
    return idx >= 0 ? idx : 0;
  }, [sortedLessons, selectedLessonId]);

  const activeLesson = sortedLessons[activeIndex] || null;
  const prevLesson = activeIndex > 0 ? sortedLessons[activeIndex - 1] : null;
  const nextLesson = activeIndex < sortedLessons.length - 1 ? sortedLessons[activeIndex + 1] : null;
  const activeStageNumber = activeLesson?.stageNumber ?? 1;

  const [expandedStages, setExpandedStages] = useState<Record<number, boolean>>(() => ({
    [activeStageNumber]: true,
  }));

  useEffect(() => {
    setExpandedStages({ [activeStageNumber]: true });
  }, [activeStageNumber]);

  useEffect(() => {
    setActiveTab('lecture');
  }, [selectedLessonId]);

  const completedCount = useMemo(() => {
    return sortedLessons.filter((l) => completedSet.has(l.id)).length;
  }, [sortedLessons, completedSet]);

  const progressPct = sortedLessons.length > 0 ? Math.round((completedCount / sortedLessons.length) * 100) : 0;

  const challengeById = useMemo(() => {
    return new Map(challenges.map((c) => [c.id, c]));
  }, [challenges]);

  const relatedLabs = useMemo(() => {
    if (!activeLesson) return [];
    const seen = new Set<string>();
    const list: Challenge[] = [];
    for (const labId of activeLesson.relatedLabIds) {
      if (seen.has(labId)) continue;
      const found = challengeById.get(labId);
      if (found) {
        seen.add(labId);
        list.push(found);
      }
    }
    return list;
  }, [activeLesson, challengeById]);

  if (!activeLesson) {
    return (
      <section className="panel" aria-label={isEn ? 'Lessons' : 'Bài học'}>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          {isEn ? 'No lessons available yet.' : 'Chưa có bài học nào trong giáo trình.'}
        </p>
      </section>
    );
  }

  const isCompleted = completedSet.has(activeLesson.id);
  const currentLessonAnswers = quizAnswers[activeLesson.id] || {};
  const answeredQuizCount = activeLesson.quiz.filter((q) => currentLessonAnswers[q.id] !== undefined).length;
  const correctQuizCount = activeLesson.quiz.filter(
    (q) => currentLessonAnswers[q.id] === q.correctIndex
  ).length;
  const isQuizPerfect =
    activeLesson.quiz.length > 0 &&
    answeredQuizCount === activeLesson.quiz.length &&
    correctQuizCount === activeLesson.quiz.length;

  const handleToggleStage = (stageNumber: number) => {
    setExpandedStages((prev) => ({
      ...prev,
      [stageNumber]: !prev[stageNumber],
    }));
  };

  const handleSelectLesson = (lessonId: string) => {
    setMobileOutlineOpen(false);
    onSelectLesson(lessonId);
  };

  const handleToggleLessonComplete = () => {
    if (!isCompleted && onMarkComplete) {
      onMarkComplete(activeLesson.id);
    } else {
      onToggleComplete(activeLesson.id);
    }
  };

  const handleCopyCommand = async (key: string, cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmdKey(key);
      window.setTimeout(() => {
        setCopiedCmdKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {}
  };

  const handleSelectQuizOption = (questionId: string, optionIdx: number) => {
    setQuizAnswers((prev) => {
      const lessonMap = prev[activeLesson.id] || {};
      if (lessonMap[questionId] !== undefined) return prev;
      return {
        ...prev,
        [activeLesson.id]: {
          ...lessonMap,
          [questionId]: optionIdx,
        },
      };
    });
  };

  const handleResetQuiz = () => {
    setQuizAnswers((prev) => {
      const next = { ...prev };
      delete next[activeLesson.id];
      return next;
    });
  };

  const objectivesPrimary = isEn ? activeLesson.objectives_en : activeLesson.objectives_vi;
  const objectivesSecondary = isBilingual ? activeLesson.objectives_en : null;

  return (
    <div className="lessons-shell">
      {/* Left Sticky Collapsible Outline */}
      <aside className="lessons-outline-col" aria-label={isEn ? 'Course outline' : 'Mục lục giáo trình'}>
        <button
          type="button"
          className="lessons-outline-mobile-toggle"
          aria-expanded={mobileOutlineOpen}
          onClick={() => setMobileOutlineOpen((prev) => !prev)}
        >
          <span className="lessons-outline-mobile-left">
            <BookOpen size={15} style={{ color: 'var(--accent)', flexShrink: 0 }} />
            <span>{isEn ? 'Curriculum' : 'Mục lục'}</span>
          </span>
          <span className="lessons-outline-mobile-right">
            <span className="tabular mono">
              {completedCount}/{sortedLessons.length}
            </span>
            {mobileOutlineOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </span>
        </button>

        <div className="lessons-outline-body" data-mobile-open={mobileOutlineOpen ? 'true' : 'false'}>
          <div className="lessons-outline-head">
            <div className="lessons-outline-title-row">
              <span className="lessons-outline-progress-label">
                {isEn
                  ? `Learned ${completedCount}/${sortedLessons.length}`
                  : `Đã học ${completedCount}/${sortedLessons.length}`}
              </span>
              <span className="lessons-outline-pct tabular">{progressPct}%</span>
            </div>
            <div className="lessons-progress-track" aria-hidden="true">
              <div className="lessons-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
          </div>

          <nav className="lessons-outline-scroll">
            {stageGroups.map((stage) => {
              const stageDone = stage.items.filter((item) => completedSet.has(item.id)).length;
              const isExpanded = Boolean(expandedStages[stage.stageNumber]);
              const containsActive = stage.stageNumber === activeStageNumber;

              return (
                <div
                  key={stage.stageNumber}
                  className="lessons-stage-group"
                  data-expanded={isExpanded ? 'true' : 'false'}
                  data-active-stage={containsActive ? 'true' : undefined}
                >
                  <button
                    type="button"
                    className="lessons-stage-toggle"
                    aria-expanded={isExpanded}
                    onClick={() => handleToggleStage(stage.stageNumber)}
                  >
                    <span className="lessons-stage-heading-left">
                      <span className="track-dot" data-track={stage.track} />
                      <span className="lessons-stage-code tabular">{padStage(stage.stageNumber)}</span>
                      <span className="lessons-stage-name">{STAGE_SHORT_LABELS[stage.track]}</span>
                    </span>
                    <span className="lessons-stage-right">
                      <span className="lessons-stage-count tabular">
                        {stageDone}/{stage.items.length}
                      </span>
                      {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="lessons-stage-items">
                      {stage.items.map((lesson) => {
                        const done = completedSet.has(lesson.id);
                        const isCurrent = lesson.id === activeLesson.id;
                        const shortTitle = isEn ? lesson.title_en : lesson.title_vi;
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            className="lessons-outline-item"
                            aria-current={isCurrent ? 'true' : undefined}
                            data-completed={done ? 'true' : undefined}
                            onClick={() => handleSelectLesson(lesson.id)}
                          >
                            <span className="lessons-outline-icon" aria-hidden="true">
                              {done ? <CheckCircle2 size={14} /> : <Circle size={14} />}
                            </span>
                            <span className="lessons-outline-name">{shortTitle}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Focused 3-Tab Lesson Reader */}
      <div className="lessons-reader-col">
        <article className="lesson-article" aria-labelledby="active-lesson-title">
          {/* Compact Top Metadata Row + Complete Toggle */}
          <div className="lesson-top-bar">
            <div className="lesson-breadcrumb">
              <span className="track-dot" data-track={activeLesson.track} />
              <span className="lesson-crumb-stage">
                {isEn
                  ? `Stage ${padStage(activeLesson.stageNumber)}`
                  : `Chặng ${padStage(activeLesson.stageNumber)}`}
              </span>
              <span className="lesson-crumb-sep" aria-hidden="true">·</span>
              <span>{isEn ? LEVEL_LABELS[activeLesson.level].en : LEVEL_LABELS[activeLesson.level].vi}</span>
              <span className="lesson-crumb-sep" aria-hidden="true">·</span>
              <span className="lesson-crumb-duration tabular">
                <Clock size={13} />
                <span>{isEn ? `~${activeLesson.durationMin} min` : `~${activeLesson.durationMin} phút`}</span>
              </span>
            </div>

            <button
              type="button"
              className={`btn btn-sm lesson-complete-btn ${isCompleted ? 'btn-solved' : ''}`}
              aria-pressed={isCompleted}
              onClick={handleToggleLessonComplete}
            >
              {isCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              <span>
                {isCompleted
                  ? isEn
                    ? 'Completed'
                    : 'Đã hoàn thành'
                  : isEn
                    ? 'Mark learned'
                    : 'Đánh dấu đã học'}
              </span>
            </button>
          </div>

          {/* Crisp Title */}
          <header className="lesson-header">
            <h2 id="active-lesson-title" className="lesson-title">
              {isEn ? activeLesson.title_en : activeLesson.title_vi}
            </h2>
            {isBilingual && <p className="lesson-title-alt">{activeLesson.title_en}</p>}
          </header>

          {/* 3 Clean Internal Sub-Tabs */}
          <div className="lesson-tabs" role="tablist" aria-label={isEn ? 'Lesson sections' : 'Phần bài học'}>
            <button
              id="lesson-tab-lecture"
              type="button"
              role="tab"
              aria-selected={activeTab === 'lecture'}
              aria-controls="lesson-panel-lecture"
              className="lesson-tab-btn"
              onClick={() => setActiveTab('lecture')}
            >
              <BookOpen size={14} />
              <span>{isEn ? 'Lesson' : 'Bài giảng'}</span>
            </button>

            <button
              id="lesson-tab-commands"
              type="button"
              role="tab"
              aria-selected={activeTab === 'commands'}
              aria-controls="lesson-panel-commands"
              className="lesson-tab-btn"
              onClick={() => setActiveTab('commands')}
            >
              <Terminal size={14} />
              <span>{isEn ? 'Commands' : 'Lệnh nhanh'}</span>
              <span className="lesson-tab-pill tabular">{activeLesson.commands.length}</span>
            </button>

            <button
              id="lesson-tab-practice"
              type="button"
              role="tab"
              aria-selected={activeTab === 'practice'}
              aria-controls="lesson-panel-practice"
              className="lesson-tab-btn"
              onClick={() => setActiveTab('practice')}
            >
              <HelpCircle size={14} />
              <span>{isEn ? 'Quiz & Lab' : 'Quiz & Lab'}</span>
              <span className="lesson-tab-pill tabular" data-perfect={isQuizPerfect ? 'true' : undefined}>
                {answeredQuizCount > 0
                  ? `${correctQuizCount}/${activeLesson.quiz.length}`
                  : isEn
                    ? `${activeLesson.quiz.length} Qs`
                    : `${activeLesson.quiz.length} câu`}
              </span>
            </button>
          </div>

          {/* Tab 1: Lecture Prose + Collapsible Objectives */}
          {activeTab === 'lecture' && (
            <div
              id="lesson-panel-lecture"
              role="tabpanel"
              aria-labelledby="lesson-tab-lecture"
              className="lesson-tab-panel"
            >
              {objectivesPrimary.length > 0 && (
                <details className="lesson-objectives-details">
                  <summary className="lesson-objectives-summary">
                    <span className="lesson-objectives-summary-left">
                      <Target size={15} className="lesson-objectives-icon" aria-hidden="true" />
                      <span>
                        {isEn
                          ? `Learning objectives (${objectivesPrimary.length})`
                          : `Mục tiêu bài học (${objectivesPrimary.length} ý)`}
                      </span>
                    </span>
                    <ChevronDown size={15} className="lesson-objectives-chevron" aria-hidden="true" />
                  </summary>
                  <ul className="lesson-objectives-list">
                    {objectivesPrimary.map((item, idx) => (
                      <li key={idx} className="lesson-objectives-item">
                        <Check size={14} className="lesson-objectives-check" aria-hidden="true" />
                        <span>
                          {renderInlineCode(item)}
                          {objectivesSecondary && objectivesSecondary[idx] && (
                            <span className="lesson-objectives-alt">
                              {renderInlineCode(objectivesSecondary[idx])}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <section className="lesson-prose-wrap" aria-label={isEn ? 'Lesson content' : 'Nội dung bài giảng'}>
                {langMode === 'vi' && (
                  <div className="lesson-prose">
                    <SafeMarkdown content={activeLesson.content_vi} />
                  </div>
                )}

                {langMode === 'en' && (
                  <div className="lesson-prose">
                    <SafeMarkdown content={activeLesson.content_en} />
                  </div>
                )}

                {isBilingual && (
                  <>
                    <div className="lesson-lang-section">
                      <span className="lesson-lang-pill">Tiếng Việt</span>
                      <div className="lesson-prose">
                        <SafeMarkdown content={activeLesson.content_vi} />
                      </div>
                    </div>
                    <div className="lesson-lang-section">
                      <span className="lesson-lang-pill">English</span>
                      <div className="lesson-prose">
                        <SafeMarkdown content={activeLesson.content_en} />
                      </div>
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {/* Tab 2: Single Unified Terminal Command Sheet */}
          {activeTab === 'commands' && (
            <div
              id="lesson-panel-commands"
              role="tabpanel"
              aria-labelledby="lesson-tab-commands"
              className="lesson-tab-panel"
            >
              {activeLesson.commands.length > 0 ? (
                <div className="lesson-cmd-sheet">
                  <div className="lesson-cmd-sheet-head">
                    <span className="chrome-dots" aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <span className="lesson-cmd-sheet-title mono">
                      {isEn
                        ? `cheatsheet — ${activeLesson.commands.length} commands`
                        : `lệnh nhanh — ${activeLesson.commands.length} lệnh`}
                    </span>
                  </div>

                  <div className="lesson-cmd-rows">
                    {activeLesson.commands.map((cmdItem, idx) => {
                      const copyKey = `${activeLesson.id}-${idx}`;
                      const isCopied = copiedCmdKey === copyKey;
                      return (
                        <div key={copyKey} className="lesson-cmd-row">
                          <div className="lesson-cmd-row-top">
                            <span className="lesson-cmd-label">{cmdItem.label}</span>
                            <button
                              type="button"
                              className="lesson-cmd-copy-btn"
                              data-copied={isCopied ? 'true' : undefined}
                              onClick={() => handleCopyCommand(copyKey, cmdItem.cmd)}
                              aria-label={
                                isEn ? `Copy command ${cmdItem.label}` : `Sao chép lệnh ${cmdItem.label}`
                              }
                            >
                              {isCopied ? <Check size={12} /> : <Copy size={12} />}
                              <span>
                                {isCopied ? (isEn ? 'Copied' : 'Đã chép') : isEn ? 'Copy' : 'Chép'}
                              </span>
                            </button>
                          </div>

                          <div className="lesson-cmd-line">
                            <span className="lesson-cmd-prompt" aria-hidden="true">$</span>
                            <code>{cmdItem.cmd}</code>
                          </div>

                          <div className="lesson-cmd-note">
                            <span>{renderInlineCode(isEn ? cmdItem.note_en : cmdItem.note_vi)}</span>
                            {isBilingual && (
                              <span className="lesson-cmd-note-alt">{renderInlineCode(cmdItem.note_en)}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
                  {isEn ? 'No commands for this lesson.' : 'Bài này chưa có danh sách lệnh.'}
                </p>
              )}
            </div>
          )}

          {/* Tab 3: Interactive Quiz & Matching Labs */}
          {activeTab === 'practice' && (
            <div
              id="lesson-panel-practice"
              role="tabpanel"
              aria-labelledby="lesson-tab-practice"
              className="lesson-tab-panel lesson-practice-stack"
            >
              {activeLesson.quiz.length > 0 && (
                <section className="lesson-practice-block" aria-labelledby="lesson-quiz-heading">
                  <div className="lesson-section-head">
                    <h3 id="lesson-quiz-heading" className="lesson-section-title">
                      <HelpCircle size={16} />
                      <span>{isEn ? 'Quick Check' : 'Kiểm tra nhanh'}</span>
                    </h3>

                    <div className="lesson-quiz-meta">
                      {answeredQuizCount > 0 && (
                        <span
                          className="lesson-quiz-score tabular"
                          data-perfect={isQuizPerfect ? 'true' : undefined}
                        >
                          {correctQuizCount}/{activeLesson.quiz.length} {isEn ? 'correct' : 'đúng'}
                        </span>
                      )}
                      {answeredQuizCount > 0 && (
                        <button type="button" className="btn btn-sm" onClick={handleResetQuiz}>
                          <RotateCcw size={13} />
                          <span>{isEn ? 'Retry' : 'Làm lại'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="lesson-quiz-list">
                    {activeLesson.quiz.map((q, qIdx) => {
                      const chosen = currentLessonAnswers[q.id];
                      const answered = chosen !== undefined;
                      const isCorrect = answered && chosen === q.correctIndex;
                      const optionsPrimary = isEn ? q.options_en : q.options_vi;
                      const optionsSecondary = isBilingual ? q.options_en : null;

                      return (
                        <div key={q.id} className="lesson-quiz-card">
                          <div>
                            <p className="lesson-quiz-question">
                              <span className="lesson-quiz-qnum">Q{qIdx + 1}.</span>
                              {renderInlineCode(isEn ? q.question_en : q.question_vi)}
                            </p>
                            {isBilingual && (
                              <p className="lesson-quiz-question-alt">{renderInlineCode(q.question_en)}</p>
                            )}
                          </div>

                          <div className="lesson-quiz-options" role="group" aria-label={`Question ${qIdx + 1}`}>
                            {optionsPrimary.map((optText, optIdx) => {
                              let state: 'correct' | 'wrong' | 'reveal-correct' | undefined;
                              if (answered) {
                                if (optIdx === chosen && optIdx === q.correctIndex) {
                                  state = 'correct';
                                } else if (optIdx === chosen && optIdx !== q.correctIndex) {
                                  state = 'wrong';
                                } else if (optIdx === q.correctIndex) {
                                  state = 'reveal-correct';
                                }
                              }

                              return (
                                <button
                                  key={optIdx}
                                  type="button"
                                  className="lesson-quiz-opt"
                                  data-state={state}
                                  data-locked={answered ? 'true' : undefined}
                                  aria-pressed={chosen === optIdx}
                                  onClick={() => handleSelectQuizOption(q.id, optIdx)}
                                >
                                  <span className="lesson-quiz-opt-main">
                                    <span className="lesson-quiz-letter">
                                      {OPTION_LETTERS[optIdx] || String(optIdx + 1)}
                                    </span>
                                    <span>
                                      {renderInlineCode(optText)}
                                      {optionsSecondary && optionsSecondary[optIdx] && (
                                        <span className="lesson-quiz-opt-alt">
                                          {renderInlineCode(optionsSecondary[optIdx])}
                                        </span>
                                      )}
                                    </span>
                                  </span>

                                  {state === 'correct' && (
                                    <CheckCircle2 size={15} className="lesson-quiz-opt-icon lesson-quiz-opt-icon-ok" />
                                  )}
                                  {state === 'wrong' && (
                                    <XCircle size={15} className="lesson-quiz-opt-icon lesson-quiz-opt-icon-err" />
                                  )}
                                  {state === 'reveal-correct' && (
                                    <CheckCircle2 size={15} className="lesson-quiz-opt-icon lesson-quiz-opt-icon-ok" />
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          {answered && (
                            <div className="lesson-quiz-feedback" data-correct={isCorrect ? 'true' : 'false'}>
                              <span className="lesson-quiz-feedback-label">
                                {isCorrect
                                  ? isEn
                                    ? 'Correct!'
                                    : 'Chính xác!'
                                  : isEn
                                    ? 'Not quite:'
                                    : 'Chưa đúng:'}
                              </span>
                              <span>{renderInlineCode(isEn ? q.explanation_en : q.explanation_vi)}</span>
                              {isBilingual && (
                                <span className="lesson-quiz-feedback-alt">
                                  {renderInlineCode(q.explanation_en)}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section className="lesson-practice-block lesson-labs-block" aria-labelledby="lesson-labs-heading">
                <div className="lesson-section-head">
                  <h3 id="lesson-labs-heading" className="lesson-section-title">
                    <FlaskConical size={16} />
                    <span>{isEn ? 'Hands-on Labs' : 'Lab thực hành'}</span>
                  </h3>
                </div>

                {relatedLabs.length > 0 ? (
                  <div className="lesson-labs-grid">
                    {relatedLabs.map((lab) => {
                      const diffLabel = isEn
                        ? DIFFICULTY_LABELS[lab.difficulty].en
                        : DIFFICULTY_LABELS[lab.difficulty].vi;
                      return (
                        <div key={lab.id} className="lesson-lab-card">
                          <div className="lesson-lab-top">
                            <div className="lesson-lab-badges">
                              <span className={`badge badge-${lab.difficulty}`}>{diffLabel}</span>
                              {lab.solved && (
                                <span className="lesson-lab-solved">
                                  <CheckCircle2 size={12} />
                                  <span>{isEn ? 'Solved' : 'Đã giải'}</span>
                                </span>
                              )}
                            </div>
                            <h4 className="lesson-lab-title">
                              {isEn ? lab.title_en : lab.title_vi}
                            </h4>
                            <p className="lesson-lab-desc line-clamp-1">
                              {renderInlineCode(isEn ? lab.description_en : lab.description_vi)}
                            </p>
                          </div>

                          <button
                            type="button"
                            className="btn btn-sm"
                            style={{ justifySelf: 'start' }}
                            onClick={() => onOpenTrackLabs(lab.track, lab.id)}
                          >
                            <span>{isEn ? 'Open Lab' : 'Mở Lab'}</span>
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="lesson-lab-empty">
                    <span>
                      {isEn
                        ? `${TRACK_LABELS[activeLesson.track]} labs ready.`
                        : `Lab chặng ${TRACK_LABELS[activeLesson.track]} sẵn sàng.`}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => onOpenTrackLabs(activeLesson.track)}
                    >
                      <span>{isEn ? 'Open Track Labs' : 'Mở phòng Lab'}</span>
                      <ArrowRight size={13} />
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Single Clean 3-Part Footer Bar */}
          <footer className="lesson-footer-bar" aria-label={isEn ? 'Lesson navigation' : 'Điều hướng bài học'}>
            <button
              type="button"
              className="btn btn-sm lesson-footer-nav"
              disabled={!prevLesson}
              title={prevLesson ? (isEn ? prevLesson.title_en : prevLesson.title_vi) : undefined}
              onClick={() => prevLesson && handleSelectLesson(prevLesson.id)}
            >
              <ArrowLeft size={14} />
              <span>{isEn ? 'Previous' : 'Bài trước'}</span>
            </button>

            <button
              type="button"
              className={`btn btn-sm lesson-footer-complete ${isCompleted ? 'btn-solved' : 'btn-primary'}`}
              aria-pressed={isCompleted}
              onClick={handleToggleLessonComplete}
            >
              <Check size={14} />
              <span>
                {isCompleted
                  ? isEn
                    ? 'Completed'
                    : 'Đã hoàn thành'
                  : isEn
                    ? 'Complete'
                    : 'Hoàn thành'}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-sm lesson-footer-nav"
              disabled={!nextLesson}
              title={nextLesson ? (isEn ? nextLesson.title_en : nextLesson.title_vi) : undefined}
              onClick={() => nextLesson && handleSelectLesson(nextLesson.id)}
            >
              <span>{isEn ? 'Next lesson' : 'Bài tiếp theo'}</span>
              <ArrowRight size={14} />
            </button>
          </footer>
        </article>
      </div>
    </div>
  );
}
