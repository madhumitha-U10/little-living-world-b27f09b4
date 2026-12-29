import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import { Dollhouse } from "@/components/world/dollhouse";
import { SAMPLE_WORLD } from "@/lib/world";

describe("walking doll", () => {
  it("walks to the chosen room before it opens", () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    vi.useFakeTimers();
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    const onOpenRoom = vi.fn();
    act(() => root.render(<Dollhouse world={SAMPLE_WORLD} night={false} onOpenRoom={onOpenRoom} />));
    act(() => { host.querySelector('[aria-label="Open the Bedroom"]')?.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
    expect(host.querySelector('[data-testid="doll-bedroom"]')).not.toBeNull();
    expect(onOpenRoom).not.toHaveBeenCalled();
    act(() => { vi.advanceTimersByTime(1000); });
    expect(onOpenRoom).toHaveBeenCalledWith("bedroom");
    act(() => root.unmount());
    host.remove();
    vi.useRealTimers();
  });
});
