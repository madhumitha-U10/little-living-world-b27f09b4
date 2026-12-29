import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { CalendarDays, FileDown, Pencil, PenLine, Search, Trash2, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Dictate } from "@/components/extras/dictate";
import { Choice, ConfirmDelete, Empty, Field, MoodPicker, moodColor, PageHeader, PhotoField, TINT, WorldError, WorldPending, WorldPhoto, type PhotoValue } from "@/components/shared/bits";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useWorldMood } from "@/components/world/world-context";
import { useAction } from "@/hooks/use-action";
import { parseLocalDate, toDateKey } from "@/lib/journey";
import { filterJournal } from "@/lib/journal";
import { uploadWorldPhoto } from "@/lib/photos";
import { journalQueryOptions, type JournalEntry } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { asMood, MOODS, moodLabel } from "@/lib/world";
import { deleteJournalEntry, saveJournalEntry, type JournalInput } from "@/lib/world.functions";

export const Route = createFileRoute("/_authenticated/_world/journal")({
  head: () => ({ meta: [{ title: "Journal | Project 365" }, { name: "description", content: "Your scrapbook of daily pages, moods and photos." }] }),
  validateSearch: z.object({
    q: z.string().optional().catch(undefined),
    mood: z.string().optional().catch(undefined),
    tag: z.string().optional().catch(undefined),
    date: z.string().optional().catch(undefined),
    write: z.boolean().optional().catch(undefined),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(journalQueryOptions()),
  pendingComponent: WorldPending,
  errorComponent: WorldError,
  component: JournalPage,
});

const TEMPLATES = [
  { name: "Daily reflection", tag: "daily", prompt: "What happened today? What felt good?" },
  { name: "Gratitude and highlights", tag: "gratitude", prompt: "What are you grateful for today?" },
  { name: "Learning reflection", tag: "learning", prompt: "What did you learn? What is still unclear?" },
  { name: "Weekly reflection", tag: "weekly", prompt: "What went well this week?" },
  { name: "Monthly growth story", tag: "monthly", prompt: "How did you grow this month?" },
  { name: "Special memory", tag: "memory", prompt: "What do you never want to forget?" },
];

/** Prints one scrapbook page; the browser's print window can save it as a PDF. */
function printPage(element: HTMLElement | null) {
  if (!element) return;
  element.setAttribute("data-print", "");
  document.body.classList.add("printing-one");
  window.addEventListener("afterprint", () => { element.removeAttribute("data-print"); document.body.classList.remove("printing-one"); }, { once: true });
  window.print();
}

function JournalPage() {
  const { data: entries } = useSuspenseQuery(journalQueryOptions());
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  const [deleting, setDeleting] = useState<JournalEntry | null>(null);
  const remove = useAction(useServerFn(deleteJournalEntry), { success: "Page removed" });
  const shown = filterJournal(entries, search);
  const filtered = Boolean(search.q || search.mood || search.tag || search.date);
  const open = editing !== null || search.write === true;
  const write = () => void navigate({ search: (prev) => ({ ...prev, write: true }), resetScroll: false });
  const close = () => { setEditing(null); void navigate({ search: ({ write: _write, ...rest }) => rest, resetScroll: false, replace: true }); };
  const tags = [...new Set(entries.flatMap((entry) => entry.tags))].sort().slice(0, 14);
  const written = [...new Set(entries.map((entry) => entry.entry_date))].map(parseLocalDate);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Journal" line="A scrapbook of ordinary days, in your own words."><Button size="lg" onClick={write}><PenLine />Write a page</Button></PageHeader>

      {entries.length > 0 && (
        <div className="mb-10 space-y-3">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_auto]">
            <div className="relative max-sm:col-span-2"><Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" /><Input type="search" aria-label="Search your journal" placeholder="Search your pages" className="pl-9" value={search.q ?? ""} onChange={(event) => { const q = event.target.value; void navigate({ search: ({ q: _q, ...rest }) => (q ? { ...rest, q } : rest), replace: true, resetScroll: false }); }} /></div>
            <Choice label="Filter by mood" value={search.mood ?? "all"} onChange={(mood) => void navigate({ search: ({ mood: _mood, ...rest }) => (mood === "all" ? rest : { ...rest, mood }), replace: true, resetScroll: false })} options={[{ key: "all", label: "Every mood" }, ...MOODS.map(({ key, label }) => ({ key: key as string, label }))]} />
            <Popover>
              <PopoverTrigger asChild><Button variant="outline"><CalendarDays />{search.date ? format(parseLocalDate(search.date), "MMM d, yyyy") : "Browse by date"}</Button></PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-0">
                <Calendar mode="single" {...(search.date ? { selected: parseLocalDate(search.date), defaultMonth: parseLocalDate(search.date) } : {})} modifiers={{ written }} modifiersClassNames={{ written: "bg-butter rounded-md font-semibold" }} onSelect={(date) => void navigate({ search: ({ date: _date, ...rest }) => (date ? { ...rest, date: toDateKey(date) } : rest), replace: true, resetScroll: false })} />
              </PopoverContent>
            </Popover>
          </div>
          {(tags.length > 0 || filtered) && (
            <div className="flex flex-wrap items-center gap-2">
              {tags.map((tag) => <button key={tag} type="button" aria-pressed={search.tag === tag} onClick={() => void navigate({ search: ({ tag: current, ...rest }) => (current === tag ? rest : { ...rest, tag }), replace: true, resetScroll: false })} className={cn("min-h-8 rounded-full px-3 text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden", search.tag === tag ? "bg-lavender-deep text-primary-foreground" : "bg-lavender hover:bg-lavender/70")}>#{tag}</button>)}
              {filtered && <Button variant="ghost" size="sm" onClick={() => void navigate({ search: {}, resetScroll: false })}><X />Clear filters</Button>}
            </div>
          )}
        </div>
      )}

      {entries.length === 0 ? <Empty activity="reading" title="The first page is blank" line="Write about anything at all. Your page becomes a book in the study."><Button onClick={write}>Write the first page</Button></Empty>
        : shown.length === 0 ? <Empty activity="remembering" title="No pages here" line="Nothing matches just now. Try a different word, mood or day." />
        : (
          <ol className="relative space-y-12 before:absolute before:inset-y-2 before:left-[3.4rem] before:hidden before:border-l-2 before:border-dashed before:border-border sm:before:block">
            {shown.map((entry) => {
              const date = parseLocalDate(entry.entry_date);
              return (
                <li key={entry.id} className="grid gap-3 sm:grid-cols-[7rem_minmax(0,1fr)]">
                  <div className="flex items-baseline gap-2 sm:relative sm:block sm:bg-background sm:py-2 sm:text-center sm:self-start sm:justify-self-start sm:w-[6.8rem]">
                    <span className="display-title text-3xl sm:block">{format(date, "d")}</span><span className="text-sm text-ink-soft">{format(date, "MMM yyyy")}</span>
                  </div>
                  <article className="relative rounded-md bg-card p-5 pt-7 shadow-lift sm:p-8">
                    <span className={cn("washi", TINT[moodColor(entry.mood)])} aria-hidden="true" />
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0"><h2 className="display-title text-2xl break-words">{entry.title || format(date, "EEEE")}</h2><p className="mt-0.5 text-sm text-ink-soft">Feeling {moodLabel(entry.mood).toLowerCase()}</p></div>
                      <div className="flex shrink-0"><Button variant="ghost" size="icon" aria-label={`Save ${entry.title || format(date, "MMMM d")} as PDF`} onClick={(event) => printPage(event.currentTarget.closest("article"))}><FileDown /></Button><Button variant="ghost" size="icon" aria-label={`Edit ${entry.title || format(date, "MMMM d")}`} onClick={() => setEditing(entry)}><Pencil /></Button><Button variant="ghost" size="icon" aria-label={`Delete ${entry.title || format(date, "MMMM d")}`} onClick={() => setDeleting(entry)}><Trash2 /></Button></div>
                    </div>
                    {entry.photo_path && <WorldPhoto path={entry.photo_path} alt={`Photo from ${format(date, "MMMM d")}`} className="mt-4 aspect-video w-full rounded-sm border-8 border-paper shadow-md" />}
                    <p className="ruled mt-4 break-words whitespace-pre-wrap">{entry.content}</p>
                    {entry.tags.length > 0 && <p className="mt-4 text-sm text-lavender-deep">{entry.tags.map((tag) => `#${tag}`).join("  ")}</p>}
                  </article>
                </li>
              );
            })}
          </ol>
        )}

      <Dialog open={open} onOpenChange={(next) => { if (!next) close(); }}>
        {open && <Editor key={editing?.id ?? "new"} entry={editing} {...(search.date ? { defaultDate: search.date } : {})} onDone={close} />}
      </Dialog>
      <ConfirmDelete open={deleting !== null} onOpenChange={(next) => { if (!next) setDeleting(null); }} title="Remove this page?" line="The words and photo will be gone for good. The stars you earned stay yours." onConfirm={() => { if (deleting) remove.mutate({ id: deleting.id }); }} />
    </div>
  );
}

function Editor({ entry, defaultDate, onDone }: { entry: JournalEntry | null; defaultDate?: string; onDone: () => void }) {
  const { today } = useWorldMood();
  const [date, setDate] = useState(entry?.entry_date ?? (defaultDate && defaultDate <= today ? defaultDate : today));
  const [title, setTitle] = useState(entry?.title ?? "");
  const [content, setContent] = useState(entry?.content ?? "");
  const [mood, setMood] = useState(() => asMood(entry?.mood ?? "calm"));
  const [tags, setTags] = useState(entry?.tags.join(", ") ?? "");
  const [photo, setPhoto] = useState<PhotoValue>({ file: null, path: entry?.photo_path ?? null });
  const [prompt, setPrompt] = useState("");
  const send = useServerFn(saveJournalEntry);
  const save = useAction(async ({ data }: { data: Omit<JournalInput, "photoPath"> }) => {
    const photoPath = photo.file ? await uploadWorldPhoto(photo.file) : photo.path;
    return send({ data: { ...data, photoPath } });
  }, { success: entry ? "Page updated" : "A new book for the study", onDone });

  function submit(event: FormEvent) {
    event.preventDefault();
    const list = [...new Set(tags.split(",").map((tag) => tag.trim().replace(/^#/, "").slice(0, 24)).filter(Boolean))].slice(0, 8);
    save.mutate({ ...(entry ? { id: entry.id } : {}), entryDate: date, title, content, mood, tags: list });
  }

  return (
    <DialogContent className="max-h-[92dvh] max-w-2xl overflow-y-auto rounded-3xl">
      <DialogHeader className="text-left"><DialogTitle className="display-title text-3xl">{entry ? "Edit this page" : "Write a page"}</DialogTitle><DialogDescription>A sentence is plenty.</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="space-y-5">
        {!entry && (
          <div role="group" aria-label="Start from a template" className="flex flex-wrap gap-2">
            {TEMPLATES.map((template) => <Button key={template.name} type="button" size="sm" variant={prompt === template.prompt ? "secondary" : "outline"} aria-pressed={prompt === template.prompt} onClick={() => { setPrompt(template.prompt); setTitle(template.name); setTags(template.tag); }}>{template.name}</Button>)}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-[1fr_11rem]">
          <Field label="Title (optional)">{(id) => <Input id={id} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} />}</Field>
          <Field label="Date">{(id) => <Input id={id} type="date" required max={today} value={date} onChange={(event) => setDate(event.target.value)} />}</Field>
        </div>
        <Field label="Your page">{(id) => <Textarea id={id} required maxLength={10000} rows={7} spellCheck placeholder={prompt} className="ruled bg-card text-base" value={content} onChange={(event) => setContent(event.target.value)} />}</Field>
        <Dictate onText={(text) => setContent((old) => `${old} ${text}`.trim().slice(0, 10000))} />
        <MoodPicker value={mood} onChange={setMood} />
        <Field label="Tags (optional)" hint="Separate with commas, up to eight.">{(id) => <Input id={id} value={tags} placeholder="reading, rain" onChange={(event) => setTags(event.target.value)} />}</Field>
        <PhotoField value={photo} onChange={setPhoto} />
        <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onDone}>Cancel</Button><Button type="submit" disabled={save.isPending || !content.trim()}>{save.isPending ? "Saving…" : "Save page"}</Button></div>
      </form>
    </DialogContent>
  );
}
