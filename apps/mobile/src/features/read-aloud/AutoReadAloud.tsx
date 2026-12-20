import { useAtomValue } from "@effect/atom-react";
import { createAutoReadAloud, finishedReplies } from "@t3tools/client-runtime/read-aloud-auto";
import type { ThreadFeedEntry } from "@t3tools/client-runtime/work-log/thread-feed";
import { AsyncResult } from "effect/reactivity";
import { useEffect } from "react";

import { mobilePreferencesAtom, saveMobilePreferences } from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";
import { readAloudController } from "./playback";
import { useReadAloudSettings } from "./useReadAloudSettings";

// The app has one Read Aloud player, so one auto-reader follows the open thread.
const autoReadAloud = createAutoReadAloud(readAloudController);

/** Stops the reply being read when the user sends; reading picks up with the next reply. */
export const skipAutoReadAloudReply = autoReadAloud.skip;

/** Whether auto-read is on, and a setter that saves it. */
export function useAutoReadAloud() {
  const preferences = useAtomValue(mobilePreferencesAtom);
  const save = useAtomCommand(saveMobilePreferences, { reportFailure: false });
  const enabled = AsyncResult.isSuccess(preferences) && preferences.value.autoReadAloud === true;
  const setEnabled = (next: boolean) => {
    if (!next) readAloudController.stop();
    void save({ autoReadAloud: next });
  };
  return { enabled, setEnabled } as const;
}

/** Feeds the thread's finished replies to auto-read while it is on. */
export function AutoReadAloud(props: {
  readonly environmentId: string;
  readonly threadId: string;
  readonly feed: ReadonlyArray<ThreadFeedEntry>;
}) {
  const { enabled } = useAutoReadAloud();
  const settings = useReadAloudSettings();
  const { environmentId, threadId, feed } = props;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Feeds the Read Aloud player, which lives outside React, the thread's finished replies.
  useEffect(() => {
    const threadKey = `${environmentId}:${threadId}`;
    const messages = feed.flatMap((entry) => (entry.type === "message" ? [entry.message] : []));
    autoReadAloud.update(
      threadKey,
      finishedReplies(`${threadKey}:`, messages),
      enabled ? settings : null,
    );
  }, [environmentId, threadId, feed, enabled, settings]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Stops following replies when the thread screen unmounts.
  useEffect(() => () => autoReadAloud.update(null, [], null), []);
  return null;
}
