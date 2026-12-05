import { useEffect, useState, useSyncExternalStore } from "react";
import type { PacketTone, ScenePacket } from "../illustrations/RpcScene";

const DEFAULT_MAX_PACKETS = 6;
const DEFAULT_TTL_MS = 720;
const STAGGER_OFFSETS = [0, -10, 10, -5, 5];

export type LiveLaneStore = {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => readonly ScenePacket[];
  push: (eventKey: string, label: string, tone: PacketTone) => void;
  /** Advance deduplication watermark without enqueueing a visual packet (used while paused). */
  observe: (eventKey: string) => void;
  clear: (resetLastKey?: boolean) => void;
  dispose: () => void;
};

export function createLiveLaneStore(
  maxPackets = DEFAULT_MAX_PACKETS,
  ttlMs = DEFAULT_TTL_MS,
): LiveLaneStore {
  let packets: ScenePacket[] = [];
  let lastEventKey: string | null = null;
  let staggerCounter = 0;
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const listeners = new Set<() => void>();

  function emit() {
    for (const listener of listeners) {
      listener();
    }
  }

  function removePacket(id: string) {
    const timer = timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(id);
    }
    const next = packets.filter((item) => item.id !== id);
    if (next.length !== packets.length) {
      packets = next;
      emit();
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    getSnapshot() {
      return packets;
    },

    push(eventKey, label, tone) {
      // Never replay an already observed event (protects against locale/theme/StrictMode re-renders).
      if (eventKey === lastEventKey) return;
      lastEventKey = eventKey;

      const offsetY = STAGGER_OFFSETS[staggerCounter % STAGGER_OFFSETS.length];
      staggerCounter += 1;

      const nextPacket: ScenePacket = {
        id: eventKey,
        label,
        tone,
        offsetY,
      };

      const nextList = [...packets, nextPacket];
      while (nextList.length > maxPackets) {
        const dropped = nextList.shift();
        if (dropped) {
          const existingTimer = timers.get(dropped.id);
          if (existingTimer !== undefined) {
            clearTimeout(existingTimer);
            timers.delete(dropped.id);
          }
        }
      }

      packets = nextList;
      emit();

      const timer = setTimeout(() => {
        removePacket(eventKey);
      }, ttlMs);
      timers.set(eventKey, timer);
    },

    observe(eventKey) {
      lastEventKey = eventKey;
    },

    clear(resetLastKey = false) {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
      if (resetLastKey) {
        lastEventKey = null;
      }
      if (packets.length > 0) {
        packets = [];
        emit();
      }
    },

    dispose() {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
      // Do not clear `listeners`: React's useSyncExternalStore manages subscribe/unsubscribe,
      // and StrictMode effect double-invocation would otherwise drop the live subscription.
      if (packets.length > 0) {
        packets = [];
      }
    },
  };
}

export function useLiveLane({
  eventKey,
  label,
  tone,
  enabled,
  paused = false,
  resetScope,
}: {
  eventKey: string | null;
  label: string;
  tone: PacketTone;
  enabled: boolean;
  paused?: boolean;
  resetScope?: string | null;
}): readonly ScenePacket[] {
  const [store] = useState<LiveLaneStore>(() => createLiveLaneStore());

  const packets = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );

  // Reset queue when stream/session/transfer scope changes or ends.
  useEffect(() => {
    store.clear(true);
  }, [store, resetScope]);

  // Pause clears active flight visuals without losing event tracking (no burst on resume).
  useEffect(() => {
    if (!enabled || paused) {
      store.clear(false);
    }
  }, [store, enabled, paused]);

  // Push strictly when a brand-new real eventKey arrives.
  // While paused, advance the watermark via observe() so Resume never replays stale events.
  useEffect(() => {
    if (!enabled || !eventKey) return;
    if (paused) {
      store.observe(eventKey);
      return;
    }
    store.push(eventKey, label, tone);
  }, [store, enabled, paused, eventKey, label, tone]);

  useEffect(() => {
    return () => {
      store.dispose();
    };
  }, [store]);

  return packets;
}
