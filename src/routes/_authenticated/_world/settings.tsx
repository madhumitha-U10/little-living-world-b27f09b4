import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Keepsakes } from "@/components/extras/keepsakes";
import { ColorPicker, Field, PageHeader, WorldError, WorldPending } from "@/components/shared/bits";
import { useSignOut } from "@/components/shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Doll } from "@/components/world/doll";
import { useAction } from "@/hooks/use-action";
import { journeySettingsQueryOptions, profileQueryOptions } from "@/lib/queries";
import { asColor } from "@/lib/world";
import { updateJourneyStart, updateProfile } from "@/lib/world.functions";

export const Route = createFileRoute("/_authenticated/_world/settings")({
  head: () => ({ meta: [{ title: "Settings | Project 365" }, { name: "description", content: "Your name, your doll and your first day." }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(profileQueryOptions()), context.queryClient.ensureQueryData(journeySettingsQueryOptions())]),
  pendingComponent: WorldPending,
  errorComponent: WorldError,
  component: SettingsPage,
});

function SettingsPage() {
  const { data: profile } = useSuspenseQuery(profileQueryOptions());
  const { data: settings } = useSuspenseQuery(journeySettingsQueryOptions());
  const { user } = Route.useRouteContext();
  const signOut = useSignOut();
  const [name, setName] = useState(profile.display_name);
  const [color, setColor] = useState(() => asColor(profile.character_color));
  const [start, setStart] = useState(settings.journey_start_date);
  const saveProfile = useAction(useServerFn(updateProfile), { success: "Saved" });
  const saveStart = useAction(useServerFn(updateJourneyStart), { success: "Your first day has moved" });
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" line={user.email ?? "Your account"}><Button variant="outline" onClick={() => void signOut()}>Sign out</Button></PageHeader>
      <form className="grid gap-6 rounded-3xl bg-card p-6 shadow-lift sm:grid-cols-[1fr_9rem]" onSubmit={(event) => { event.preventDefault(); saveProfile.mutate({ displayName: name, characterColor: color }); }}>
        <div className="space-y-6"><Field label="Your name">{(id) => <Input id={id} required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} />}</Field><ColorPicker legend="Your doll's dress" value={color} onChange={setColor} /><Button type="submit" disabled={saveProfile.isPending}>Save</Button></div>
        <svg viewBox="-55 -130 110 140" className="mx-auto h-44" aria-hidden="true"><Doll color={color} activity="cooking" /></svg>
      </form>
      <form className="mt-6 rounded-3xl bg-card p-6 shadow-lift" onSubmit={(event) => { event.preventDefault(); saveStart.mutate({ startDate: start }); }}>
        <Field label="First day of your 365" hint="Reflections stay with their day number, so they move along with this date. Nothing is lost.">{(id) => <div className="flex gap-2"><Input id={id} type="date" required value={start} onChange={(event) => setStart(event.target.value)} /><Button type="submit" variant="secondary" disabled={saveStart.isPending || start === settings.journey_start_date}>Move</Button></div>}</Field>
      </form>
      <Keepsakes />
    </div>
  );
}
