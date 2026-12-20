import type { ReadAloudSettings } from "@t3tools/contracts";
import type { createReadAloudController } from "./readAloud.ts";

/** A finished assistant reply, with the id its read-aloud button uses. */
export type AutoReadReply = { readonly id: string; readonly markdown: string };

/** The parts of a read-aloud controller that auto-read drives. */
export type AutoReadPlayer = Pick<
  ReturnType<typeof createReadAloudController>,
  "getSnapshot" | "subscribe" | "start" | "stop"
>;

/**
 * Reads the open thread's replies aloud as they finish, while auto-read is on. Turning it on or
 * opening a thread reads the latest reply; after that each new reply is read once the one before
 * it ends. A reply that finishes while another is read waits, and only the newest one waits.
 */
export function createAutoReadAloud(player: AutoReadPlayer) {
  let thread: string | null = null;
  let heard = new Set<string>();
  let waiting: AutoReadReply | null = null;
  let settings: ReadAloudSettings | null = null;
  const readWaiting = () => {
    if (!waiting || !settings || player.getSnapshot().status !== "idle") return;
    const reply = waiting;
    waiting = null;
    void player.start(reply.id, reply.markdown, settings);
  };
  const unsubscribe = player.subscribe(readWaiting);
  return {
    /**
     * Takes the thread's finished replies, oldest first. Null `settings` turns auto-read off, and
     * a provider that is off reads with the system voice.
     */
    update(
      threadKey: string | null,
      replies: ReadonlyArray<AutoReadReply>,
      next: ReadAloudSettings | null,
    ) {
      if (next === null || threadKey === null) {
        thread = null;
        waiting = null;
        settings = null;
        return;
      }
      settings = next.provider === "off" ? { ...next, provider: "system" } : next;
      if (threadKey !== thread) {
        thread = threadKey;
        heard = new Set();
      }
      // Only a new latest reply is read, so loading earlier history reads nothing.
      const latest = replies.at(-1);
      if (latest && !heard.has(latest.id)) waiting = latest;
      for (const reply of replies) heard.add(reply.id);
      readWaiting();
    },
    /** Sending a message stops the reply being read; reading picks up with the next reply. */
    skip() {
      if (thread === null) return;
      waiting = null;
      player.stop();
    },
    dispose: unsubscribe,
  };
}

/**
 * The finished assistant replies among a thread's messages, oldest first. Ids are `idPrefix`
 * plus the message id, the id the reply's Read aloud button uses, so the button shows the reading.
 */
export function finishedReplies(
  idPrefix: string,
  messages: Iterable<{
    readonly id: string;
    readonly role: string;
    readonly streaming: boolean;
    readonly text: string;
  }>,
): AutoReadReply[] {
  const replies: AutoReadReply[] = [];
  for (const message of messages) {
    if (message.role !== "assistant" || message.streaming || !message.text.trim()) continue;
    replies.push({ id: `${idPrefix}${message.id}`, markdown: message.text });
  }
  return replies;
}
