import { createAutoReadAloud, finishedReplies } from "@t3tools/client-runtime/read-aloud-auto";
import { useGT } from "gt-react";
import { Volume2Icon, VolumeXIcon } from "lucide-react";
import { useEffect } from "react";

import { updateClientSettings, useClientSettings } from "../../hooks/useSettings";
import type { TimelineEntry } from "../../session-logic";
import { readAloudController } from "../../speech/readAloud";
import { Toggle } from "../ui/toggle";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../ui/tooltip";

// The window has one Read Aloud player, so one auto-reader follows the main thread view.
const autoReadAloud = createAutoReadAloud(readAloudController);

/** Stops the reply being read when the user sends; reading picks up with the next reply. */
export const skipAutoReadAloudReply = autoReadAloud.skip;

/** Feeds the open thread's finished replies to auto-read while it is on. */
export function AutoReadAloud(props: {
  readonly threadKey: string;
  readonly entries: ReadonlyArray<TimelineEntry>;
}) {
  const enabled = useClientSettings((settings) => settings.autoReadAloud);
  const settings = useClientSettings((settings) => settings.readAloud);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Feeds the Read Aloud player, which lives outside React, the thread's finished replies.
  useEffect(() => {
    autoReadAloud.update(
      props.threadKey,
      finishedReplies(
        `${props.threadKey}:`,
        props.entries.flatMap((entry) => (entry.kind === "message" ? [entry.message] : [])),
      ),
      enabled ? settings : null,
    );
  }, [props.threadKey, props.entries, enabled, settings]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Stops following replies when the thread view unmounts.
  useEffect(() => () => autoReadAloud.update(null, [], null), []);
  return null;
}

/** Header toggle that reads each new reply aloud as it finishes. */
export function AutoReadAloudToggle() {
  const gt = useGT();
  const enabled = useClientSettings((settings) => settings.autoReadAloud);
  const label = enabled ? gt`Stop reading new replies aloud` : gt`Read new replies aloud`;
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="flex shrink-0 [-webkit-app-region:no-drag]" />}>
        <Toggle
          className="shrink-0"
          pressed={enabled}
          onPressedChange={(pressed) => {
            if (!pressed) readAloudController.stop();
            void updateClientSettings({ autoReadAloud: pressed });
          }}
          aria-label={label}
          variant="ghost"
          size="sm"
        >
          {enabled ? <Volume2Icon className="size-4" /> : <VolumeXIcon className="size-4" />}
        </Toggle>
      </TooltipTrigger>
      <TooltipPopup side="bottom">{label}</TooltipPopup>
    </Tooltip>
  );
}
