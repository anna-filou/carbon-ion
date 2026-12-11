/**
 * Temperature layer
 *
 * @author    Nils Reich <https://github.com/nilsreichhard/carbon-ion>
 * @copyright 2026 Nils Reich
 * @license   GPL-3.0-or-later
 * @link      https://github.com/nilsreichhard/carbon-ion
 */

#include "temp_layer.h"
#include "../modules/settings.h"
#include "../modules/weather.h"
#include "graph_common.h"
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct TempLayer {
	Layer *layer;
	int16_t current;
	int16_t high;
	int16_t low;
	int8_t hourly[MAX_GRAPH_HOURS + 1];
	int8_t apparent_hourly[MAX_GRAPH_HOURS + 1];
	uint8_t current_hour;
	uint8_t hours_remaining;
	bool celsius;
	bool expired; /* 2.8.7: forecast ran out / older than 24 h -> "--" */

	// Pre-allocated heap buffers to eliminate stack pressure during drawing
	int16_t pts[MAX_GRAPH_HOURS + 1];
	int16_t apt[MAX_GRAPH_HOURS + 1];
	int spx[MAX_GRAPH_HOURS + 1];
	int spy[MAX_GRAPH_HOURS + 1];
	int apx[MAX_GRAPH_HOURS + 1];
	int apy[MAX_GRAPH_HOURS + 1];
	/* 4.1.0 (emery chart): chance of precipitation and the daylight window */
	uint8_t prob[MAX_GRAPH_HOURS + 1];
	int ppy[MAX_GRAPH_HOURS + 1];
	int16_t rise_min, set_min; /* minutes after local midnight; -1 = unknown */
#if defined(PBL_ROUND)
	/* 4.1.0: hour labels, drawn upright after the arc warp */
	int16_t hl_x[24];
	uint8_t hl_hr[24];
	uint8_t hl_n;
	int16_t hl_y; /* source row of the labels' centre */
#endif
};

static char curr_buf[10], high_buf[8], low_buf[8];
static char s_range_buf[18];

/* Hour ticks along the meteogram baseline (3 px, 5 px at 00/12). */
static void prv_draw_ticks(GContext *ctx, const TempLayer *tl, int total_hours, int now_col,
                           int graph_x, int graph_w, int lh, bool is_light) {
	int base_hour = ((int)tl->current_hour - now_col + 240) % 24;
	int tick_step = (total_hours > 36) ? 3 : 1;
	graphics_context_set_stroke_width(ctx, 1);
	for (int i = 0; i <= total_hours; i += tick_step) {
		int tx = graph_x + i * graph_w / total_hours;
		int hour_val = (base_hour + i) % 24;
		int tick_len = (hour_val == 0 || hour_val == 12) ? 5 : 3;
		GColor tick_col;
		if (is_light) {
			tick_col = (hour_val == 0 || hour_val == 12) ? GColorBlack : (g_high_contrast ? GColorBlack : GColorDarkGray);
		} else {
			tick_col = (hour_val == 0 || hour_val == 12) ? GColorWhite : (g_high_contrast ? GColorLightGray : GColorDarkGray);
		}
		graphics_context_set_stroke_color(ctx, tick_col);
		graphics_draw_line(ctx, GPoint(tx, lh - tick_len), GPoint(tx, lh - 1));
	}
}

/* Red "now" stem through the meteogram. */
static void prv_draw_needle(GContext *ctx, int graph_x, int graph_w, int lh, bool is_light) {
	NeedleMode needle_mode = settings_get()->needle_mode;
	if (needle_mode == NEEDLE_BOTH || needle_mode == NEEDLE_BELOW) {
		int x_now = graph_now_x(graph_x, graph_w);
#if defined(PBL_COLOR)
		graphics_context_set_fill_color(ctx, is_light ? GColorRed : GColorSunsetOrange);
#else
		graphics_context_set_fill_color(ctx, is_light ? GColorBlack : GColorWhite);
#endif
		// Stem 2px wide
		graphics_fill_rect(ctx, GRect(x_now - 1, 0, 2, lh), 0, GCornerNone);
	}

}

#if !defined(PBL_ROUND)
/* High / current / low labels (rect platforms). */
static void prv_draw_labels(GContext *ctx, int lh, int graph_x, int graph_w, int zone_h,
                            GFont font_sm, GFont font_md, int sm_h, int md_h, bool is_light,
                            int16_t window_low, int16_t window_high) {
	// Floating temperature labels overlapping on top of the left side of the chart (Right-aligned)
	int label_x = 32;
	GColor text_color = is_light ? GColorBlack : GColorWhite;
	graphics_context_set_text_color(ctx, text_color);

	/* Narrow rows (gabbro's inset meteogram): the needle sits
	 * at ~29 px, through the right-aligned labels. Put them just right of the
	 * needle instead; if three stacked labels don't fit the height, show
	 * current on top and "low-high" below. Emery (200 px) is unchanged. */
	if (graph_w < 180) {
		int nx = graph_now_x(graph_x, graph_w) + 3;
		int lw = graph_w - nx;
#if !defined(PBL_COLOR)
		/* B&W: knock out the curve behind the labels so they stay legible. */
		{
			static char rb[18];
			snprintf(rb, sizeof(rb), "%d-%d", (int)window_low, (int)window_high);
			GSize c1 = graphics_text_layout_get_content_size(curr_buf, font_md, GRect(0, 0, lw, md_h),
			                                                 GTextOverflowModeFill, GTextAlignmentLeft);
			GSize c2 = graphics_text_layout_get_content_size(rb, font_sm, GRect(0, 0, lw, sm_h),
			                                                 GTextOverflowModeFill, GTextAlignmentLeft);
			int bw = (c1.w > c2.w ? c1.w : c2.w) + 3;
			graphics_context_set_fill_color(ctx, is_light ? GColorWhite : GColorBlack);
			graphics_fill_rect(ctx, GRect(nx - 1, 0, bw, md_h + sm_h - 2), 0, GCornerNone);
		}
#endif
		if (lh >= 2 * sm_h + md_h) {
			int y0 = (lh - (2 * sm_h + md_h)) / 2 - 2;
			if (y0 < 0) y0 = 0;
			graphics_draw_text(ctx, high_buf, font_sm, GRect(nx, y0, lw, sm_h),
			                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
			graphics_draw_text(ctx, curr_buf, font_md, GRect(nx, y0 + sm_h - 2, lw, md_h),
			                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
			graphics_draw_text(ctx, low_buf, font_sm, GRect(nx, y0 + sm_h + md_h - 2, lw, sm_h),
			                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
		} else {
			static char range_buf[18];
			snprintf(range_buf, sizeof(range_buf), "%d-%d", (int)window_low, (int)window_high);
			graphics_draw_text(ctx, curr_buf, font_md, GRect(nx, -2, lw, md_h),
			                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
			graphics_draw_text(ctx, range_buf, font_sm, GRect(nx, md_h - 3, lw, sm_h),
			                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
		}
		return;
	}
#if PBL_DISPLAY_HEIGHT >= 228
	/* Emery: lay the three labels out by their visible digit ink, not their
	 * text boxes (Gothic 18 ink sits at box rows +7..+17, Gothic 24 Bold at
	 * +10..+23). Max's ink starts LBL_TOP_PAD below the layer top, min's ink
	 * ends LBL_BOT_PAD above the major hour ticks (bottom TICK_H rows), and
	 * current is centred so both ink gaps are equal. Boxes may poke above
	 * the layer; the ink stays inside. */
	enum { SM_INK_TOP = 7, SM_INK_H = 11, MD_INK_TOP = 10, MD_INK_H = 14 };
	enum { LBL_TOP_PAD = 2, LBL_BOT_PAD = 1, TICK_H = 5 };
	(void)zone_h;
	int ink_avail = (lh - TICK_H - LBL_BOT_PAD) - LBL_TOP_PAD; /* rows [top_pad, lh-tick-pad) */
	int ink_spare = ink_avail - (2 * SM_INK_H + MD_INK_H);
	if (ink_spare < 0)
		ink_spare = 0;
	int ink_gap = ink_spare / 2;
	int hi_ink = LBL_TOP_PAD + (ink_spare - 2 * ink_gap); /* odd spare row goes on top */
	int y_high = hi_ink - SM_INK_TOP;
	int y_curr = hi_ink + SM_INK_H + ink_gap - MD_INK_TOP;
	int y_low = hi_ink + SM_INK_H + ink_gap + MD_INK_H + ink_gap - SM_INK_TOP;
#else
	/* Place current + min first, then lift max so max→current gap matches
	 * current→min gap (was 4px overlap above vs 0px below). */
	const int label_lift = 3;
	const int curr_lift = 2; /* optical: current looked closer to min */
	int y_curr = zone_h + (zone_h - md_h) / 2 - label_lift - curr_lift;
	if (y_curr + md_h > 2 * zone_h)
		y_curr = 2 * zone_h - md_h;
	if (y_curr < 0)
		y_curr = 0;
	int y_low = 2 * zone_h + (zone_h - sm_h) / 2 - label_lift;
	if (y_low < y_curr + md_h - 2)
		y_low = y_curr + md_h - 2;
	if (y_low + sm_h > lh - 2)
		y_low = lh - 2 - sm_h;
	if (y_low < 0)
		y_low = 0;
	int gap_curr_min = y_low - (y_curr + md_h); /* 0 on emery */
	int y_high = y_curr - sm_h - gap_curr_min;
	/* Allow slight clip above layer so the mirrored gap can fit. */
	if (y_high + sm_h > y_curr - gap_curr_min)
		y_high = y_curr - sm_h - gap_curr_min;
#endif

	graphics_draw_text(ctx, high_buf, font_sm,
	                   GRect(2, y_high, label_x, sm_h),
	                   GTextOverflowModeWordWrap, GTextAlignmentRight, NULL);
	graphics_draw_text(ctx, curr_buf, font_md,
	                   GRect(2, y_curr, label_x, md_h),
	                   GTextOverflowModeWordWrap, GTextAlignmentRight, NULL);
	graphics_draw_text(ctx, low_buf, font_sm,
	                   GRect(2, y_low, label_x, sm_h),
	                   GTextOverflowModeWordWrap, GTextAlignmentRight, NULL);
}
#endif


#if defined(PBL_PLATFORM_EMERY) || defined(PBL_ROUND)
/* 4.1.0 meteogram (emery): no infill. Chance of precipitation as a line
 * over a solid fill, night cross-hatch, temperature and dashed feels-like
 * lines, hour labels every 3 h, a 1 px now line, the past one palette step
 * dimmer, and Gothic 18 labels (current bold) in the narrowed past. */
#define TC_HOUR_H 11  /* hour label strip under the plot */
#define TC_TOP 2      /* 100 % chance level and top of the night hatch */
#define TC_LBL_W 21   /* right edge of the temperature labels */

/* y at column x, linear between the hourly points (fixed point /64). */
static int prv_col_y(const int *ys, int x, int graph_x, int graph_w, int total_hours) {
	int f = (x - graph_x) * total_hours * 64 / graph_w;
	int i = f >> 6, fr = f & 63;
	if (i >= total_hours)
		return ys[total_hours];
	return ys[i] + ((ys[i + 1] - ys[i]) * fr + (ys[i + 1] > ys[i] ? 32 : -32)) / 64;
}

static void prv_vrun(GContext *ctx, int x, int a, int b, int thick, GColor c) {
	int y0 = a < b ? a : b, h = (a < b ? b - a : a - b) + thick;
	graphics_context_set_fill_color(ctx, c);
	graphics_fill_rect(ctx, GRect(x, y0, 1, h), 0, GCornerNone);
}

static bool prv_is_night(const TempLayer *tl, int m) {
	if (tl->rise_min < 0 || tl->set_min < 0)
		return false;
	m %= 1440;
	if (m < 0)
		m += 1440;
	if (tl->rise_min == tl->set_min)
		return true; /* polar night */
	return !(m >= tl->rise_min && m < tl->set_min);
}

/* One palette step towards black (dark theme) or white (light) per channel,
 * for x in [x0, x1) of rows [y0, y1) in screen coordinates. */
static void prv_dim_rect(GContext *ctx, int x0, int x1, int y0, int y1, bool lighten) {
	GBitmap *fb = graphics_capture_frame_buffer(ctx);
	if (!fb)
		return;
	for (int y = y0; y < y1; y++) {
		GBitmapDataRowInfo row = gbitmap_get_data_row_info(fb, y);
		int a = x0 > row.min_x ? x0 : row.min_x;
		int b = x1 - 1 < row.max_x ? x1 - 1 : row.max_x;
		for (int x = a; x <= b; x++) {
			uint8_t p = row.data[x], out = p & 0xC0;
			for (int sh = 0; sh <= 4; sh += 2) {
				int c = (p >> sh) & 3;
				c = lighten ? (c < 3 ? c + 1 : 3) : (c > 0 ? c - 1 : 0);
				out |= (uint8_t)(c << sh);
			}
			row.data[x] = out;
		}
	}
	graphics_release_frame_buffer(ctx, fb);
}

static void prv_draw_chart_emery(Layer *layer, GContext *ctx, TempLayer *tl, int total_hours,
                                 int16_t t_min, int t_range, bool show_apt, bool is_light) {
	GRect bounds = layer_get_bounds(layer);
	GPoint org = layer_get_frame(layer).origin;
	int lh = bounds.size.h;
	bool hours_on = !settings_get()->hours_off;
	int th = lh - (hours_on ? TC_HOUR_H : 2);
	int graph_x = GRAPH_OFFSET_X, graph_w = bounds.size.w - graph_x;
	int x_now = graph_now_x(graph_x, graph_w);
	int last = (int)tl->hours_remaining - 1;
	if (last > total_hours)
		last = total_hours;
	int x_last = last > 0 ? graph_x + last * graph_w / total_hours : graph_x - 1;

	GColor fg = is_light ? GColorBlack : GColorWhite;
	GColor c_temp = is_light ? GColorRed : GColorSunsetOrange;
	GColor c_pline = is_light ? GColorCobaltBlue : GColorPictonBlue;
	GColor c_pfill = is_light ? GColorCeleste : GColorCobaltBlue;
	GColor c_hatch = is_light ? GColorLightGray : GColorDarkGray;
	GColor c_hour = is_light ? GColorDarkGray : GColorLightGray;

	int t_max = t_min + t_range;
	for (int i = 0; i <= total_hours; i++) {
		tl->spy[i] = 3 + (t_max - tl->pts[i]) * (th - 8) / t_range;
		tl->apy[i] = 3 + (t_max - tl->apt[i]) * (th - 8) / t_range;
		int p = (i < (int)tl->hours_remaining) ? tl->prob[i] : 0;
		if (p > 100)
			p = 100;
		tl->ppy[i] = th - 2 - p * (th - 4) / 100;
	}

	time_t now_t = time(NULL);
	struct tm *lt = localtime(&now_t);
	int now_min = lt ? lt->tm_hour * 60 + lt->tm_min : tl->current_hour * 60;
	long span_min = (long)total_hours * 60;

	/* Chance fill, then the night hatch over it. */
	for (int x = graph_x; x <= x_last && x < bounds.size.w; x++) {
		int y = prv_col_y(tl->ppy, x, graph_x, graph_w, total_hours);
		if (y < th)
			prv_vrun(ctx, x, y, th - 1, 1, c_pfill);
	}
	graphics_context_set_stroke_color(ctx, c_hatch);
	bool prev_night = false;
	for (int x = graph_x; x < bounds.size.w; x++) {
		int m = now_min + (int)((long)(x - x_now) * span_min / graph_w);
		bool night = prv_is_night(tl, m);
		if (x > graph_x && night != prev_night)
			prv_vrun(ctx, night ? x : x - 1, TC_TOP, th - 1, 1, c_hatch);
		prev_night = night;
		if (!night)
			continue;
		for (int y = TC_TOP; y < th; y++)
			if ((x + org.x + y + org.y) % 5 == 0)
				graphics_draw_pixel(ctx, GPoint(x, y));
	}

	/* Lines: chance, feels-like (dashed), temperature on top. */
	int prev = -1;
	for (int x = graph_x; x <= x_last && x < bounds.size.w; x++) {
		int y = prv_col_y(tl->ppy, x, graph_x, graph_w, total_hours);
		prv_vrun(ctx, x, prev < 0 ? y : prev, y, 2, c_pline);
		prev = y;
	}
	if (show_apt) {
		prev = -1;
		for (int x = graph_x; x <= x_last && x < bounds.size.w; x++) {
			int y = prv_col_y(tl->apy, x, graph_x, graph_w, total_hours);
			if ((x + org.x) % 6 < 4)
				prv_vrun(ctx, x, prev < 0 ? y : prev, y, 1, fg);
			prev = y;
		}
	}
	prev = -1;
	for (int x = graph_x; x <= x_last && x < bounds.size.w; x++) {
		int y = prv_col_y(tl->spy, x, graph_x, graph_w, total_hours);
		prv_vrun(ctx, x, prev < 0 ? y : prev, y, 2, c_temp);
		prev = y;
	}

	NeedleMode nm = settings_get()->needle_mode;
	if (nm == NEEDLE_BOTH || nm == NEEDLE_BELOW)
		prv_vrun(ctx, x_now, TC_TOP, th - 1, 1, fg);

	/* Hour ticks on clock hours, labels every 3 h. */
#if defined(PBL_ROUND)
	tl->hl_n = 0;
	tl->hl_y = (int16_t)(org.y + th + 6);
#endif
	if (hours_on) {
		GFont hf = fonts_get_system_font(FONT_KEY_GOTHIC_14_BOLD);
		int first = -(now_min % 60); /* minutes to the hour at or before now */
		graphics_context_set_text_color(ctx, c_hour);
		for (int dm = first - (int)span_min; dm <= (int)span_min; dm += 60) {
			int x = x_now + (int)((long)dm * graph_w / span_min);
			if (x < graph_x || x >= bounds.size.w)
				continue;
			int hr = ((now_min + dm) / 60 % 24 + 24) % 24;
#if defined(PBL_ROUND)
			/* No temperature labels in the band; labels drawn after the warp. */
			bool lbl = hr % 3 == 0 && x > 6 && x < bounds.size.w - 6;
			if (!lbl) {
				prv_vrun(ctx, x, th + 1, th + 1, 2, c_hour);
				continue;
			}
			if (tl->hl_n < 24) {
				tl->hl_x[tl->hl_n] = (int16_t)(org.x + x);
				tl->hl_hr[tl->hl_n] = (uint8_t)hr;
				tl->hl_n++;
			}
			continue;
#else
			bool lbl = hr % 3 == 0 && x > TC_LBL_W + 3 && x < bounds.size.w - 6;
#endif
			if (!lbl) {
				prv_vrun(ctx, x, th + 1, th + 1, 2, c_hour);
				continue;
			}
			char hb[4];
			snprintf(hb, sizeof(hb), "%d", hr);
			graphics_draw_text(ctx, hb, hf, GRect(x + 1 - 12, th + 2 - 5, 24, 16),
			                   GTextOverflowModeFill, GTextAlignmentCenter, NULL);
		}
	}

	/* Past one step dimmer; the labels below stay at full strength. */
	if (x_now > 0)
		prv_dim_rect(ctx, org.x, org.x + x_now, org.y, org.y + lh, is_light);

#if defined(PBL_ROUND)
	return; /* low / current / high are drawn upright inside the arc */
#endif
	GFont f18 = fonts_get_system_font(FONT_KEY_GOTHIC_18);
	GFont f18b = fonts_get_system_font(FONT_KEY_GOTHIC_18_BOLD);
	graphics_context_set_text_color(ctx, fg);
	const char *lbl[3] = {high_buf, curr_buf, low_buf};
	for (int i = 0; i < 3; i++) {
		/* zone (th + 2) / 3; Gothic 18 digit ink: box rows +7..+17 */
		int ink = ((th + 2) * i * 2 + (th + 2) - 3 * 11 + 3) / 6;
		graphics_draw_text(ctx, lbl[i], i == 1 ? f18b : f18, GRect(0, ink - 7, TC_LBL_W, 22),
		                   GTextOverflowModeFill, GTextAlignmentRight, NULL);
	}
}
#endif

static void prv_update_proc(Layer *layer, GContext *ctx) {
	TempLayer *tl = *(TempLayer **)layer_get_data(layer);
	GRect bounds = layer_get_bounds(layer);
	int lh = bounds.size.h;
	int graph_x = GRAPH_OFFSET_X;
	int graph_w = bounds.size.w - graph_x;
	int total_hours = GRAPH_HOURS;
	if (total_hours > MAX_GRAPH_HOURS) total_hours = MAX_GRAPH_HOURS;

#if PBL_DISPLAY_HEIGHT >= 228
	GFont font_sm = fonts_get_system_font(FONT_KEY_GOTHIC_18);
	GFont font_md = fonts_get_system_font(FONT_KEY_GOTHIC_24_BOLD);
#else
	GFont font_sm = fonts_get_system_font(FONT_KEY_GOTHIC_14);
	GFont font_md = fonts_get_system_font(FONT_KEY_GOTHIC_18_BOLD);
#endif
	bool is_light = settings_get()->light_theme;
	graphics_context_set_text_color(ctx, is_light ? GColorBlack : GColorWhite);

#if PBL_DISPLAY_HEIGHT >= 228
	int sm_h = 16;
	int md_h = 22;
#else
	int sm_h = 14;
	int md_h = 18;
#endif
	int zone_h =
	    (lh - 2) / 3; // 2px bottom padding keeps low label off the edge

	// Sparkline — total_hours + 1 points with current temp anchored at needle (now_col)
	int now_col = graph_get_past_hours();
	int16_t *pts = tl->pts;
	int16_t *apt = tl->apt;
	for (int i = 0; i <= total_hours; i++) {
		if (i == now_col && tl->current != WEATHER_TEMP_INVALID) {
			pts[i] = tl->current;
		} else if (i > 0 && i >= tl->hours_remaining) {
			pts[i] = pts[i - 1];
		} else {
			pts[i] = tl->hourly[i];
		}

		if (i > 0 && i >= tl->hours_remaining) {
			apt[i] = apt[i - 1];
		} else {
			apt[i] = tl->apparent_hourly[i];
		}
	}

	// Dynamic High and Low across the active visible timeline window
	int16_t window_high = pts[0];
	int16_t window_low = pts[0];
	for (int i = 1; i <= total_hours; i++) {
		if (i >= tl->hours_remaining) break; /* no data: draw nothing */
		if (pts[i] > window_high) window_high = pts[i];
		if (pts[i] < window_low) window_low = pts[i];
	}

	if (tl->expired) {
		snprintf(high_buf, sizeof(high_buf), "--");
		snprintf(curr_buf, sizeof(curr_buf), "--");
		snprintf(low_buf, sizeof(low_buf), "--");
		snprintf(s_range_buf, sizeof(s_range_buf), "--");
	} else {
		snprintf(high_buf, sizeof(high_buf), "%d", (int)window_high);
		snprintf(curr_buf, sizeof(curr_buf), "%d", (int)tl->current);
		snprintf(low_buf, sizeof(low_buf), "%d", (int)window_low);
		snprintf(s_range_buf, sizeof(s_range_buf), "%d-%d", (int)window_low, (int)window_high);
	}

	/* 4.0.0: with the feels-like line hidden the scale uses the real
	 * temperature only, so the curve keeps the full chart height. */
	bool show_apt = !settings_get()->feels_like_off;
	int16_t t_min = pts[0], t_max = pts[0];
	if (show_apt) {
		if (apt[0] < t_min)
			t_min = apt[0];
		if (apt[0] > t_max)
			t_max = apt[0];
	}
	for (int i = 1; i <= total_hours; i++) {
		if (i >= tl->hours_remaining) break; /* no data: draw nothing */
		if (pts[i] < t_min)
			t_min = pts[i];
		if (pts[i] > t_max)
			t_max = pts[i];
		if (!show_apt)
			continue;
		if (apt[i] < t_min)
			t_min = apt[i];
		if (apt[i] > t_max)
			t_max = apt[i];
	}
	int t_range = t_max - t_min;
	if (t_range < 1)
		t_range = 1;
#if defined(PBL_PLATFORM_EMERY) || defined(PBL_ROUND)
	(void)zone_h;
	(void)font_sm;
	(void)font_md;
	(void)sm_h;
	(void)md_h;
	prv_draw_chart_emery(layer, ctx, tl, total_hours, t_min, t_range, show_apt, is_light);
	return;
#endif

#if defined(PBL_ROUND)
	/* Arc (2.8.3): labels live outside the band now, so the curve uses the
	 * band down to a small inner/outer margin (was 30 of 48 rows). */
	int pad = 4;
	int graph_h = lh - pad - 3;
#else
	int pad = 4;
	int graph_h = lh - pad * 2;
#endif

	// Pre-compute pixel positions for both lines
	int *spx = tl->spx;
	int *spy = tl->spy;
	int *apx = tl->apx;
	int *apy = tl->apy;
	for (int i = 0; i <= total_hours; i++) {
		spx[i] = graph_x + i * graph_w / total_hours;
		spy[i] = pad + graph_h - ((pts[i] - t_min) * graph_h / t_range);
		apx[i] = spx[i];
		apy[i] = pad + graph_h - ((apt[i] - t_min) * graph_h / t_range);
	}

#if defined(PBL_COLOR)
	graphics_context_set_compositing_mode(ctx, GCompOpAssign);
	int line_bottom = lh;
#define TEMP_TO_F(t) (tl->celsius ? ((t) * 9 / 5 + 32) : (t))
#define COLOR_DARK_THEME(tf)                                                   \
	((tf) <= 10   ? GColorPurple                                               \
	 : (tf) <= 32 ? GColorElectricUltramarine                                  \
	 : (tf) <= 45 ? GColorCyan                                                 \
	 : (tf) <= 59 ? GColorCadetBlue                                            \
	 : (tf) <= 76 ? GColorKellyGreen                                           \
	 : (tf) <= 84 ? GColorChromeYellow                                         \
	 : (tf) <= 96 ? GColorOrange                                               \
	              : GColorRed)
#define COLOR_LIGHT_THEME(tf)                                                  \
	((tf) <= 10   ? GColorImperialPurple                                       \
	 : (tf) <= 32 ? GColorCobaltBlue                                           \
	 : (tf) <= 45 ? GColorTiffanyBlue                                          \
	 : (tf) <= 59 ? GColorMediumAquamarine                                     \
	 : (tf) <= 76 ? GColorSpringBud                                            \
	 : (tf) <= 84 ? GColorIcterine                                             \
	 : (tf) <= 96 ? GColorOrange                                               \
	              : GColorRed)
#define GET_TEMP_COLOR(tf) (is_light ? COLOR_LIGHT_THEME(tf) : COLOR_DARK_THEME(tf))

	// Pass 1: solid infill based on infill_mode setting
	InfillMode infill = settings_get()->infill_mode;
	if (infill != INFILL_NONE) {
		int now_col = graph_get_past_hours(); // needle column
		int x_now = graph_now_x(graph_x, graph_w);
		int start_col = (infill == INFILL_FUTURE) ? (now_col + 1) : 1;
		int end_col = (infill == INFILL_PAST) ? now_col : total_hours;

		for (int i = start_col; i <= end_col && i <= total_hours; i++) {
			if (i >= tl->hours_remaining) break; /* no data: draw nothing */
			int avg = ((int)pts[i - 1] + (int)pts[i]) / 2;
			GColor fill_col = GET_TEMP_COLOR(TEMP_TO_F(avg));
			fill_col.a = 3; /* force fully opaque (no alpha blend) */
			graphics_context_set_fill_color(ctx, fill_col);
			int x0 = spx[i - 1], y0 = spy[i - 1], x1 = spx[i], y1 = spy[i];
			int dx = x1 - x0, dy = y1 - y0;
			if (dx <= 0)
				continue;
			int x_end = (i == end_col || i == total_hours) ? x1 : (x1 - 1);
			for (int col_x = x0; col_x <= x_end; col_x++) {
				if (infill == INFILL_FUTURE && col_x < x_now)
					continue;
				if (infill == INFILL_PAST && col_x > x_now)
					continue;
				int col_y = y0 + dy * (col_x - x0) / dx + 2; // Offset down so line cleanly covers top of infill
				int col_h = line_bottom - col_y;
				if (col_h > 0) {
					graphics_fill_rect(ctx, GRect(col_x, col_y, 1, col_h), 0,
					                   GCornerNone);
				}
			}
		}
	}

	// Pass 2: bold actual-temp line matching exact color of the infill
	graphics_context_set_stroke_width(ctx, 2);
	for (int i = 1; i <= total_hours; i++) {
		if (i >= tl->hours_remaining) break; /* no data: draw nothing */
		int avg = ((int)pts[i - 1] + (int)pts[i]) / 2;
		GColor stroke_col = GET_TEMP_COLOR(TEMP_TO_F(avg));
		stroke_col.a = 3; /* force fully opaque (no alpha blend) */
		graphics_context_set_stroke_color(ctx, stroke_col);
		graphics_draw_line(ctx, GPoint(spx[i - 1], spy[i - 1]),
		                   GPoint(spx[i], spy[i]));
	}

	// Pass 3: apparent-temp ("feels like") dashed line (4.0.0: optional)
	graphics_context_set_stroke_color(ctx, is_light ? GColorBlack : GColorWhite);
	for (int i = 1; show_apt && i <= total_hours; i++) {
		if (i >= tl->hours_remaining) break; /* no data: draw nothing */
		graph_draw_dashed_line(ctx, GPoint(apx[i - 1], apy[i - 1]),
		                       GPoint(apx[i], apy[i]), 3, 2);
	}

#undef COLOR_DARK_THEME
#undef COLOR_LIGHT_THEME
#undef GET_TEMP_COLOR
#undef TEMP_TO_F
#else
	// B&W: actual-temp line + dotted apparent-temp line in the theme ink
	// (was always white, so invisible on the light theme).
	graphics_context_set_stroke_width(ctx, 2);
	graphics_context_set_stroke_color(ctx, is_light ? GColorBlack : GColorWhite);
	for (int i = 1; i <= total_hours; i++) {
		if (i >= tl->hours_remaining) break; /* no data: draw nothing */
		graphics_draw_line(ctx, GPoint(spx[i - 1], spy[i - 1]),
		                   GPoint(spx[i], spy[i]));
	}

	for (int i = 1; show_apt && i <= total_hours; i++) {
		if (i >= tl->hours_remaining) break; /* no data: draw nothing */
		graph_draw_dashed_line(ctx, GPoint(apx[i - 1], apy[i - 1]),
		                       GPoint(apx[i], apy[i]), 3, 2);
	}
#endif

	prv_draw_ticks(ctx, tl, total_hours, now_col, graph_x, graph_w, lh, is_light);
	prv_draw_needle(ctx, graph_x, graph_w, lh, is_light);
#if defined(PBL_ROUND)
	/* Arc mode: labels are drawn upright by temp_layer_draw_labels_mapped()
	 * after the warp, so they aren't bent along the arc. */
	(void)zone_h;
	(void)font_sm;
	(void)font_md;
	(void)sm_h;
	(void)md_h;
	(void)window_low;
	(void)window_high;
#else
	prv_draw_labels(ctx, lh, graph_x, graph_w, zone_h, font_sm, font_md, sm_h, md_h, is_light,
	                window_low, window_high);
#endif
}

TempLayer *temp_layer_create(GRect frame) {
	TempLayer *tl = malloc(sizeof(TempLayer));
	if (!tl)
		return NULL;
	tl->current = 0;
	tl->high = 0;
	tl->low = 0;
	tl->expired = false;
	tl->current_hour = 0;
	tl->hours_remaining = GRAPH_HOURS;
	tl->celsius = false;
	memset(tl->hourly, 0, sizeof(tl->hourly));
	memset(tl->apparent_hourly, 0, sizeof(tl->apparent_hourly));
	memset(tl->prob, 0, sizeof(tl->prob));
	tl->rise_min = -1;
	tl->set_min = -1;
#if defined(PBL_ROUND)
	tl->hl_n = 0;
#endif

	tl->layer = layer_create_with_data(frame, sizeof(TempLayer *));
	*(TempLayer **)layer_get_data(tl->layer) = tl;
	layer_set_update_proc(tl->layer, prv_update_proc);
	return tl;
}

void temp_layer_destroy(TempLayer *layer) {
	if (!layer)
		return;
	layer_destroy(layer->layer);
	free(layer);
}

Layer *temp_layer_get_layer(TempLayer *layer) {
	return layer ? layer->layer : NULL;
}

void temp_layer_set_data(TempLayer *layer, int16_t current, int16_t high,
                         int16_t low, const int8_t *hourly,
                         const int8_t *apparent_hourly, uint8_t current_hour,
                         uint8_t hours_remaining) {
	if (!layer)
		return;
	layer->current = current;
	layer->high = high;
	layer->low = low;
	layer->current_hour = current_hour;
	layer->hours_remaining = hours_remaining;
	memcpy(layer->hourly, hourly, sizeof(layer->hourly));
	memcpy(layer->apparent_hourly, apparent_hourly, sizeof(layer->apparent_hourly));
	layer_mark_dirty(layer->layer);
}

void temp_layer_set_expired(TempLayer *layer, bool expired) {
	if (!layer || layer->expired == expired)
		return;
	layer->expired = expired;
	layer_mark_dirty(layer->layer);
}

void temp_layer_set_unit(TempLayer *layer, bool celsius) {
	if (!layer)
		return;
	layer->celsius = celsius;
	layer_mark_dirty(layer->layer);
}

void temp_layer_set_current_hour(TempLayer *layer, uint8_t current_hour,
                                 uint8_t hours_remaining) {
	if (!layer)
		return;
	layer->current_hour = current_hour;
	layer->hours_remaining = hours_remaining;
	layer_mark_dirty(layer->layer);
}

#if defined(PBL_ROUND)
#define TEMP_LABEL_GAP 4
void temp_layer_draw_labels_mapped(TempLayer *tl, GContext *ctx,
                                   ArcMapFn map) {
	if (!tl)
		return;
	/* 2.8.3: "min  CUR  max" upright, centred in the gap between the date and
	 * the bottom arc. Same faces as emery (Gothic 18 / 24 Bold), current in
	 * the middle; the three share one baseline. */
	GRect f = layer_get_frame(tl->layer);
	GPoint inner = map(f.origin.x + f.size.w / 2, f.origin.y); /* inner edge, centre */
	GFont font_sm = fonts_get_system_font(FONT_KEY_GOTHIC_18);
	GFont font_md = fonts_get_system_font(FONT_KEY_GOTHIC_24_BOLD);
	bool light = settings_get()->light_theme;
	GSize cl = graphics_text_layout_get_content_size(low_buf, font_sm, GRect(0, 0, 60, 22),
	                                                 GTextOverflowModeFill, GTextAlignmentLeft);
	GSize cc = graphics_text_layout_get_content_size(curr_buf, font_md, GRect(0, 0, 60, 28),
	                                                 GTextOverflowModeFill, GTextAlignmentLeft);
	GSize ch = graphics_text_layout_get_content_size(high_buf, font_sm, GRect(0, 0, 60, 22),
	                                                 GTextOverflowModeFill, GTextAlignmentLeft);
	int gap = 6, total = cl.w + gap + cc.w + gap + ch.w;
	int x0 = PBL_DISPLAY_WIDTH / 2 - total / 2;
	/* Gothic 24 Bold digits: cap top ~+8, baseline ~+22 in its box; Gothic 18:
	 * top ~+6, baseline ~+16. Baseline sits TEMP_LABEL_GAP px above the arc. */
	int base = inner.y - TEMP_LABEL_GAP;
	graphics_context_set_text_color(ctx, light ? GColorBlack : GColorWhite);
	graphics_draw_text(ctx, low_buf, font_sm, GRect(x0, base - 16, cl.w + 2, 22),
	                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
	graphics_draw_text(ctx, curr_buf, font_md, GRect(x0 + cl.w + gap, base - 22, cc.w + 2, 28),
	                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);
	graphics_draw_text(ctx, high_buf, font_sm, GRect(x0 + cl.w + gap + cc.w + gap, base - 16, ch.w + 2, 22),
	                   GTextOverflowModeFill, GTextAlignmentLeft, NULL);

	/* 4.1.0: hour labels every 3 h, upright, centred on their mapped spot
	 * in the band's outer strip. */
	GFont hf = fonts_get_system_font(FONT_KEY_GOTHIC_14_BOLD);
	graphics_context_set_text_color(ctx, light ? GColorDarkGray : GColorLightGray);
	for (int i = 0; i < tl->hl_n; i++) {
		GPoint c = map(tl->hl_x[i], tl->hl_y);
		char hb[4];
		snprintf(hb, sizeof(hb), "%d", tl->hl_hr[i]);
		/* Gothic 14 Bold digits: ink rows +5..+14 of the box. */
		graphics_draw_text(ctx, hb, hf, GRect(c.x - 12, c.y - 10, 24, 16),
		                   GTextOverflowModeFill, GTextAlignmentCenter, NULL);
	}
}
#endif

void temp_layer_set_sky(TempLayer *layer, const uint8_t *prob, int rise_min, int set_min) {
	if (!layer)
		return;
	if (prob)
		memcpy(layer->prob, prob, sizeof(layer->prob));
	else
		memset(layer->prob, 0, sizeof(layer->prob));
	layer->rise_min = (int16_t)rise_min;
	layer->set_min = (int16_t)set_min;
	layer_mark_dirty(layer->layer);
}

#if defined(PBL_PLATFORM_EMERY) || defined(PBL_ROUND)
/* 4.1.0: night hatch over the upper strips (layer coords rows y0..y1),
 * same pattern and time mapping as the meteogram. */
void temp_layer_draw_night(TempLayer *tl, Layer *layer, GContext *ctx, int y0, int y1) {
	if (!tl || tl->rise_min < 0)
		return;
	GRect b = layer_get_bounds(layer);
	GPoint org = layer_get_frame(layer).origin;
	int graph_x = GRAPH_OFFSET_X, graph_w = b.size.w - graph_x;
	int x_now = graph_now_x(graph_x, graph_w);
	long span_min = (long)graph_get_total_hours() * 60;
	time_t now_t = time(NULL);
	struct tm *lt = localtime(&now_t);
	int now_min = lt ? lt->tm_hour * 60 + lt->tm_min : 0;
	GColor c = settings_get()->light_theme ? GColorLightGray : GColorDarkGray;
	graphics_context_set_stroke_color(ctx, c);
	bool prev = false;
	for (int x = graph_x; x < b.size.w; x++) {
		bool night = prv_is_night(tl, now_min + (int)((long)(x - x_now) * span_min / graph_w));
		if (x > graph_x && night != prev)
			prv_vrun(ctx, night ? x : x - 1, y0, y1 - 1, 1, c);
		prev = night;
		if (!night)
			continue;
		for (int y = y0; y < y1; y++)
			if ((x + org.x + y + org.y) % 5 == 0)
				graphics_draw_pixel(ctx, GPoint(x, y));
	}
}

void temp_layer_dim_past(Layer *layer, GContext *ctx) {
	GRect b = layer_get_bounds(layer);
	GPoint org = layer_get_frame(layer).origin;
	int x_now = graph_now_x(GRAPH_OFFSET_X, b.size.w - GRAPH_OFFSET_X);
	if (x_now > 0)
		prv_dim_rect(ctx, org.x, org.x + x_now, org.y, org.y + b.size.h,
		             settings_get()->light_theme);
}
#endif
