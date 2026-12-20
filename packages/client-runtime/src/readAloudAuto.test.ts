import { expect, it } from "vite-plus/test";
import { DEFAULT_READ_ALOUD_SETTINGS, type ReadAloudSettings } from "@t3tools/contracts";
import type { ReadAloudState } from "./readAloud.ts";
import { createAutoReadAloud, finishedReplies, type AutoReadPlayer } from "./readAloudAuto.ts";

/** A player that reads until `finish` is called, recording what it was asked to read. */
function fakePlayer() {
  let state: ReadAloudState = { id: null, status: "idle" };
  const listeners = new Set<() => void>();
  const read: Array<{ id: string; provider: ReadAloudSettings["provider"] }> = [];
  const publish = (next: ReadAloudState) => {
    state = next;
    for (const listener of listeners) listener();
  };
  const player: AutoReadPlayer = {
    getSnapshot: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start: async (id, _markdown, settings) => {
      read.push({ id, provider: settings.provider });
      publish({ id, status: "playing" });
    },
    stop: () => publish({ id: null, status: "idle" }),
  };
  return { player, read, finish: () => publish({ id: null, status: "idle" }) };
}

const settings = { ...DEFAULT_READ_ALOUD_SETTINGS, provider: "elevenlabs" as const };
const reply = (id: string) => ({ id, markdown: `Reply ${id}` });

it("reads the latest reply when turned on, then each new reply after the one before ends", () => {
  const { player, read, finish } = fakePlayer();
  const auto = createAutoReadAloud(player);
  auto.update("thread", [reply("a"), reply("b")], settings);
  expect(read.map((entry) => entry.id)).toEqual(["b"]);

  auto.update("thread", [reply("a"), reply("b"), reply("c")], settings);
  expect(read.map((entry) => entry.id)).toEqual(["b"]);
  finish();
  expect(read.map((entry) => entry.id)).toEqual(["b", "c"]);

  finish();
  auto.update("thread", [reply("older"), reply("a"), reply("b"), reply("c")], settings);
  expect(read.map((entry) => entry.id)).toEqual(["b", "c"]);
});

it("skips the reply being read on send and reads nothing while off", () => {
  const { player, read } = fakePlayer();
  const auto = createAutoReadAloud(player);
  auto.update("thread", [reply("a")], settings);
  auto.skip();
  expect(player.getSnapshot().status).toBe("idle");
  auto.update("thread", [reply("a"), reply("b")], null);
  auto.update("other", [reply("x")], null);
  expect(read.map((entry) => entry.id)).toEqual(["a"]);

  auto.update("other", [reply("x")], { ...settings, provider: "off" });
  expect(read).toEqual([
    { id: "a", provider: "elevenlabs" },
    { id: "x", provider: "system" },
  ]);
});

it("keeps only finished, non-empty assistant replies, with the button's ids", () => {
  const message = (id: string, role: string, text: string, streaming = false) => ({
    id,
    role,
    text,
    streaming,
  });
  expect(
    finishedReplies("env:thread:", [
      message("1", "user", "Question"),
      message("2", "assistant", "Answer"),
      message("3", "assistant", "  "),
      message("4", "assistant", "Still writing", true),
    ]),
  ).toEqual([{ id: "env:thread:2", markdown: "Answer" }]);
});
