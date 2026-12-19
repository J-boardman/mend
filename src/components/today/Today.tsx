import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@workos-inc/authkit-react";
import { Menu } from "@base-ui/react/menu";
import { Plus } from "lucide-react";
import { useHabitActions, type Actions } from "@/lib/actions";
import { habitsQuery, monthQuery } from "@/lib/queries";
import { TEMPLATES } from "@/lib/templates";
import { DAY_NAMES, longDate, monthName, useToday } from "@/lib/dates";
import { derive, isDue, slotKey, type CheckIn, type Habit } from "@/lib/piece";
import { HabitRow } from "./HabitRow";
import { HabitSheet } from "./HabitSheet";
import { PieceView } from "./PieceView";

export function Today() {
  const today = useToday();
  const month = today.slice(0, 7);
  const { data: habits } = useQuery(habitsQuery);
  const { data: checkIns } = useQuery(monthQuery(month));
  const actions = useHabitActions();
  return (
    <TodayView
      today={today}
      habits={habits}
      checkIns={checkIns}
      actions={actions}
      account={<Account />}
    />
  );
}

// The screen itself, given its data. Kept apart from fetching so it can be
// driven by other data too, such as a demo.
export function TodayView({
  today,
  habits,
  checkIns,
  actions,
  account,
}: {
  today: string;
  habits: Habit[] | undefined;
  checkIns: CheckIn[] | undefined;
  actions: Actions;
  account?: React.ReactNode;
}) {
  const month = today.slice(0, 7);

  const [sheet, setSheet] = useState<{
    open: boolean;
    habit: Habit | null;
    preset?: string;
    n: number;
  }>({ open: false, habit: null, n: 0 });
  // Each opening gets a fresh sheet; closing keeps it mounted while it slides away.
  const openSheet = (habit: Habit | null, preset?: string) =>
    setSheet((s) => ({ open: true, habit, preset, n: s.n + 1 }));
  const [editing, setEditing] = useState(false);

  const piece = useMemo(
    () => derive(habits ?? [], checkIns ?? [], month, today),
    [habits, checkIns, month, today],
  );
  const byKey = useMemo(
    () => new Map((checkIns ?? []).map((c) => [slotKey(c.habitId, c.date), c])),
    [checkIns],
  );

  const active = (habits ?? []).filter((h) => !h.endDate || h.endDate > today);
  const due = active.filter((h) => isDue(h, today));
  const later = active.filter((h) => !isDue(h, today));
  const doneCount = due.filter((h) => byKey.get(slotKey(h._id, today))?.done).length;
  const loading = habits === undefined || checkIns === undefined;

  const openNew = () => openSheet(null);

  return (
    <div className="today">
      <aside className="today-piece">
        <div className="today-top">
          <div>
            <p className="today-month">{monthName(month)}</p>
            <h1 className="today-date">{longDate(today)}</h1>
          </div>
          {account}
        </div>
        <div className="piece-frame">
          <PieceView piece={piece} />
        </div>
        <p className="tally" aria-live="polite">
          <span>
            <i className="t-on" />
            <b>{piece.laid}</b> tiles
          </span>
          <span>
            <i className="t-gap" />
            <b>{piece.gaps}</b> {piece.gaps === 1 ? "gap" : "gaps"}
          </span>
          <span>
            <i className="t-mend" />
            <b>{piece.mended}</b> mended
          </span>
        </p>
      </aside>

      <main className="today-list">
        <div className="list-head">
          <h2>Today</h2>
          {due.length > 0 && (
            <span className="progress">
              {doneCount === due.length ? "All done" : `${doneCount} of ${due.length} done`}
            </span>
          )}
          <span className="flex-1" />
          {active.length > 0 && (
            <button type="button" className="text-btn" onClick={() => setEditing((e) => !e)}>
              {editing ? "Finish" : "Edit"}
            </button>
          )}
          <button type="button" className="add-btn" onClick={openNew} aria-label="Add a habit">
            <Plus size={22} strokeWidth={2.4} />
          </button>
        </div>

        {loading ? (
          <ul className="rows" aria-busy>
            {[0, 1, 2].map((i) => (
              <li key={i} className="row row-ghost" />
            ))}
          </ul>
        ) : active.length === 0 ? (
          <div className="empty">
            <p className="empty-lead">Start with one habit.</p>
            <p className="empty-sub">Each day you do it lays tiles in December's piece.</p>
            <div className="chips">
              {TEMPLATES.slice(0, 5).map((t) => (
                <button
                  key={t.label}
                  type="button"
                  className="chip"
                  style={{ "--h": t.form.colour } as React.CSSProperties}
                  onClick={() => openSheet(null, t.label)}
                >
                  <i />
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {due.length === 0 ? (
              <p className="none-due">Nothing due today.</p>
            ) : (
              <ul className="rows">
                {due.map((h) => (
                  <HabitRow
                    key={h._id}
                    habit={h}
                    checkIn={byKey.get(slotKey(h._id, today))}
                    date={today}
                    actions={actions}
                    editing={editing}
                    onEdit={() => openSheet(h)}
                  />
                ))}
              </ul>
            )}
            {later.length > 0 && (
              <section className="later">
                <h3>Not due today</h3>
                <ul>
                  {later.map((h) => (
                    <li key={h._id} style={{ "--h": h.colour } as React.CSSProperties}>
                      <button type="button" disabled={!editing} onClick={() => openSheet(h)}>
                        <i />
                        <b>{h.name}</b>
                        <span>{h.days.map((d) => DAY_NAMES[d]).join(", ")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {!editing && due.length > 0 && (
              <p className="hint">Swipe right for done, left for not today.</p>
            )}
          </>
        )}
      </main>

      <HabitSheet
        key={sheet.n}
        open={sheet.open}
        onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        habit={sheet.habit}
        preset={sheet.preset}
        today={today}
        actions={actions}
      />
    </div>
  );
}

function Account() {
  const { user, signOut } = useAuth();
  const initial = (user?.firstName ?? user?.email ?? "?").slice(0, 1).toUpperCase();
  return (
    <Menu.Root>
      <Menu.Trigger className="account" aria-label="Account">
        {initial}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={8} align="end">
          <Menu.Popup className="menu">
            {user?.email && <div className="menu-who">{user.email}</div>}
            <Menu.Item className="menu-item" onClick={() => signOut()}>
              Sign out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
