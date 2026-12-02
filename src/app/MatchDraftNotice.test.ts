import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { LocaleContext } from "../i18n";
import { MatchDraftNotice } from "./MatchDraftNotice";
import type { MatchDraft } from "./match-drafts";

function fixture(): MatchDraft {
  return {
    source: "previous-match-state",
    revision: 4,
    names: ["North <club>", "شیراز"],
    entrantIds: ["north", "south"],
    metricDefinitions: [],
    values: {
      kind: "standard",
      scores: [0, 0],
      outcome: "forfeit",
      winner: "south",
      sets: "",
      notes: "Private draft <note>",
      referee: "Referee",
      recordFairPlay: true,
      fairPlay: [3, 0],
      metrics: {},
    },
  };
}

describe("changed-match draft review", () => {
  it.each(["en", "fa"] as const)(
    "shows the original ruling, entrant penalties and private notes in %s before discard",
    (locale) => {
      const draft = fixture();
      const html = renderToStaticMarkup(
        createElement(
          LocaleContext.Provider,
          { value: locale },
          createElement(MatchDraftNotice, {
            restored: false,
            conflict: draft,
            onDiscard: () => {},
          }),
        ),
      );
      expect(html).toContain(locale === "en" ? "Forfeit" : "انصراف");
      expect(html).toContain(
        locale === "en" ? "Fair-play penalties" : "جریمه بازی جوانمردانه",
      );
      expect(html).toContain(
        `<dt><bdi>North &lt;club&gt;</bdi></dt><dd>${new Intl.NumberFormat(locale).format(3)}</dd>`,
      );
      expect(html).toContain(
        `<dt><bdi>شیراز</bdi></dt><dd>${new Intl.NumberFormat(locale).format(0)}</dd>`,
      );
      expect(html).toContain("Private draft &lt;note&gt;");
      expect(html).not.toContain("<note>");
      expect(draft.values).toMatchObject({
        outcome: "forfeit",
        fairPlay: [3, 0],
      });
    },
  );

  it("does not present unselected fair-play values as recorded penalties", () => {
    const draft = fixture();
    if (draft.values.kind === "standard") draft.values.recordFairPlay = false;
    const html = renderToStaticMarkup(
      createElement(MatchDraftNotice, {
        restored: false,
        conflict: draft,
        onDiscard: () => {},
      }),
    );
    expect(html).not.toContain("match-draft-fair-play");
  });
});
