## Carbon Weather 1.0.0

First release of Carbon Weather by PET Projects, a fork of Carbon Ion 4.0.0 by Nils Reich. It has its own app ID, so it installs next to Carbon Ion. Changes compared with Carbon Ion 4.0.0:

**Defaults**
- Theme: Auto (light from sunrise to sunset).
- Disconnect alert: off.
- Steps: a Show steps toggle (was an Off/On list).

## Watchface (Pebble Time 2)

**Weather line above the clock**
- Shows, in order of priority: precipitation now ("Rain for 2h"), precipitation coming ("Rain in 3h", "Rain tomorrow"), strong wind ("7 Bft in 3h"), a big temperature change ("30°C tomorrow" when tomorrow's high is at least 7 °C above or below today's), or "Dry for 7d".
- After a separator, a calendar icon and the time to the next event ("3h"), if an event starts within 12 hours.

**Line below the clock**
- Date on the left ("Mon 15" by default), steps in the middle, last night's sleep on the right.

**New meteogram**
- The temperature line is Sunset Orange and the feels-like line is dashed. There is no temperature infill.
- The chance of precipitation is drawn as a line over a solid fill.
- Night is cross-hatched. Hour labels are shown every 3 hours (setting: Show hours). The now line is 1 px wide, and the past is one shade dimmer.
- Rain bars: the height shows the amount, and the colour shows the chance in 3 tiers (new default "Amount + colour probability").

**Wind in Beaufort**
- New setting: Strong wind Off / 5 / 6 / 7 / 8 Bft (default 6), based on sustained wind.
- The wind row shows the Beaufort number: yellow, Melon above 7 Bft.
- The weather line drops the word when space is short ("Rain in 3h" -> [drops] "in 3h") before it drops the calendar part.
- Hours with both snow and strong wind show the wind, not the snowflake. The rain bars already show the snow.

**Theme: Auto**
- Light from sunrise to sunset, dark at night. Dark when there is no weather data.

**Other**
- Day/night bar: noon is a yellow sun with rays (light theme: Windsor Tan rim and rays around a Chrome Yellow core), midnight a crescent moon. New setting **Moon at midnight**: Crescent (default) or Current moon phase.
- Range labels show hours ahead and past: 12h·2h, 18h·2h, 24h·3h, 36h·5h, 48h·6h.
- Quiet Time icon: outlined speaker with an X.
- No dark reds on the dark theme: the missing-data line, battery markers at 5 and 0 %, the needle on other models and red calendar markers now use Sunset Orange or Melon.

## Watchface (Pebble Round 2)

- The weather line replaces the city and condition icon above the clock. When it would run into the curved strips, the word goes first ("[snow] in 6h", "[bolt] for 1h"), then the calendar part.
- Steps sit left of the clock and sleep right of it, each as an icon above the number. The Bluetooth and Quiet Time badges take the left side when they show, hiding steps.
- The bottom chart matches Pebble Time 2: no fill, Sunset Orange temperature line, dashed feels-like line, chance of precipitation as a line over a fill, night hatch, hour labels every 3 h (upright, along the outer edge), dimmed past. The top strips get the night hatch and dimmed past too.
- Hours with both snow and strong wind show the wind, as on Pebble Time 2.
- The rest of the round face is unchanged.

## Phone and settings

- Calendar events come from the Pebble app's calendar source (plugin `calendar/event`). On older Pebble apps no events are shown. The ICS URL option was removed. See `docs/ics-calendar.md` for how it worked and how to restore it.
- Calendar settings: a "Show calendar events" toggle, then up to 3 calendars by name, each with its own colour and position (Calendar 2 and 3 appear once the one above has a name). No names: every calendar. A row with a blank name after the named ones takes every other calendar, with that row's own colour and position. Position "Hidden" drops a row's calendars. All-day events are skipped. Older row settings are converted on first run.
- All-day events are skipped: they drew as a block over the whole day and showed as the "next event" at midnight.
- The next alarm is its own toggle (Alarm section) with colour and position, independent of calendar events. It shows the watch's own next alarm (built-in Alarms app).
- The Android companion app is gone, and with it the phone alarm on the date line and the "exchange messages with the companion app" permission.
- Clock settings "Round the clock" (nearest 5, 10 or 15 min: with 5, 10:41 shows 10:40 and 10:43 shows 10:45) and "Don't be late" (+10 or +20 min). Both on: added first, then rounded. Only the big clock and its date change (the date turns over when the clock passes midnight); the chart, events and weather keep the real time.
- Settings page: shorter descriptions, none where the label says it all, and bullets for options with several cases. The header credits Nils Reichhard (Carbon Ion) and Cory Hughart (Carbon).
- Refresh every 2 or 3 hours, besides 15, 30 and 60 min.
- Wrist flick "Cycle range": tick which ranges the flick steps through (the Range setting is always included; fewer than 2 ticked = all).
- Backup panel in the settings (collapsed, above Save): copy all settings as text (API keys left out) and paste them back later (Apply, then Save).
- City name: no more lookup on every refresh, and the "Detect city name" / "City text" settings are gone. Instead, "Welcome to a new city" (on by default): after a move of 25 km or more the date line shows "Welcome to Berlin" for an hour, so you know the weather is for where you are. The name is asked from BigDataCloud only after such a move (permissions: api.bigdatacloud.net and api-bdc.io, which it redirects to).
- "Disconnect alert" is now "Disconnect icon", with a description: a silent Bluetooth badge left of the clock, no vibration.
- Sleep shows the watch's own daily sleep total, the number the Health app shows (the night is booked on the day you wake up; 0 after midnight until you sleep). It used a partial-day estimate that could show 12 h, then 2 h 49 min, after a 9 h 49 min night.
- Pebble Time 2: the date / steps / sleep line sits centred between the clock and the chart (9 px each side; it was 3 px under the clock).
- The 7-day outlook uses Open-Meteo daily data when the chosen provider has no daily forecast.
- Every provider now sends sustained wind.

## Technical

- Launcher icon (`resources/images/menu_icon.png`, 25 x 25): a sun, a temperature wave and three rain bars on a white rounded tile, instead of the default clock.

- New AppMessage keys 10098–10114 (SETTING_WIND_BFT, WEATHER_WIND_BFT, WEATHER_OUTLOOK, SETTING_SHOW_HOURS, SETTING_SHOW_SLEEP, SETTING_CALENDAR_NAME_1..3, SETTING_MOON_PHASE; phone-only SETTING_CALENDAR_SHOW, SETTING_CALENDAR_OTHER, SETTING_ALARM_SHOW, SETTING_ALARM_COLOR, SETTING_ALARM_PLACE) 10112 SETTING_FLICK_RANGES, 10113 WELCOME_UNTIL (u32 epoch s), 10114 SETTING_WELCOME (phone-only), 10115 SETTING_CLOCK_ROUND (0/5/10/15), 10116 SETTING_CLOCK_AHEAD (0/10/20; settings fields clock_round, clock_ahead appended) (bits 0-4 = 12/18/24/36/48 h; settings field flick_ranges appended). SETTING_CALENDAR_SOURCE_1..3 are only read for migration. Event colour 16 = grey (other calendars).
- WEATHER_OUTLOOK is 12 bytes: type, kind, bft, days, start (u32 LE), end (u32 LE). Type 5 (temperature change): kind = tomorrow's high as int8 in the user's unit, days = 1 for °F.
- Weather persist version 8. New persist key 13: welcome end time.
- `DEMO_WELCOME=Berlin` shows the welcome in demo builds.
- AppMessage keys PHONE_ALARM_TIME (10095) and SETTING_PHONE_ALARM (10096) removed; the settings field and storage key stay reserved.
- Manifest permissions: Location, Calendar, Internet (weather provider domains only).
- Demo scenarios now mark only their 36 filled hours as valid, which removes the spike at the right edge of the chart. `DEMO_DARK=1` builds a demo in the dark theme.
