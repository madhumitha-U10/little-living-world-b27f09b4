import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface Totals { journal: number; habits: number; minutes: number; memories: number; reflections: number }

/** A picture only its owner can read: every mark stands for something that was really saved. */
export function MonthPoster({ month, totals }: { month: string; totals: Totals }) {
  const svg = useRef<SVGSVGElement>(null);
  const [code, setCode] = useState("✦ 365");
  const [hue, setHue] = useState(() => [...month].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 360);
  const seed = (i: number) => { const x = Math.sin(i * 97.13 + hue + month.length) * 43758.5453; return x - Math.floor(x); };
  const marks = ([["❀", totals.journal], ["☘", totals.habits], ["✦", Math.ceil(totals.minutes / 30)], ["◐", totals.memories], ["☾", totals.reflections]] as const)
    .flatMap(([mark, count]) => Array.from({ length: Math.min(count, 30) }, () => mark));
  function download() {
    if (!svg.current) return;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1080; canvas.height = 1350;
      canvas.getContext("2d")?.drawImage(image, 0, 0, 1080, 1350);
      Object.assign(document.createElement("a"), { href: canvas.toDataURL("image/png"), download: `project365-${month.replace(/\s+/g, "-")}.png` }).click();
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg.current))}`;
  }
  return (
    <section aria-labelledby="poster" className="mt-16 border-t border-border pt-10 print:hidden">
      <h2 id="poster" className="display-title text-2xl">This month's secret poster</h2>
      <svg ref={svg} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" width="1080" height="1350" className="mt-4 h-auto w-full max-w-sm rounded-2xl shadow-lift" role="img" aria-label={`Abstract poster for ${month}`}>
        <rect width="400" height="500" fill={`hsl(${hue},55%,90%)`} />
        <circle cx={90 + seed(1) * 220} cy={140 + seed(2) * 90} r="92" fill={`hsl(${(hue + 40) % 360},62%,80%)`} />
        <path d={`M0 ${370 + seed(3) * 40}Q130 ${290 + seed(4) * 70} 250 390T400 350V500H0Z`} fill={`hsl(${(hue + 130) % 360},28%,70%)`} />
        {marks.map((mark, i) => <text key={i} x={30 + seed(i + 10) * 340} y={45 + seed(i + 300) * 390} fontSize={14 + seed(i + 600) * 18} fill={`hsl(${hue},32%,34%)`}>{mark}</text>)}
        <text x="200" y="472" textAnchor="middle" fontSize="19" fontFamily="Georgia, serif" fill="#4a3040">{code}</text>
      </svg>
      <div className="mt-4 flex max-w-sm flex-wrap items-center gap-3">
        <Input aria-label="Your personal symbol or code" maxLength={16} value={code} onChange={(event) => setCode(event.target.value)} className="w-40" />
        <input aria-label="Poster colour" type="range" min={0} max={359} value={hue} onChange={(event) => setHue(Number(event.target.value))} />
        <Button onClick={download}>Download poster</Button>
      </div>
      <p className="mt-2 text-sm text-ink-soft">Your symbol and colour are not saved yet, so download the poster once you like it.</p>
    </section>
  );
}
