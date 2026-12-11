/**
 * 4.1.0: outlook for the line above the clock. Looks up to 7 days ahead and
 * returns the first match:
 *   1. precipitation now          PRECIP_NOW  (start <= now, end)
 *   2. precipitation coming       PRECIP_NEXT (start, end)
 *   3. no precipitation for 7 days but sustained wind >= the threshold
 *                                 WIND (bft, start)
 *   4. tomorrow's high at least TEMP_JUMP °C above or below today's
 *                                 TEMP (kind = tomorrow's high, signed, in the
 *                                 user's unit; days = 1 for °F; start/end =
 *                                 tomorrow)
 *   5. otherwise                  DRY (days checked)
 * Hourly data first (about 60 h), then Open-Meteo daily rows for the rest.
 * The watch words it ("Rain for 4h", "Snow in 2d", "8 Bft tomorrow", ...).
 *
 * Wire (WEATHER_OUTLOOK, 12 bytes): type, kind, bft, days, start (u32 LE),
 * end (u32 LE). Types and kinds match src/c/modules/weather.h.
 *
 * @license GPL-3.0-or-later
 */
var P = require('./provider');

var TYPE = { NONE: 0, PRECIP_NOW: 1, PRECIP_NEXT: 2, WIND: 3, DRY: 4, TEMP: 5 };
var KIND = { DRIZZLE: 0, RAIN: 1, SNOW: 2, SLEET: 3, HAIL: 4, STORM: 5 };
var DAYS = 7;
var WET_POP = 30;      /* % chance an hour needs to count as wet */
var WET_MM = 0.1;      /* mm/h that count as wet without a precipitation code */
var DAY_POP = 40;      /* daily rows: highest hourly chance */
var DAY_MM = 1;        /* daily rows: day total in mm */
var TEMP_JUMP = 7;     /* °C between today's and tomorrow's high */

/* WMO code → kind; null for dry codes. */
function kindOf(code, mm) {
	var c = code;
	if (c === null || c === undefined || c < 50) return mm !== null && mm !== undefined && mm >= WET_MM ? KIND.RAIN : null;
	if (c >= 95) return KIND.STORM;
	if (c >= 51 && c <= 55) return KIND.DRIZZLE;
	if ((c >= 61 && c <= 65) || (c >= 80 && c <= 82)) return KIND.RAIN;
	if ((c >= 71 && c <= 77) || c === 85 || c === 86) return KIND.SNOW;
	if (c === 56 || c === 57 || c === 66 || c === 67 || c === 68 || c === 69 || c === 83 || c === 84) return KIND.SLEET;
	if (c === 87 || c === 88 || c === 89 || c === 90) return KIND.HAIL;
	return KIND.RAIN;
}

function wetHour(g, i) {
	var k = kindOf(g.wmo_code[i], g.precip[i]);
	if (k === null) return null;
	var pop = g.pop[i];
	if (pop !== null && pop !== undefined && pop < WET_POP) return null;
	return k;
}

/* Kind of an episode: a storm hour wins, otherwise the most frequent kind
 * (ties go to the later, rarer kind: snow over rain over drizzle). */
function episodeKind(kinds) {
	var n = [0, 0, 0, 0, 0, 0];
	kinds.forEach(function (k) { n[k]++; });
	if (n[KIND.STORM]) return KIND.STORM;
	var best = 0;
	for (var k = 1; k < 5; k++) if (n[k] >= n[best]) best = k;
	return best;
}

function wetDay(d) {
	var k = kindOf(d.code, null);
	if (k === null) return null;
	if (d.pmax !== null && d.pmax !== undefined && d.pmax < DAY_POP) return null;
	if (d.psum !== null && d.psum !== undefined && d.psum < DAY_MM) return null;
	return k;
}

/**
 * @param {Object} g        finalised grid (time, wmo_code, precip, pop, wind/gust, valid_hours)
 * @param {number} nowSec
 * @param {number} thrBft   wind threshold in Beaufort (0 = off)
 * @param {Array}  [daily]  [{t, code, psum, pmax, wmax}] local-midnight rows
 * @param {string} [unit]   'fahrenheit' for °F (temperature change only)
 * @returns {{type, kind, bft, days, start, end}}
 */
/* Highest hourly temperature in [a, b) (°C) and how many hours had one. */
function dayMax(g, a, b, last) {
	var m = null, n = 0;
	for (var i = 0; i < last; i++) {
		var t = g.time[i], v = g.temp[i];
		if (t < a || t >= b || v === null || v === undefined) continue;
		n++;
		if (m === null || v > m) m = v;
	}
	return { max: m, n: n };
}

function compute(g, nowSec, thrBft, daily, unit) {
	var out = { type: TYPE.NONE, kind: 0, bft: 0, days: 0, start: 0, end: 0 };
	var nowSlot = Math.floor((nowSec - g.start) / 3600);
	if (nowSlot < 0 || nowSlot >= P.HOURS) return out;
	var last = Math.min(P.HOURS, g.valid_hours || P.HOURS); /* exclusive */
	var horizon = nowSec + DAYS * 86400;
	var hourlyEnd = g.time[last - 1] + 3600;

	/* 1-2: precipitation in the hourly data. */
	for (var i = nowSlot; i < last; i++) {
		if (g.time[i] >= horizon) break;
		if (wetHour(g, i) === null) continue;
		var kinds = [], j = i;
		while (j < last && wetHour(g, j) !== null) kinds.push(wetHour(g, j++));
		out.type = i === nowSlot ? TYPE.PRECIP_NOW : TYPE.PRECIP_NEXT;
		out.kind = episodeKind(kinds);
		out.start = g.time[i];
		out.end = j < last ? g.time[j] : hourlyEnd;
		/* Runs to the end of the hourly data: extend over wet days. */
		for (var r0 = 0; j >= last && daily && r0 < daily.length; r0++) {
			var d = daily[r0];
			if (d.t + 86400 <= out.end || d.t >= horizon) continue;
			if (d.t > out.end || wetDay(d) === null) break;
			out.end = d.t + 86400;
		}
		return out;
	}
	/* 2: precipitation in the daily rows beyond the hourly data. */
	var rows = (daily || []).filter(function (d) { return d.t + 86400 > hourlyEnd && d.t < horizon; });
	for (var r = 0; r < rows.length; r++) {
		var k = wetDay(rows[r]);
		if (k === null) continue;
		out.type = TYPE.PRECIP_NEXT;
		out.kind = k;
		out.start = Math.max(rows[r].t + 12 * 3600, hourlyEnd); /* midday: "tomorrow" / "in 3d" */
		out.end = rows[r].t + 86400;
		return out;
	}
	/* 3: wind, hourly then daily. */
	if (thrBft) {
		for (var h = nowSlot; h < last; h++) {
			var b = P.kmhToBft(P.windAt(g, h));
			if (b === null || b < thrBft) continue;
			var top = b, e = h;
			while (e < last) {
				var be = P.kmhToBft(P.windAt(g, e));
				if (be === null || be < thrBft) break;
				if (be > top) top = be;
				e++;
			}
			out.type = TYPE.WIND; out.bft = top; out.start = g.time[h]; out.end = e < last ? g.time[e] : hourlyEnd;
			return out;
		}
		for (var q = 0; q < rows.length; q++) {
			var bd = P.kmhToBft(rows[q].wmax);
			if (bd === null || bd < thrBft) continue;
			out.type = TYPE.WIND; out.bft = bd;
			out.start = Math.max(rows[q].t + 12 * 3600, hourlyEnd);
			out.end = rows[q].t + 86400;
			return out;
		}
	}
	/* 4: tomorrow much warmer or colder than today (daily highs). */
	var dt = new Date(nowSec * 1000);
	dt.setHours(0, 0, 0, 0);
	var m0 = dt.getTime() / 1000;
	dt.setDate(dt.getDate() + 1);
	var m1 = dt.getTime() / 1000;
	dt.setDate(dt.getDate() + 1);
	var m2 = dt.getTime() / 1000;
	var td = dayMax(g, m0, m1, last), tm = dayMax(g, m1, m2, last);
	if (td.n >= 6 && tm.n >= 18 && Math.abs(Math.round(tm.max) - Math.round(td.max)) >= TEMP_JUMP) {
		var f = unit === 'fahrenheit';
		out.type = TYPE.TEMP;
		out.kind = Math.max(-128, Math.min(127, Math.round(f ? tm.max * 9 / 5 + 32 : tm.max)));
		out.days = f ? 1 : 0;
		out.start = m1;
		out.end = m2;
		return out;
	}
	/* 5: dry for the days checked. */
	out.type = TYPE.DRY;
	var covered = rows.length ? Math.min(horizon, rows[rows.length - 1].t + 86400) : hourlyEnd;
	out.days = Math.max(1, Math.min(DAYS, Math.floor((covered - nowSec) / 86400 + 0.5)));
	return out;
}

/** 12-byte wire form. */
function pack(o) {
	function u32(v) { v = Math.max(0, Math.floor(v || 0)) >>> 0; return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
	return [o.type & 255, o.kind & 255, o.bft & 255, o.days & 255].concat(u32(o.start), u32(o.end));
}

module.exports = { TYPE: TYPE, KIND: KIND, DAYS: DAYS, TEMP_JUMP: TEMP_JUMP, kindOf: kindOf, compute: compute, pack: pack };
