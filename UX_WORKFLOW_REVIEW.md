# Organizer workflow review, December 2026

This pass follows the existing interface audit. It changes the organizer's daily
workflow without changing competition algorithms or the tournament schema.

| Audit item | Delivered behavior |
| --- | --- |
| 1. Protect unfinished input | Creation leave warning and optional per-tab recovery; in-memory match drafts with explicit keep/discard and stale-source review. |
| 2. Save and continue | Save and next waits for confirmed persistence, retains failed input, and follows the current filters and ordering. |
| 3. Reduce workspace navigation | Five common shortcuts, all sections in a grouped native selector, and a compact mobile header. |
| 4. Make backup reminders actionable | Direct saved-document backup from reminders and Storage health, history option, encrypted protected backups. |
| 5. Review language quality | Selected sports terminology corrected in the new messages. Full native-speaking human proofreading remains outstanding. |
| 6. Localize quantities | Intl number/unit formatting for day/minute intervals, storage/transfer sizes and advisor decimals. |
| 7. Remember workspace context | Bounded standard-mode section and filter preferences; protected workspaces omit and purge persistent view state. |
| 8. Bring format advice into creation | Suggestions based on field size, match duration and resources, using the existing advisor. |
| 9. Clarify set entry | Labeled participant/set rows with add/remove and optional paste. |
| 10. Find scheduled matches | Court, referee, date/time filters and round/schedule ordering, with tournament-timezone labels. |
| 11. Organize advanced draw settings | Separate expandable settings groups, enabled-setting summary, and stable open state while editing. |
| 12. Choose the recipient's old copy | Local file inspection validates identity, revision, hash and privacy before creating an update. Manual revision entry remains available. |
| 13. Translate practical help | In-app result correction and backup recovery steps; the full guide link identifies its English language. |
| 14. Check real organizer use | Browser task regressions are supplied. Observed sessions with real organizers have not been conducted in this pass. |
| 15. Check assistive and physical devices | Browser keyboard, accessibility-tree and responsive checks are repeatable. Human screen-reader speech and physical-device/font reviews remain external checks. |

## Safety decisions

Match drafts are deliberately separate from saved scores. They cannot appear in
spectator projections, exported tournament data or revision history until saved.
Protected drafts never enter session/local storage. A failed database write must
leave the score editor open; a successful write followed by a library-refresh
failure must not encourage the user to submit the same result twice.

The recipient-copy picker rejects a public/private mismatch rather than guessing
what the other person imported. A missing retained base requires a full snapshot.
Changing the manual revision invalidates any file inspection still in progress.

## Focused human review still needed

Use a disposable browser profile and fictional participant names. Ask an organizer
to create an eight-team event, find a court's next match, enter two results,
correct one, download a backup and prepare an update for a previous copy. Do not
explain the controls first. Record where the organizer pauses, returns to another
screen or asks for help, and whether the final saved results are correct.

Repeat the tasks with a native speaker of each release language. Review sports
terms in their actual screens, especially match, draw, set, seed, court and BYE.
Confirm singular/plural intervals and mixed-script names. Language coverage tests
cannot judge every sentence's naturalness.

With a screen-reader user, check field labels, set-score row context, pending-save
announcements, draft warnings and returned focus. Repeat on the intended phone or
projector, including installed offline use and the chosen script's glyphs. Report
the browser, operating system and assistive software with each finding. These are
future human checks, not tests claimed as completed by this release.

Actual automated and browser results are recorded in [RELEASE_STATUS.md](RELEASE_STATUS.md).
