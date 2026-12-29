import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Lock } from "lucide-react";
import { PageHeader, WorldError, WorldPending } from "@/components/shared/bits";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Doll } from "@/components/world/doll";
import { RewardPicture } from "@/components/world/dollhouse";
import { useAction } from "@/hooks/use-action";
import { profileQueryOptions, rewardsQueryOptions } from "@/lib/queries";
import { cn } from "@/lib/utils";
import { asColor, ROOM_INFO, ROOMS } from "@/lib/world";
import { placeDecor } from "@/lib/world.functions";

export const Route = createFileRoute("/_authenticated/_world/rewards")({
  head: () => ({ meta: [{ title: "Rewards | Project 365" }, { name: "description", content: "Everything your stars have brought to your world, and what comes next." }] }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(profileQueryOptions()), context.queryClient.ensureQueryData(rewardsQueryOptions())]),
  pendingComponent: WorldPending,
  errorComponent: WorldError,
  component: RewardsPage,
});

const GROUPS = [
  ...ROOMS.map((key) => ({ key, name: ROOM_INFO[key].name })),
  { key: "character" as const, name: "For your doll" },
];

function RewardsPage() {
  const { data: profile } = useSuspenseQuery(profileQueryOptions());
  const { data } = useSuspenseQuery(rewardsQueryOptions());
  const place = useAction(useServerFn(placeDecor));
  const unlocked = new Set(data.unlocks.map((unlock) => unlock.reward_key));
  const placed = new Set(data.decor.filter((row) => row.is_active).map((row) => row.reward_key));
  const next = data.rewards.filter((reward) => !unlocked.has(reward.key)).sort((a, b) => a.required_stars - b.required_stars)[0];
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Rewards" line="Cushions, blankets and other small gifts for your home. Stars are never spent and never fade. They simply add up to a fuller house." ><Button asChild variant="outline"><Link to="/home">See my world</Link></Button></PageHeader>
      <section aria-label="Your stars" className="mb-14 grid items-center gap-6 rounded-[2rem] bg-butter p-6 sm:grid-cols-[auto_1fr] sm:p-9">
        <svg viewBox="-60 -128 120 136" className="h-36" aria-hidden="true"><Doll color={asColor(profile.character_color)} activity="cooking" celebrating hairclip={placed.has("star-hairclip")} satchel={placed.has("sage-satchel")} /></svg>
        <div>
          <p className="display-title text-5xl tabular-nums">{profile.stars} <span className="text-2xl">stars</span></p>
          {next ? <><p className="mt-2">{next.required_stars - profile.stars} more until {next.name}</p><div className="mt-3 h-3 max-w-md overflow-hidden rounded-full bg-card" role="progressbar" aria-label={`Progress to ${next.name}`} aria-valuemin={0} aria-valuemax={next.required_stars} aria-valuenow={profile.stars}><div className="h-full rounded-full bg-butter-deep transition-[width] duration-700" style={{ width: `${(profile.stars / next.required_stars) * 100}%` }} /></div></> : <p className="mt-2">Everything is yours. What a home you have made.</p>}
          <p className="mt-4 text-sm">Journal page 5, skill session 4, reflection 4, habit check-in 3, memory 3</p>
        </div>
      </section>
      <div className="space-y-12">
        {GROUPS.map((group) => (
          <section key={group.key} aria-labelledby={`room-${group.key}`}>
            <h2 id={`room-${group.key}`} className="display-title mb-4 text-2xl">{group.name}</h2>
            <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {data.rewards.filter((reward) => reward.room === group.key).sort((a, b) => a.required_stars - b.required_stars).map((reward) => {
                const open = unlocked.has(reward.key);
                return (
                  <li key={reward.key} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-b border-border/70 py-4">
                    <div className={cn("size-20 overflow-hidden rounded-2xl bg-peach sm:size-24", !open && "opacity-55 grayscale-[0.7]")}><RewardPicture rewardKey={reward.key} className="size-full [&_*]:animate-none" /></div>
                    <div className="min-w-0"><h3 className="font-semibold">{reward.name}</h3><p className="text-sm text-pretty text-ink-soft">{reward.description}</p></div>
                    {open ? <Switch aria-label={`Place ${reward.name}`} checked={placed.has(reward.key)} disabled={place.isPending} onCheckedChange={(active) => place.mutate({ rewardKey: reward.key, room: group.key, active })} /> : <span className="flex items-center gap-1 text-sm font-medium whitespace-nowrap"><Lock className="size-3.5" aria-hidden="true" />{reward.required_stars}<span className="sr-only"> stars to unlock</span></span>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
