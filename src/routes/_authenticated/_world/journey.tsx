import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { Star } from "lucide-react";
import { useState } from "react";
import { z } from "zod";
import { MoodPicker, moodColor, PageHeader, TINT, WorldError, WorldPending } from "@/components/shared/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useWorldMood } from "@/components/world/world-context";
import { useAction } from "@/hooks/use-action";
import { getDateForJourneyDay, getJourneyPrompt, getRawJourneyDay, JOURNEY_DAYS, toDateKey } from "@/lib/journey";
import { insightsQueryOptions, type JourneyReflection, type Milestone } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { asMood } from "@/lib/world";
import { saveMilestoneNote, saveReflection } from "@/lib/world.functions";

export const Route = createFileRoute("/_authenticated/_world/journey")({
  head: () => ({ meta: [{ title: "365 Journey | Project 365" }, { name: "description", content: "Your year, one stepping stone at a time." }] }),
  validateSearch: z.object({ day: z.number().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(insightsQueryOptions()),
  pendingComponent: WorldPending,
  errorComponent: WorldError,
  component: JourneyPage,
});

function JourneyPage() {
  const { data } = useSuspenseQuery(insightsQueryOptions());
  const { now } = useWorldMood();
  const search = Route.useSearch();
  const start = data.settings.journey_start_date;
  const raw = getRawJourneyDay(start, now);
  const current = Math.min(JOURNEY_DAYS, Math.max(1, raw));
  const wanted = Math.floor(search.day ?? current);
  const selected = wanted >= 1 && wanted <= JOURNEY_DAYS ? wanted : current;
  const reflections = new Map(data.reflections.map((row) => [row.day_index, row]));
  const milestones = new Map(data.milestones.map((row) => [row.day_index, row]));

  const months: { label: string; days: number[] }[] = [];
  for (let day = 1; day <= JOURNEY_DAYS; day += 1) {
    const label = format(getDateForJourneyDay(start, day), "MMMM yyyy");
    const last = months.at(-1);
    if (last?.label === label) last.days.push(day);
    else months.push({ label, days: [day] });
  }

  const date = getDateForJourneyDay(start, selected);
  const key = toDateKey(date);
  const pages = data.journal.filter((entry) => entry.entry_date === key).length;
  const kept = data.memories.filter((memory) => memory.memory_date === key);
  const milestone = milestones.get(selected);
  const count = reflections.size;

  return (
    <div>
      <PageHeader title="365 Journey" line={raw < 1 ? `Your first day is ${format(getDateForJourneyDay(start, 1), "MMMM d, yyyy")}. The path is ready when you are.` : raw > JOURNEY_DAYS ? "You walked a whole year. You can still revisit any day, or choose a new first day in Settings." : `You are on day ${current}. ${count === 0 ? "Any stone you like can hold a few words." : `${count} ${count === 1 ? "day holds" : "days hold"} your words so far.`}`}>
        <Button asChild variant="outline"><Link to="/settings">Change first day</Link></Button>
      </PageHeader>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-label={`Day ${selected}`} className="relative self-start rounded-3xl bg-card p-6 shadow-lift lg:sticky lg:top-24 lg:order-2">
          <span className={cn("washi", reflections.has(selected) ? TINT[moodColor(reflections.get(selected)?.mood ?? "calm")] : "bg-sky")} aria-hidden="true" />
          <h2 className="display-title text-3xl">Day {selected}</h2>
          <p className="text-ink-soft">{format(date, "EEEE, MMMM d, yyyy")}</p>
          {milestone && <p className="mt-3 flex items-center gap-2 font-medium"><Star className={cn("size-5 text-butter-deep", milestone.achieved_at && "fill-butter-deep")} aria-hidden="true" />{milestone.title}</p>}
          {(pages > 0 || kept.length > 0) && <p className="mt-3 text-sm">Also this day: {pages > 0 && <Link to="/journal" search={{ date: key }} className="underline underline-offset-4">{pages} journal {pages === 1 ? "page" : "pages"}</Link>}{pages > 0 && kept.length > 0 && ", "}{kept.map((memory) => memory.title).join(", ")}</p>}
          {selected > raw ? <p className="mt-6 rounded-2xl bg-muted p-4 text-ink-soft">This day hasn't arrived yet. It will be here when you are.</p> : <Reflect key={selected} day={selected} existing={reflections.get(selected)} />}
          {selected !== current && raw >= 1 && raw <= JOURNEY_DAYS && <Button asChild variant="link" className="mt-3 px-0 text-foreground underline"><Link to="/journey" resetScroll={false}>Back to today</Link></Button>}
          {milestone?.achieved_at && <MilestoneNote key={milestone.id} milestone={milestone} />}
        </section>
        <section aria-label="Your year" className="grid gap-x-10 gap-y-9 sm:grid-cols-2 lg:order-1">
          {months.map((month) => (
            <div key={month.label}>
              <h2 className="display-title mb-3 text-xl">{month.label}</h2>
              <ol className="grid grid-cols-7 gap-1.5">
                {month.days.map((day) => {
                  const reflection = reflections.get(day);
                  const special = milestones.has(day);
                  return (
                    <li key={day}>
                      <Link to="/journey" search={{ day }} resetScroll={false} aria-current={day === selected ? "true" : undefined} aria-label={`Day ${day}${day === raw ? ", today" : ""}${reflection ? ", reflected" : ""}${special ? ", milestone" : ""}`}
                        className={cn("grid aspect-[1.12] place-items-center rounded-[46%_54%_50%_50%/55%_48%_52%_45%] text-xs tabular-nums transition-transform hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden",
                          reflection ? cn(TINT[moodColor(reflection.mood)], "font-semibold shadow-sm") : day > raw ? "border border-dashed border-input text-ink-soft" : "bg-muted",
                          day === raw && "font-bold ring-2 ring-foreground/70", day === selected && "outline-2 outline-offset-2 outline-sage-deep")}>
                        {special ? <Star className={cn("size-4 text-butter-deep", milestones.get(day)?.achieved_at && "fill-butter-deep")} aria-hidden="true" /> : day}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function Reflect({ day, existing }: { day: number; existing: JourneyReflection | undefined }) {
  const { today } = useWorldMood();
  const prompt = existing?.prompt || getJourneyPrompt(day);
  const [text, setText] = useState(existing?.reflection ?? "");
  const [mood, setMood] = useState(() => asMood(existing?.mood ?? "calm"));
  const save = useAction(useServerFn(saveReflection), { success: existing ? "Reflection updated" : "A new patch for the quilt" });
  return (
    <form className="mt-6 space-y-5" onSubmit={(event) => { event.preventDefault(); save.mutate({ dayIndex: day, prompt, reflection: text, mood, today }); }}>
      <div className="space-y-4"><Label htmlFor="reflection" className="block font-display text-xl leading-snug font-medium">{prompt}</Label><Textarea id="reflection" required maxLength={5000} rows={5} className="text-base" value={text} onChange={(event) => setText(event.target.value)} /></div>
      <MoodPicker value={mood} onChange={setMood} />
      <Button type="submit" disabled={save.isPending || !text.trim()}>{save.isPending ? "Saving…" : existing ? "Update reflection" : "Save reflection"}</Button>
    </form>
  );
}

function MilestoneNote({ milestone }: { milestone: Milestone }) {
  const [text, setText] = useState(milestone.reflection);
  const save = useAction(useServerFn(saveMilestoneNote), { success: "Milestone note saved" });
  return (
    <form className="mt-6 space-y-2 border-t border-border pt-5" onSubmit={(event) => { event.preventDefault(); save.mutate({ id: milestone.id, reflection: text }); }}>
      <Label htmlFor="milestone-note">A note for this milestone</Label>
      <div className="flex gap-2"><Input id="milestone-note" maxLength={1000} value={text} onChange={(event) => setText(event.target.value)} /><Button type="submit" variant="secondary" disabled={save.isPending || text === milestone.reflection}>Save</Button></div>
    </form>
  );
}
