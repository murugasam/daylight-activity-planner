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
const STORAGE_KEY = "daily-activity-planner-completions-v1";

const activityTypes: { key: ActivityKey; label: string; symbol: string; prompt: string }[] = [
  { key: "focus", label: "Focus", symbol: "01", prompt: "A small step for your attention" },
  { key: "movement", label: "Move", symbol: "02", prompt: "A comfortable way to reset your body" },
  { key: "reset", label: "Reset", symbol: "03", prompt: "A little breathing room" },
];

function getToday(): Day {
  const name = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(new Date());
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

export default function App() {
  const today = getToday();
  const [selectedDay, setSelectedDay] = useState<Day>(today);
  const [completions, setCompletions] = useState<Record<string, boolean>>(readCompletions);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completions));
    } catch {
      // The planner still works if browser storage is unavailable.
    }
  }, [completions]);

  const dayPlan = plan.activities.find((activity) => activity.day === selectedDay);
  const completedCount = useMemo(
    () => activityTypes.filter((item) => completions[selectedDay + ":" + item.key]).length,
    [completions, selectedDay],
  );
  const progress = Math.round((completedCount / activityTypes.length) * 100);

  function toggleCompletion(key: ActivityKey) {
    const completionId = selectedDay + ":" + key;
    setCompletions((current) => ({
      ...current,
      [completionId]: !current[completionId],
    }));
  }

  const lastUpdated = plan.generatedAt
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(plan.generatedAt))
    : "Starter plan";

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Daily Activity home">
          <span className="brand-mark" aria-hidden="true">✳</span>
          <span>daylight</span>
        </a>
        <div className="topbar-note">
          <span className="status-dot" aria-hidden="true" />
          <span>Made for real life</span>
        </div>
      </header>

      <main id="top" className="planner">
        <section className="intro">
          <div className="intro-copy">
            <p className="eyebrow">Your AI activity guide</p>
            <h1>Make room for<br /><span>what matters today.</span></h1>
            <p className="intro-text">
              A flexible mix of focus, movement, and small resets, shaped for a modern day.
              Keep what helps and skip what does not.
            </p>
          </div>
          <aside className="plan-card" aria-label="This week's plan theme">
            <div className="plan-card-top">
              <span className="sparkle" aria-hidden="true">✦</span>
              <span className="plan-label">WEEKLY AI PLAN</span>
            </div>
            <p className="plan-theme">{plan.theme}</p>
            <p className="plan-updated">Updated {lastUpdated}</p>
          </aside>
        </section>

        <section className="day-section" aria-labelledby="day-heading">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Seven days, your pace</p>
              <h2 id="day-heading">Choose your day</h2>
            </div>
            <div className="progress-summary">
              <strong>{completedCount} of 3</strong>
              <span>small steps done</span>
            </div>
          </div>

          <nav className="day-picker" aria-label="Choose a day">
            {DAYS.map((day) => {
              const dayCompleted = activityTypes.filter((item) => completions[day + ":" + item.key]).length;
              const selected = day === selectedDay;
              return (
                <button
                  className={selected ? "day-button selected" : "day-button"}
                  key={day}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setSelectedDay(day)}
                >
                  <span className="day-short">{day.slice(0, 3)}</span>
                  <span className="day-meta">{day === today ? "Today" : dayCompleted + "/3"}</span>
                </button>
              );
            })}
          </nav>
        </section>

        <section className="activities" aria-label={selectedDay + " activity ideas"}>
          {dayPlan ? activityTypes.map((item) => {
            const done = Boolean(completions[selectedDay + ":" + item.key]);
            return (
              <article className={done ? "activity-card completed" : "activity-card"} key={item.key}>
                <div className="activity-card-header">
                  <span className="activity-symbol" aria-hidden="true">{item.symbol}</span>
                  <span className="activity-label">{item.label}</span>
                  {done && <span className="done-tag">Done</span>}
                </div>
                <h3>{item.prompt}</h3>
                <p className="activity-copy">{dayPlan[item.key]}</p>
                <button
                  className="completion-button"
                  type="button"
                  aria-pressed={done}
                  onClick={() => toggleCompletion(item.key)}
                >
                  <span className="completion-check" aria-hidden="true">{done ? "✓" : ""}</span>
                  {done ? "Completed" : "Mark complete"}
                </button>
              </article>
            );
          }) : (
            <p className="missing-plan">This day is not in the current plan. The next weekly refresh will add it.</p>
          )}
        </section>

        <footer className="planner-footer">
          <span>Small steps are optional. Make each idea your own.</span>
          <span>Plan refreshes weekly with AI.</span>
        </footer>
      </main>
    </div>
  );
}