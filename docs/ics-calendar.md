# How the ICS calendar reader worked (removed in 4.1.0)

Up to 4.0.0 the phone side read calendars from private ICS links. 4.1.0
replaced it with the Pebble app's calendar plugin (`Pebble.subscribeToSource`,
category `calendar`, item `event`). The old code is in git: commit `aa8ad00`
(`src/pkjs/ics.js`, `src/pkjs/calendar.js`, `tools/test_ics.js`,
`tools/test_calendar.js`). Restore it with
`git show aa8ad00:src/pkjs/ics.js > src/pkjs/ics.js` and the same for the others.

## Settings

- Three calendar rows. Each row had a source (calendar link or next alarm),
  an ICS link (`SETTING_CALENDAR_ICS_URL`, `_2`, `_3`), a colour and a place
  (on, above or below the daylight track).
- The links were secrets. They were masked in diagnostics (`net.maskUrl`) and
  cached by a hash of the URL, never the URL itself.

## Fetching (`calendar.js`)

1. `webcal://` and `http://` links were fetched over `https://`. If https
   failed for a link that was `http://`, plain http was tried once (some
   phones block plain http).
2. Direct fetch only, no proxies (the link is a secret). Two retries, 2 s
   apart (`net.retryXhr`).
3. A response had to contain `BEGIN:VCALENDAR` and be under 2 MiB.
4. Each calendar had its own cache (`cached_cal_events_<hash>`). A failing link
   fell back to its own last good events and did not drop the others.
5. Events were merged, then the nearest 32 (`MAX_TIMELINE_EVENTS`) were kept:
   timed events closest to now first, then all-day ones, sorted by start.
6. The window was the timeline range: the forecast hours ahead and a quarter
   of that in the past (48 h + 12 h with wrist-flick range cycling).

## Parsing (`ics.js`, RFC 5545)

- Line unfolding; quote-aware property parsing (`TZID="(UTC+01:00) Amsterdam"`).
- Time zones: VTIMEZONE blocks with real yearly transition dates (BYMONTH with
  BYDAY like `-1SU` / `2SU`, or BYMONTHDAY), or the phone's own zone when the
  TZID matched it, or `Intl` when available. Wall times were handled as
  "pseudo-UTC" seconds (`Date.UTC` of the local fields) and converted at the end.
- Recurrence: DAILY, WEEKLY, MONTHLY, YEARLY with INTERVAL, COUNT, UNTIL,
  BYDAY (with ordinals), BYMONTHDAY, BYMONTH, BYSETPOS; EXDATE, RECURRENCE-ID
  overrides and STATUS:CANCELLED. Calendar-date arithmetic on wall time (DST
  safe), jumping straight to the window instead of iterating from the series
  start.
- Limits: 2000 VEVENTs per feed, 50 000 recurrence steps per parse.
- All-day events (DATE values) were flagged `allDay` and sorted after timed ones.

## What went to the watch

`TIMELINE_EVENT_STARTS` / `_ENDS` (u32 LE each), `TIMELINE_EVENT_COLORS` and
`TIMELINE_EVENT_PLACES` (one byte each), in the weather message. The watch side
is unchanged in 4.1.0: the plugin events use the same keys.
