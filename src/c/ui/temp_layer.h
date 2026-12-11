/**
 * Temperature layer
 *
 * @author    Nils Reich <https://github.com/nilsreichhard/carbon-ion>
 * @copyright 2026 Nils Reich
 * @license   GPL-3.0-or-later
 * @link      https://github.com/nilsreichhard/carbon-ion
 */

#pragma once
#include <pebble.h>
#include "arc.h"

typedef struct TempLayer TempLayer;

TempLayer *temp_layer_create(GRect frame);
void temp_layer_destroy(TempLayer *layer);
Layer *temp_layer_get_layer(TempLayer *layer);
void temp_layer_set_data(TempLayer *layer, int16_t current, int16_t high,
                         int16_t low, const int8_t *hourly,
                         const int8_t *apparent_hourly, uint8_t current_hour,
                         uint8_t hours_remaining);
// No-op kept for call-site compatibility; unit is baked into values by pkjs.
void temp_layer_set_unit(TempLayer *layer, bool celsius);
/* 2.8.7: show "--" for current/high/low (data ran out or > 24 h old). */
void temp_layer_set_expired(TempLayer *layer, bool expired);
// Update only the current hour (tick positions) and hours_remaining without
// touching graph data. Pass hours_remaining=0 when no data is available.
void temp_layer_set_current_hour(TempLayer *layer, uint8_t current_hour,
                                 uint8_t hours_remaining);
/* 4.1.0: chance of precipitation per hour (same indexing as hourly, may be
 * NULL) and sunrise/sunset in minutes after midnight (-1 = unknown). */
void temp_layer_set_sky(TempLayer *layer, const uint8_t *prob, int rise_min, int set_min);
#if defined(PBL_PLATFORM_EMERY) || defined(PBL_ROUND)
void temp_layer_draw_night(TempLayer *tl, Layer *layer, GContext *ctx, int y0, int y1);
/* Dim the part of `layer` left of the now line by one palette step. */
void temp_layer_dim_past(Layer *layer, GContext *ctx);
#endif
#if defined(PBL_ROUND)
// Round arc mode: draw current + low-high upright next to the mapped needle.
void temp_layer_draw_labels_mapped(TempLayer *layer, GContext *ctx,
                                   ArcMapFn map);
#endif
