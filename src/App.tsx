import { useEffect, useMemo, useState } from "react";
import weeklyActivityData from "./data/weeklyActivity.json";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type Day = (typeof DAYS)[number];
type ActivityKey = "focus" | "movement" | "reset";

type DayPlan = {
  day: Day;
  focus: string;
  movement: string;
  reset: string;
};

type WeeklyPlan = {
  theme: string;
  generatedAt: string | null;
  activities: DayPlan[];
};

const plan = weeklyActivityData as WeeklyPlan;
const STORAGE_KEY = "daylight-completions-v1";

const activityTypes: {
  key: ActivityKey;
  label: string;
  icon: string;
  helper: string;
  tone: string;
}[] = [
  { key: "focus", label: "Focus", icon: "✦", helper: "Make space for what matters", tone: "sunrise" },
  { key: "movement", label: "Move", icon: "↗", helper: "Find a little energy", tone: "leaf" },
  { key: "reset", label: "Reset", icon: "☼", helper: "Take a softer pause", tone: "sky" },
];

function getToday(date: Date): Day {
  const name = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
  return DAYS.includes(name as Day) ? (name as Day) : "Monday";
}

function readCompletions(): Record<string, boolean> {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "{}");
    if (typeof saved !== "object" || saved === null || Array.isArray(saved)) return {};
    return Object.fromEntries(
      Object.entries(saved).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"),
    );
  } catch {
    return {};
  }
}

function getGreeting(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function App() {
  const [now] = useState(() => new Date());
  const today = getToday(now);
  const [selectedDay, setSelectedDay] = useState<Day>(today);
  const [completions, setCompletions] = useState<Record<string, boolean>>(readCompletions);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completions));
    } catch {
      // The planner remains usable when browser storage is unavailable.
    }
  }, [completions]);

  const dayPlan = plan.activities.find((activity) => activity.day === selectedDay);
  const completedCount = useMemo(
    () => activityTypes.filter((item) => completions[selectedDay + ":" + item.key]).length,
    [completions, selectedDay],
  );
  const nextActivity = useMemo(
    () => activityTypes.find((item) => !completions[selectedDay + ":" + item.key]) ?? null,
    [completions, selectedDay],
  );
  const weekCompletedCount = useMemo(
    () => DAYS.reduce(
      (total, day) => total + activityTypes.filter((item) => completions[day + ":" + item.key]).length,
      0,
    ),
    [completions],
  );
  const categoryCounts = useMemo(
    () => activityTypes.map((item) => {
      const count = DAYS.filter((day) => completions[day + ":" + item.key]).length;
      return {
        ...item,
        count,
        percent: Math.round((count / DAYS.length) * 100),
      };
    }),
    [completions],
  );
  const dailyProgress = Math.round((completedCount / activityTypes.length) * 100);
  const weeklyProgress = Math.round((weekCompletedCount / (DAYS.length * activityTypes.length)) * 100);
  const isViewingToday = selectedDay === today;

  function toggleCompletion(key: ActivityKey) {
    const completionId = selectedDay + ":" + key;
    setCompletions((current) => ({ ...current, [completionId]: !current[completionId] }));
  }

  function resetSelectedDay() {
    setCompletions((current) => {
      const updated = { ...current };
      for (const item of activityTypes) {
        delete updated[selectedDay + ":" + item.key];
      }
      return updated;
    });
  }

  const dateLabel = new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    month: "long",
    day: "numeric",
  }).format(now);
  const updatedLabel = plan.generatedAt
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(plan.generatedAt))
    : "A fresh start";

  return (
    <div className="app-shell" id="top">
      <a className="skip-link" href="#main-content">Skip to content</a>

      <header className="site-header">
        <a className="brand" href="#top" aria-label="Daylight home">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" role="img">
              <circle cx="16" cy="16" r="5.5" />
              <path d="M16 3.5v4M16 24.5v4M3.5 16h4M24.5 16h4M7.2 7.2l2.9 2.9m11.8 11.8 2.9 2.9m0-17.6-2.9 2.9M10.1 21.9l-2.9 2.9" />
            </svg>
          </span>
          <span className="brand-name">daylight</span>
        </a>

        <div className="header-note">
          <span className="status-dot" aria-hidden="true" />
          <span>A little more room in your day</span>
        </div>
      </header>

      <main id="main-content" className="page-content">
        <section className="hero" aria-labelledby="hero-heading">
          <div className="hero-glow" aria-hidden="true" />
          <div className="hero-copy">
            <p className="eyebrow">{getGreeting(now.getHours())} · {dateLabel}</p>
            <h1 id="hero-heading">Make room for<br /><em>what matters today.</em></h1>
            <p className="hero-text">
              A thoughtful mix of focus, movement, and small pauses for the life you already have.
              Start anywhere. Keep it gentle.
            </p>
            <a className="hero-link" href="#today">
              See today’s ideas <span aria-hidden="true">↓</span>
            </a>
          </div>

          <aside className="week-card" aria-label="Your weekly overview">
            <div className="week-card-heading">
              <div>
                <p className="card-kicker">THIS WEEK’S INTENTION</p>
                <h2>{plan.theme}</h2>
              </div>
              <span className="week-spark" aria-hidden="true">✦</span>
            </div>
            <p className="week-card-copy">A few small steps can change the feel of a whole week.</p>
            <div className="week-meter-label">
              <span>Your week so far</span>
              <strong>{weekCompletedCount} of 21</strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Weekly activities completed"
              aria-valuemin={0}
              aria-valuemax={21}
              aria-valuenow={weekCompletedCount}
            >
              <span className="progress-fill" style={{ width: weeklyProgress + "%" }} />
            </div>
            <ul className="week-balance" aria-label="Weekly balance by activity type">
              {categoryCounts.map((item) => (
                <li className="balance-pill" data-tone={item.tone} key={item.key}>
                  <div className="balance-pill-top">
                    <span className="balance-icon" aria-hidden="true">{item.icon}</span>
                    <span className="balance-label">{item.label}</span>
                    <span className="balance-count">{item.count}/{DAYS.length}</span>
                  </div>
                  <span className="balance-track" aria-hidden="true">
                    <span className="balance-fill" style={{ width: item.percent + "%" }} />
                  </span>
                </li>
              ))}
            </ul>
            <p className="plan-updated">Plan refreshed {updatedLabel}</p>
          </aside>
        </section>

        <section className="week-section" id="week" aria-labelledby="week-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Seven days, your pace</p>
              <h2 id="week-heading">Choose a day</h2>
            </div>
            <div className="day-progress" aria-live="polite">
              <span className="day-progress-number">{completedCount}<small> / 3</small></span>
              <span className="day-progress-copy">
                {isViewingToday ? "little wins today" : "little wins on " + selectedDay}
              </span>
            </div>
          </div>

          <nav className="day-picker" aria-label="Choose a day to view">
            {DAYS.map((day) => {
              const dayCompleted = activityTypes.filter((item) => completions[day + ":" + item.key]).length;
              const selected = day === selectedDay;
              const isToday = day === today;
              return (
                <button
                  className={selected ? "day-button selected" : "day-button"}
                  key={day}
                  type="button"
                  aria-label={day + (isToday ? ", today" : "") + ", " + dayCompleted + " of 3 ideas completed"}
                  aria-pressed={selected}
                  onClick={() => setSelectedDay(day)}
                >
                  <span className="day-button-top">
                    <span className="day-short">{day.slice(0, 3)}</span>
                    {isToday && <span className="today-indicator" aria-hidden="true" />}
                  </span>
                  <span className="day-button-bottom">
                    <span className="day-meta">{dayCompleted === 3 ? "All done" : dayCompleted + " of 3"}</span>
                    <span className="day-dots" aria-hidden="true">
                      {activityTypes.map((item) => {
                        const itemDone = Boolean(completions[day + ":" + item.key]);
                        return (
                          <span
                            key={item.key}
                            className={itemDone ? "day-dot done" : "day-dot"}
                            data-tone={item.tone}
                          />
                        );
                      })}
                    </span>
                  </span>
                </button>
              );
            })}
          </nav>
        </section>

        <section className="today-section" id="today" aria-labelledby="today-heading">
          <div className="today-heading">
            <div>
              <p className="eyebrow">{isViewingToday ? "A gentle place to begin" : "Your selected day"}</p>
              <h2 id="today-heading">{selectedDay}, thoughtfully planned</h2>
            </div>
            <div className="today-actions">
              {!isViewingToday && (
                <button
                  className="today-jump"
                  type="button"
                  onClick={() => setSelectedDay(today)}
                >
                  Back to today
                </button>
              )}
              <div
                className="daily-meter"
                role="progressbar"
                aria-label={selectedDay + " activities completed"}
                aria-valuemin={0}
                aria-valuemax={activityTypes.length}
                aria-valuenow={completedCount}
              >
                <span className="daily-meter-fill" style={{ width: dailyProgress + "%" }} />
              </div>
            </div>
          </div>

          {dayPlan && (
            <div
              className={nextActivity ? "rhythm-banner" : "rhythm-banner all-done"}
              data-tone={nextActivity ? nextActivity.tone : "complete"}
              aria-live="polite"
            >
              <div className="rhythm-banner-copy">
                <span className="rhythm-banner-icon" aria-hidden="true">
                  {nextActivity ? nextActivity.icon : "✓"}
                </span>
                <p className="rhythm-banner-text">
                  {nextActivity ? (
                    <>
                      <strong>{completedCount === 0 ? "Start with " : "Next up: "}{nextActivity.label}</strong>
                      <span> — {nextActivity.helper.toLowerCase()}.</span>
                    </>
                  ) : (
                    <>
                      <strong>All three rhythms complete for {selectedDay}.</strong>
                      <span> Take the rest of the day at your own pace.</span>
                    </>
                  )}
                </p>
              </div>
              <div className="rhythm-banner-actions">
                {nextActivity ? (
                  <button
                    className="rhythm-action"
                    type="button"
                    onClick={() => toggleCompletion(nextActivity.key)}
                  >
                    Complete {nextActivity.label}
                  </button>
                ) : (
                  <button
                    className="rhythm-action secondary"
                    type="button"
                    onClick={resetSelectedDay}
                  >
                    Reset {selectedDay}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="activity-grid">
            {dayPlan ? activityTypes.map((item) => {
              const done = Boolean(completions[selectedDay + ":" + item.key]);
              return (
                <article className={done ? "activity-card completed" : "activity-card"} data-tone={item.tone} key={item.key}>
                  <div className="activity-card-top">
                    <span className="activity-icon" aria-hidden="true">{item.icon}</span>
                    <span className="activity-label">{item.label}</span>
                    {done && <span className="done-tag">Done</span>}
                  </div>
                  <p className="activity-helper">{item.helper}</p>
                  <p className="activity-copy">{dayPlan[item.key]}</p>
                  <button
                    className="completion-button"
                    type="button"
                    aria-pressed={done}
                    onClick={() => toggleCompletion(item.key)}
                  >
                    <span className="completion-check" aria-hidden="true">{done ? "✓" : ""}</span>
                    {done ? "Marked complete" : "Mark as complete"}
                  </button>
                </article>
              );
            }) : (
              <p className="missing-plan">There are no ideas for this day yet. Check back when the next week begins.</p>
            )}
          </div>
        </section>

        <footer className="site-footer">
          <span className="footer-brand">daylight <span aria-hidden="true">✳</span></span>
          <span>Small steps are optional. Make each idea your own.</span>
          <span>Your check-ins stay in this browser.</span>
        </footer>
      </main>
    </div>
  );
}