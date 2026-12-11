/**
 * Line above the clock (4.1.0): words the phone's outlook relative to now.
 * Pure C (time.h, stdio.h only) so tools/test_outlook.c compiles it on the host.
 *
 *   precipitation now:   "Rain for 4h", "Snow for 45m", "Rain until tomorrow", "Rain for 3d"
 *   precipitation next:  "Drizzle in 4h", "Rain tomorrow", "Rain in 2d"
 *   wind (no rain 7 d):  "8 Bft tomorrow", "7 Bft in 3h", "7 Bft now"
 *   big change tomorrow: "30°C tomorrow", "0°C tomorrow"
 *   nothing:             "Dry for 7d"
 * Thunderstorms show the bolt alone, so their text has no word: "In 4h",
 * "Tomorrow", "For 3h". Relative times: minutes under an hour, hours under
 * 12 h or on the same day, then "tomorrow", then whole calendar days.
 *
 * @license GPL-3.0-or-later
 */
#pragma once
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>
#include <time.h>

/* Kinds and types: see WeatherOutlook in weather.h (kept in step). */
enum { OL_NONE = 0, OL_PRECIP_NOW = 1, OL_PRECIP_NEXT = 2, OL_WIND = 3, OL_DRY = 4, OL_TEMP = 5 };
enum { OL_DRIZZLE = 0, OL_RAIN = 1, OL_SNOW = 2, OL_SLEET = 3, OL_HAIL = 4, OL_STORM = 5 };

/* Local calendar day number (days since 1970-01-01 in local time). */
static inline long outlook_day(time_t t) {
	struct tm tmv = *localtime(&t);
	long y = tmv.tm_year + 1900, m = tmv.tm_mon + 1, d = tmv.tm_mday;
	/* days from civil (H. Hinnant) */
	y -= m <= 2;
	long era = (y >= 0 ? y : y - 399) / 400;
	long yoe = y - era * 400;
	long doy = (153 * (m + (m > 2 ? -3 : 9)) + 2) / 5 + d - 1;
	long doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
	return era * 146097 + doe - 719468;
}

/* "45m", "4h", "tomorrow", "3d" for a time ahead of now (d > 0). */
static inline void outlook_rel(char *out, size_t n, time_t t, time_t now) {
	long d = (long)(t - now);
	if (d < 3600) {
		long m = (d + 59) / 60;
		snprintf(out, n, "%ldm", m < 1 ? 1 : m);
		return;
	}
	long dd = outlook_day(t) - outlook_day(now);
	if (d < 12 * 3600 || dd <= 0) {
		snprintf(out, n, "%ldh", (d + 1800) / 3600);
		return;
	}
	if (dd == 1)
		snprintf(out, n, "tomorrow");
	else
		snprintf(out, n, "%ldd", dd);
}

static inline const char *outlook_word(uint8_t kind) {
	switch (kind) {
	case OL_DRIZZLE: return "Drizzle";
	case OL_SNOW: return "Snow";
	case OL_SLEET: return "Sleet";
	case OL_HAIL: return "Hail";
	case OL_STORM: return ""; /* the bolt says it */
	default: return "Rain";
	}
}

static inline void outlook_cap(char *s) {
	if (s[0] >= 'a' && s[0] <= 'z')
		s[0] = (char)(s[0] - 'a' + 'A');
}

/* Writes the text (empty when there is nothing to say, e.g. the episode is
 * over and no newer forecast came). Returns the type to draw the icon for:
 * OL_PRECIP_* (icon by kind), OL_WIND (wind icon), OL_DRY (no icon), OL_NONE. */
static inline int outlook_format(uint8_t type, uint8_t kind, uint8_t bft, uint8_t days,
                                 uint32_t start, uint32_t end, time_t now, char *out, size_t n) {
	char rel[16];
	out[0] = '\0';
	bool started = (time_t)start <= now;
	bool over = end != 0 && (time_t)end <= now;
	switch (type) {
	case OL_PRECIP_NOW:
	case OL_PRECIP_NEXT: {
		if (over)
			return OL_NONE;
		const char *w = outlook_word(kind);
		const char *sp = w[0] ? " " : "";
		if (started) {
			long rem = (long)((time_t)end - now);
			long dd = outlook_day((time_t)end - 1) - outlook_day(now);
			if (end == 0)
				snprintf(out, n, "%s%snow", w, sp);
			else if (rem < 3600)
				snprintf(out, n, "%s%sfor %ldm", w, sp, (rem + 59) / 60 < 1 ? 1 : (rem + 59) / 60);
			else if (rem < 12 * 3600 || dd <= 0)
				snprintf(out, n, "%s%sfor %ldh", w, sp, (rem + 1800) / 3600);
			else if (dd == 1)
				snprintf(out, n, "%s%suntil tomorrow", w, sp);
			else
				snprintf(out, n, "%s%sfor %ldd", w, sp, dd);
		} else {
			outlook_rel(rel, sizeof(rel), (time_t)start, now);
			if (strcmp(rel, "tomorrow") == 0)
				snprintf(out, n, "%s%stomorrow", w, sp);
			else
				snprintf(out, n, "%s%sin %s", w, sp, rel);
		}
		outlook_cap(out);
		return OL_PRECIP_NOW;
	}
	case OL_WIND:
		if (over)
			return OL_NONE;
		if (started) {
			snprintf(out, n, "%d Bft now", bft);
		} else {
			outlook_rel(rel, sizeof(rel), (time_t)start, now);
			if (strcmp(rel, "tomorrow") == 0)
				snprintf(out, n, "%d Bft tomorrow", bft);
			else
				snprintf(out, n, "%d Bft in %s", bft, rel);
		}
		return OL_WIND;
	case OL_DRY:
		snprintf(out, n, "Dry for %dd", days ? days : 7);
		return OL_DRY;
	case OL_TEMP:
		/* Only before tomorrow starts; afterwards a fresh fetch decides. */
		if ((time_t)start <= now)
			return OL_NONE;
		snprintf(out, n, "%d\xc2\xb0%c tomorrow", (int)(int8_t)kind, days ? 'F' : 'C');
		return OL_TEMP;
	default:
		return OL_NONE;
	}
}

/* Steps under the clock: 450, 1k, 1.1k ... 9.9k (floored to 0.1k), 10k, 12k. */
static inline void outlook_steps(char *out, size_t n, int steps) {
	if (steps < 0)
		steps = 0;
	if (steps < 1000)
		snprintf(out, n, "%d", steps);
	else if (steps < 10000) {
		int tenths = steps / 100; /* 1.08k -> 10 */
		if (tenths % 10 == 0)
			snprintf(out, n, "%dk", tenths / 10);
		else
			snprintf(out, n, "%d.%dk", tenths / 10, tenths % 10);
	} else
		snprintf(out, n, "%dk", steps / 1000 > 999 ? 999 : steps / 1000);
}

/* Sleep: "9h33". */
static inline void outlook_sleep(char *out, size_t n, int secs) {
	int m = secs / 60;
	snprintf(out, n, "%dh%02d", m / 60, m % 60);
}
