/**
 * Carbon Ion — calendar events for the timeline and the line above the clock.
 *
 * 4.1.0: events come from the Pebble app's calendar plugin
 * (Pebble.subscribeToSource, category "calendar", item "event"): the phone's
 * own calendars, no links. Older Pebble apps have no such source; the face
 * then shows no calendar events. The ICS link reader this replaced is
 * described in docs/ics-calendar.md.
 *
 * Calendar rows in the settings: a calendar name (blank = every calendar
 * not named in another row), a colour and a place on the track; or "Next
 * alarm" (packAlarmRows). The plugin has no colour per calendar.
 *
 * @license GPL-3.0-or-later
 */
var C = require('./constants');
var eventLog = require('./eventlog');
var settings = require('./settings');
var MAX_TIMELINE_EVENTS = C.MAX_TIMELINE_EVENTS;
var getStringSetting = settings.getStringSetting, getBoolSetting = settings.getBoolSetting;
var readClaySettings = settings.readClaySettings, getForecastHoursFromSettings = settings.getForecastHoursFromSettings;

var EVENTS_KEY = 'cached_plugin_events';
var SOURCE_LIMIT = 30;          /* soonest events asked of the plugin */
var ROWS = 3;
var ROW_COLOR_DEFAULTS = [1, 7, 2];

/** Timed events nearest/overlapping now first, then all-day; start order. */
function pickNearest(events, cap, nowSec) {
	nowSec = nowSec || Math.floor(Date.now() / 1000);
	function gap(e) {
		if (e.start <= nowSec && e.end >= nowSec) return 0;
		return e.start > nowSec ? e.start - nowSec : nowSec - e.end;
	}
	function byGap(a, b) { return gap(a) - gap(b); }
	var timed = events.filter(function (e) { return !e.allDay; }).sort(byGap);
	var allDay = events.filter(function (e) { return e.allDay; }).sort(byGap);
	var picked = timed.concat(allDay).slice(0, cap);
	picked.sort(function (a, b) { return a.start - b.start; });
	return picked;
}

function getCalendarColorSetting(s, key, fallback) {
	var n = parseInt(getStringSetting(s, key, String(fallback)), 10);
	if (isNaN(n) || n < 0 || n > 15) return fallback;
	return n;
}

/** 0=on timeline, 1=above, 2=below */
function getCalendarPlaceSetting(s, key, fallback) {
	var n = parseInt(getStringSetting(s, key, String(fallback)), 10);
	if (isNaN(n) || n < 0 || n > 2) return fallback;
	return n;
}

/** Row i (0-based) set to "Next alarm" in Clay. */
function isAlarmRow(s, i) {
	return parseInt(getStringSetting(s, 'SETTING_CALENDAR_SOURCE_' + (i + 1), '0'), 10) === 1;
}

/** Pack per-row alarm info for the watch: byte i = 0x80 | place<<4 | color. */
function packAlarmRows(s) {
	var v = 0;
	for (var i = 0; i < ROWS; i++) {
		if (!isAlarmRow(s, i)) continue;
		var c = getCalendarColorSetting(s, 'SETTING_CALENDAR_COLOR_' + (i + 1), ROW_COLOR_DEFAULTS[i]);
		var p = getCalendarPlaceSetting(s, 'SETTING_CALENDAR_PLACE_' + (i + 1), 0);
		v |= ((0x80 | (p << 4) | c) << (8 * i));
	}
	return v | 0;
}

function normName(n) { return String(n || '').trim().toLowerCase(); }

/** Calendar rows: [{name (normalised, '' = the rest), color, place}]. */
function getCalendarRows(s) {
	var rows = [];
	for (var i = 0; i < ROWS; i++) {
		if (isAlarmRow(s, i)) continue;
		rows.push({
			name: normName(getStringSetting(s, 'SETTING_CALENDAR_NAME_' + (i + 1), '')),
			color: getCalendarColorSetting(s, 'SETTING_CALENDAR_COLOR_' + (i + 1), ROW_COLOR_DEFAULTS[i]),
			place: getCalendarPlaceSetting(s, 'SETTING_CALENDAR_PLACE_' + (i + 1), 0),
		});
	}
	return rows;
}

/** Row for a calendar name: the row naming it, else the first blank row. */
function rowFor(rows, calName) {
	var n = normName(calName), blank = null;
	for (var i = 0; i < rows.length; i++) {
		if (rows[i].name && rows[i].name === n) return rows[i];
		if (!rows[i].name && !blank) blank = rows[i];
	}
	return blank;
}

function getTimelineEventWindow() {
	var nowSec = Math.floor(Date.now() / 1000);
	var forecastHours = getForecastHoursFromSettings();
	var pastHours = Math.floor((forecastHours + 4) / 8);
	/* Wrist-flick cycling can set any range up to 48 h on the watch; send
	 * events covering the widest one. */
	try {
		var cs = JSON.parse(localStorage.getItem('clay-settings') || '{}');
		var flickOn = getBoolSetting(cs, 'SETTING_WRIST_FLICK', false);
		var flickRange = getStringSetting(cs, 'SETTING_FLICK_ACTION', '0') !== '1';
		if (flickOn && flickRange) {
			forecastHours = 48;
			pastHours = 6;
		}
	} catch (e) { }
	return {
		windowStart: nowSec - pastHours * 3600,
		windowEnd: nowSec + forecastHours * 3600,
	};
}

/* ---- plugin source ---- */

/* Timestamp property in seconds (a value in ms is scaled down). */
function stampOf(prop) {
	var v = prop && prop.timestamp ? Number(prop.timestamp.value) : NaN;
	if (isNaN(v)) return null;
	return v > 1e11 ? Math.floor(v / 1000) : Math.floor(v);
}
function textOf(prop) {
	if (!prop) return '';
	if (prop.shortText && prop.shortText.text !== undefined) return String(prop.shortText.text);
	if (prop.longText && prop.longText.text !== undefined) return String(prop.longText.text);
	return '';
}

/** Plugin instances → [{start, end, allDay, calendar}] (no names or places kept). */
function parseInstances(instances) {
	var out = [];
	(instances || []).forEach(function (inst) {
		var p = inst && inst.properties;
		if (!p) return;
		var start = stampOf(p.starts_at);
		if (start === null) return;
		var end = stampOf(p.ends_at);
		if (end === null || end < start) end = start;
		out.push({ start: start, end: end, allDay: !!(p.all_day && p.all_day.boolean && p.all_day.boolean.value),
			calendar: textOf(p.calendar) });
	});
	return out;
}

function readStoredEvents() {
	try {
		var v = JSON.parse(localStorage.getItem(EVENTS_KEY) || 'null');
		return Array.isArray(v) ? v : null;
	} catch (e) { return null; }
}
function storeEvents(evs) {
	try { localStorage.setItem(EVENTS_KEY, JSON.stringify(evs)); } catch (e) { }
}
function clearCalEventCaches() {
	try { localStorage.removeItem(EVENTS_KEY); } catch (e) { }
}

var s_sub = null;
var s_supported = null;
/**
 * Subscribe to the calendar source (once). onChange() runs when the events
 * differ from the stored ones. Returns false when the Pebble app has no
 * plugin sources (older app): no calendar events are shown then.
 */
function start(onChange) {
	if (s_sub) return true;
	var api = typeof Pebble !== 'undefined' && Pebble && typeof Pebble.subscribeToSource === 'function';
	s_supported = !!api;
	if (!api) {
		clearCalEventCaches();
		eventLog.log('cal_none', 'Pebble app has no calendar source');
		return false;
	}
	try {
		s_sub = Pebble.subscribeToSource({
			category: 'calendar', item: 'event', limit: SOURCE_LIMIT,
			onData: function (env) {
				var evs = parseInstances(env && env.instances);
				var before = JSON.stringify(readStoredEvents() || []);
				storeEvents(evs);
				eventLog.aggregate('cal_ok', 'n=' + evs.length);
				console.log('Carbon: calendar events n=' + evs.length);
				if (before !== JSON.stringify(evs) && onChange) onChange();
			},
			onError: function (err) {
				eventLog.log('cal_err', String((err && (err.code || err.message)) || 'error').slice(0, 60));
			},
		});
	} catch (e) {
		s_sub = null;
		s_supported = false;
		eventLog.log('cal_err', String(e && e.message || e).slice(0, 60));
		return false;
	}
	return true;
}

/**
 * Events for the watch in the timeline window, with row colour and place.
 *
 * @param {Array}  events  [{start, end, allDay, calendar}]
 * @param {Object} s       Clay settings
 * @returns {{start,end,allDay,color,place}[]}
 */
function eventsForWatch(events, s, win) {
	var rows = getCalendarRows(s);
	var out = [];
	(events || []).forEach(function (e) {
		if (!(e.start < win.windowEnd && e.end > win.windowStart)) return;
		var row = rowFor(rows, e.calendar);
		if (!row) return;
		out.push({ start: e.start, end: e.end, allDay: !!e.allDay, color: row.color, place: row.place });
	});
	return pickNearest(out, MAX_TIMELINE_EVENTS);
}

/** Fill payload.timeline_events from the stored plugin events. */
function fetchCalendarEvents(payload, callback) {
	var s = readClaySettings();
	var mode = parseInt(getStringSetting(s, 'SETTING_TIMELINE_EVENT', '1'), 10);
	if (mode === 0 || s_supported === false) {
		payload.timeline_events = [];
		callback(payload);
		return;
	}
	payload.timeline_events = eventsForWatch(readStoredEvents() || [], s, getTimelineEventWindow());
	callback(payload);
}

module.exports = {
	start: start, fetchCalendarEvents: fetchCalendarEvents, packAlarmRows: packAlarmRows,
	getCalendarRows: getCalendarRows, rowFor: rowFor, parseInstances: parseInstances,
	eventsForWatch: eventsForWatch, pickNearest: pickNearest,
	getTimelineEventWindow: getTimelineEventWindow, clearCalEventCaches: clearCalEventCaches,
};
