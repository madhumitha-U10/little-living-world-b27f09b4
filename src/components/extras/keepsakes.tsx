import { useState } from "react";
import { toast } from "sonner";
import { Choice, Field } from "@/components/shared/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toDateKey } from "@/lib/journey";
import { buildReminderCalendar, downloadFile } from "@/lib/reminders";

const TABLES = ["profiles", "journey_settings", "journal_entries", "memories", "habits", "habit_logs", "skills", "skill_sessions", "journey_reflections", "milestones", "user_unlocks", "room_decor"] as const;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Row security limits every query to the signed-in person's own rows. */
async function exportEverything() {
  const out: Record<string, unknown[]> = {};
  for (const table of TABLES) {
    const rows: unknown[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await supabase.from(table).select("*").range(from, from + 999);
      if (error) throw error;
      rows.push(...data);
      if (data.length < 1000) break;
    }
    out[table] = rows;
  }
  return out;
}

export function Keepsakes() {
  const [day, setDay] = useState("0");
  const [time, setTime] = useState("18:00");
  const [busy, setBusy] = useState(false);
  async function backup() {
    setBusy(true);
    try {
      downloadFile(`project365-backup-${toDateKey(new Date())}.json`, JSON.stringify(await exportEverything(), null, 2), "application/json");
    } catch {
      toast.error("The copy could not be made. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="mt-6 space-y-4 rounded-3xl bg-card p-6 shadow-lift">
        <h2 className="display-title text-2xl">Gentle reminders</h2>
        <p className="text-sm text-ink-soft">Downloads a calendar file with a weekly and a 1st-of-month reminder. Open it to add them to your calendar, where you can change or remove them.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Weekly day">{(id) => <Choice id={id} value={day} onChange={setDay} options={WEEKDAYS.map((label, i) => ({ key: String(i), label }))} />}</Field>
          <Field label="Time">{(id) => <Input id={id} type="time" value={time} onChange={(event) => setTime(event.target.value)} />}</Field>
        </div>
        <Button variant="secondary" disabled={!time} onClick={() => downloadFile("project365-reminders.ics", buildReminderCalendar(Number(day), time), "text/calendar")}>Download reminders</Button>
      </section>
      <section className="mt-6 space-y-3 rounded-3xl bg-card p-6 shadow-lift">
        <h2 className="display-title text-2xl">Your own copy</h2>
        <p className="text-sm text-ink-soft">Saves your words and records as one file. Photos are listed but not included.</p>
        <Button variant="secondary" disabled={busy} onClick={() => void backup()}>{busy ? "Gathering…" : "Download my data"}</Button>
      </section>
    </>
  );
}
