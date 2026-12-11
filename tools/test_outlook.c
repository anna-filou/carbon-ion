/* Host test for src/c/modules/outlook.h: cc -o /tmp/to tools/test_outlook.c && TZ=Europe/Zurich /tmp/to */
#include "../src/c/modules/outlook.h"
#include <stdlib.h>
static int fails;
static void eq(const char *got, const char *want, const char *what) {
	if (strcmp(got, want)) { printf("FAIL %s: got '%s' want '%s'\n", what, got, want); fails++; }
}
int main(void) {
	setenv("TZ", "Europe/Zurich", 1); tzset();
	struct tm t0 = {0}; t0.tm_year = 126; t0.tm_mon = 11; t0.tm_mday = 9; t0.tm_hour = 13; t0.tm_min = 14; t0.tm_isdst = -1;
	time_t now = mktime(&t0); /* Wed 9 Dec 2026 13:14 */
	char b[48];
	outlook_format(OL_PRECIP_NEXT, OL_DRIZZLE, 0, 0, now + 4 * 3600, now + 9 * 3600, now, b, sizeof b); eq(b, "Drizzle in 4h", "next 4h");
	outlook_format(OL_PRECIP_NEXT, OL_RAIN, 0, 0, now + 20 * 60, now + 3600, now, b, sizeof b); eq(b, "Rain in 20m", "next 20m");
	outlook_format(OL_PRECIP_NEXT, OL_STORM, 0, 0, now + 22 * 3600, now + 25 * 3600, now, b, sizeof b); eq(b, "Tomorrow", "storm tomorrow");
	outlook_format(OL_PRECIP_NEXT, OL_RAIN, 0, 0, now + 50 * 3600, now + 55 * 3600, now, b, sizeof b); eq(b, "Rain in 2d", "rain 2d");
	outlook_format(OL_PRECIP_NEXT, OL_SNOW, 0, 0, now + 5 * 3600, now + 15 * 3600, now, b, sizeof b); eq(b, "Snow in 5h", "snow 5h");
	outlook_format(OL_PRECIP_NOW, OL_RAIN, 0, 0, now - 3600, now + 4 * 3600, now, b, sizeof b); eq(b, "Rain for 4h", "rain for 4h");
	outlook_format(OL_PRECIP_NOW, OL_SNOW, 0, 0, now - 3600, now + 20 * 3600, now, b, sizeof b); eq(b, "Snow until tomorrow", "until tomorrow");
	outlook_format(OL_PRECIP_NOW, OL_STORM, 0, 0, now - 3600, now + 2 * 3600, now, b, sizeof b); eq(b, "For 2h", "storm for");
	/* next episode that has started since the fetch reads as "for" */
	outlook_format(OL_PRECIP_NEXT, OL_RAIN, 0, 0, now - 600, now + 3 * 3600, now, b, sizeof b); eq(b, "Rain for 3h", "next started");
	/* over: nothing */
	int ty = outlook_format(OL_PRECIP_NEXT, OL_RAIN, 0, 0, now - 7200, now - 60, now, b, sizeof b); eq(b, "", "over");
	if (ty != OL_NONE) { printf("FAIL over type\n"); fails++; }
	outlook_format(OL_WIND, 0, 8, 0, now + 22 * 3600, now + 30 * 3600, now, b, sizeof b); eq(b, "8 Bft tomorrow", "wind tomorrow");
	outlook_format(OL_WIND, 0, 7, 0, now + 3 * 3600, now + 6 * 3600, now, b, sizeof b); eq(b, "7 Bft in 3h", "wind 3h");
	outlook_format(OL_WIND, 0, 6, 0, now - 60, now + 6 * 3600, now, b, sizeof b); eq(b, "6 Bft now", "wind now");
	outlook_format(OL_DRY, 0, 0, 7, 0, 0, now, b, sizeof b); eq(b, "Dry for 7d", "dry");
	outlook_format(OL_TEMP, 30, 0, 0, now + 11 * 3600, now + 35 * 3600, now, b, sizeof b); eq(b, "30\xc2\xb0" "C tomorrow", "temp hot");
	outlook_format(OL_TEMP, (uint8_t)(int8_t)-3, 0, 0, now + 11 * 3600, now + 35 * 3600, now, b, sizeof b); eq(b, "-3\xc2\xb0" "C tomorrow", "temp cold");
	outlook_format(OL_TEMP, 86, 0, 1, now + 11 * 3600, now + 35 * 3600, now, b, sizeof b); eq(b, "86\xc2\xb0" "F tomorrow", "temp F");
	ty = outlook_format(OL_TEMP, 30, 0, 0, now - 60, now + 24 * 3600, now, b, sizeof b); eq(b, "", "temp: tomorrow has come");
	if (ty != OL_NONE) { printf("FAIL temp over type\n"); fails++; }
	/* 13:14 + 11h = 00:14 tomorrow: under 12 h stays in hours */
	outlook_rel(b, sizeof b, now + 11 * 3600, now); eq(b, "11h", "rel 11h");
	outlook_steps(b, sizeof b, 450); eq(b, "450", "steps 450");
	outlook_steps(b, sizeof b, 1080); eq(b, "1k", "steps 1080");
	outlook_steps(b, sizeof b, 1150); eq(b, "1.1k", "steps 1150");
	outlook_steps(b, sizeof b, 9999); eq(b, "9.9k", "steps 9999");
	outlook_steps(b, sizeof b, 12480); eq(b, "12k", "steps 12480");
	outlook_sleep(b, sizeof b, 9 * 3600 + 33 * 60 + 20); eq(b, "9h33", "sleep");
	printf(fails ? "%d failures\n" : "outlook: all passed\n", fails);
	return fails != 0;
}
