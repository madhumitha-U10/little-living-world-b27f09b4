import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

interface Recognition {
  lang: string; start(): void; abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null; onend: (() => void) | null;
}

/** Shown only where the browser can turn speech into text (the browser's own speech service does the work). */
export function Dictate({ onText }: { onText: (text: string) => void }) {
  const [Ctor, setCtor] = useState<(new () => Recognition) | null>(null);
  const [listening, setListening] = useState(false);
  const active = useRef<Recognition | null>(null);
  useEffect(() => {
    const scope = window as unknown as Record<string, new () => Recognition>;
    const found = scope["SpeechRecognition"] ?? scope["webkitSpeechRecognition"];
    if (found) setCtor(() => found);
    return () => active.current?.abort();
  }, []);
  if (!Ctor) return null;
  function listen() {
    if (!Ctor) return;
    const recognition = new Ctor();
    active.current = recognition;
    recognition.lang = navigator.language || "en-IN";
    recognition.onresult = (event) => onText(event.results[0]?.[0]?.transcript ?? "");
    recognition.onerror = () => toast.error("Voice typing did not work. Check the microphone permission.");
    recognition.onend = () => setListening(false);
    setListening(true);
    recognition.start();
  }
  return <Button type="button" variant="outline" size="sm" disabled={listening} onClick={listen}><Mic />{listening ? "Listening…" : "Speak"}</Button>;
}
