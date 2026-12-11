/**
 * Time layer
 *
 * @author    Nils Reich <https://github.com/nilsreichhard/carbon-ion>
 * @copyright 2026 Nils Reich
 * @license   GPL-3.0-or-later
 * @link      https://github.com/nilsreichhard/carbon-ion
 */

#pragma once
#include "graph_common.h"
#include "../modules/settings.h"
#include "../modules/weather.h"
#include <pebble.h>

// Time block layout constants — all tweakable values live here.
// City and date always share the same font and height.
#if PBL_DISPLAY_HEIGHT <= 168
#define TL_SMALL_FONT_KEY FONT_KEY_GOTHIC_14
#define TL_SMALL_H 16
#else
#define TL_SMALL_FONT_KEY FONT_KEY_GOTHIC_18
#define TL_SMALL_H 22
#endif
// LECO_60 on emery (>=228px); LECO_36_BOLD everywhere else.
// TL_TIME_PAD is the internal top gap measured from each font's line metrics.
#if PBL_DISPLAY_HEIGHT >= 228
#define TL_TIME_FONT_KEY FONT_KEY_LECO_60_NUMBERS_AM_PM
#define TL_TIME_H 62
#define TL_TIME_PAD 14
#else
#define TL_TIME_FONT_KEY FONT_KEY_LECO_36_BOLD_NUMBERS
#define TL_TIME_H 40
#define TL_TIME_PAD 4
#endif
// Total visible block height used by main.c to size the layer frame.
// -1 on the city band (tighter under location/condition), -1 between time and date.
#if defined(PBL_PLATFORM_EMERY)
/* 4.1.0: weather line above the clock and date / steps / sleep below it, in
 * Gothic 24 Bold; the block fills the whole gap between the strips and the
 * chart (73..172). Ink rows inside the block: line 3..16, clock 23..65,
 * line 72..85 (as tools/mockup/weather-line.html). */
#define TL_INFO_LINES 1
#define TL_TOP_LINE 1
#define TL_TIME_BLOCK_H 99
#else
#if defined(PBL_ROUND)
/* 4.1.0: the weather line replaces the city row (Gothic 18 Bold). */
#define TL_TOP_LINE 1
#endif
#define TL_TIME_BLOCK_H ((TL_SMALL_H - TL_TIME_PAD - 1) + TL_TIME_H + (TL_SMALL_H - 1))
#endif

typedef struct TimeLayer TimeLayer;

TimeLayer *time_layer_create(GRect frame);
void time_layer_destroy(TimeLayer *layer);
Layer *time_layer_get_layer(TimeLayer *layer);
void time_layer_set_city(TimeLayer *layer, const char *city);
/* 1.0.0: "Welcome to <city>" replaces the date line until `until`. */
void time_layer_set_welcome_until(TimeLayer *layer, time_t until);
void time_layer_set_condition(TimeLayer *layer, WeatherCondition cond, bool is_day);
void time_layer_set_status(TimeLayer *layer, bool bt_connected, bool quiet_time);
// settings is used for date_format only; 24h is read from clock_is_24h_style()
void time_layer_update(TimeLayer *layer, struct tm *tick_time,
                       const Settings *settings);
void time_layer_set_steps(TimeLayer *layer, int steps);
/* 4.1.0 (emery): the weather line's outlook (NULL = none), the next calendar
 * event (start 0 = none) and last night's sleep (seconds, 0 = none). */
void time_layer_set_outlook(TimeLayer *layer, const WeatherOutlook *outlook);
void time_layer_set_next_event(TimeLayer *layer, time_t start, GColor color);
void time_layer_set_sleep(TimeLayer *layer, int seconds);
