/* Host test: node tools/test_calendar.js (4.1.0)
 * Calendar events from the Pebble app's calendar/event plugin source:
 * instance parsing, calendar-name rows, old Pebble apps without sources. */
var store = {};
global.localStorage = { getItem: function (k) { return k in store ? store[k] : null; },
	setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; },
	key: function (i) { return Object.keys(store)[i] || null; }, get length() { return Object.keys(store).length; } };
var NOW = Math.floor(Date.now() / 1000);
var pass = 0, fail = 0;
function check(name, got, want) {
	var ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++;
	console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n   got  ' + JSON.stringify(got) + '\n   want ' + JSON.stringify(want)));
}
function inst(id, cal, start, end, allDay) {
	return { instanceId: String(id), properties: { name: { shortText: { text: 'secret ' + id } },
		starts_at: { shortText: { text: '10:00' }, timestamp: { value: start } }, ends_at: { timestamp: { value: end } },
		all_day: { boolean: { value: !!allDay } }, calendar: { shortText: { text: cal } } } };
}
store['clay-settings'] = JSON.stringify({ SETTING_CALENDAR_SHOW: true, SETTING_TIMELINE_EVENT: '2',
	SETTING_CALENDAR_NAME_1: 'Work', SETTING_CALENDAR_COLOR_1: '1', SETTING_CALENDAR_COLOR_2: '7', SETTING_CALENDAR_PLACE_2: '2' });

/* ---- older Pebble app: no plugin sources → no events ---- */
global.Pebble = {};
var cal = require('../src/pkjs/calendar.js');
check('Old Pebble app: start() reports no source', cal.start(function () { }), false);
cal.fetchCalendarEvents({}, function (p) { check('Old Pebble app: no events', p.timeline_events, []); });

/* ---- plugin source ---- */
delete require.cache[require.resolve('../src/pkjs/calendar.js')];
var sub = null, changes = 0;
global.Pebble = { subscribeToSource: function (cfg) { sub = cfg; return { unsubscribe: function () { } }; } };
cal = require('../src/pkjs/calendar.js');
check('Subscribes to calendar/event', [cal.start(function () { changes++; }), sub.category, sub.item], [true, 'calendar', 'event']);
sub.onData({ pluginUuid: 'x', instances: [inst(0, 'Work', NOW + 3600, NOW + 5400), inst(1, 'Home', (NOW + 7200) * 1000, (NOW + 9000) * 1000),
	inst(2, 'Holidays', NOW + 86400, NOW + 2 * 86400, true)] });
check('Change callback on new data', changes, 1);
sub.onData({ pluginUuid: 'x', instances: [inst(0, 'Work', NOW + 3600, NOW + 5400), inst(1, 'Home', (NOW + 7200) * 1000, (NOW + 9000) * 1000),
	inst(2, 'Holidays', NOW + 86400, NOW + 2 * 86400, true)] });
check('No callback when unchanged', changes, 1);
check('Stored events keep no names', /secret/.test(store.cached_plugin_events), false);
cal.fetchCalendarEvents({}, function (p) {
	check('Named calendar; blank Calendar 2 takes the others (its colour, below); all-day skipped; ms scaled',
		p.timeline_events.map(function (e) { return [e.start - NOW, e.color, e.place]; }), [[3600, 1, 0], [7200, 7, 2]]);
});
store['clay-settings'] = JSON.stringify({ SETTING_CALENDAR_SHOW: false, SETTING_TIMELINE_EVENT: '2' });
cal.fetchCalendarEvents({}, function (p) { check('Toggle off: no events', p.timeline_events, []); });
store['clay-settings'] = JSON.stringify({ SETTING_CALENDAR_SHOW: true, SETTING_CALENDAR_COLOR_1: '4', SETTING_CALENDAR_PLACE_1: '2' });
cal.fetchCalendarEvents({}, function (p) {
	check('No names: every calendar in Calendar 1 colour/place',
		p.timeline_events.map(function (e) { return [e.color, e.place]; }), [[4, 2], [4, 2]]);
});
var mid = new Date(); mid.setHours(0, 0, 0, 0); mid.setDate(mid.getDate() + 1);
var m0 = Math.floor(mid.getTime() / 1000);
check('Midnight-to-midnight without flag counts as all-day', cal.isAllDay({ start: m0, end: m0 + 86400 }), true);
check('Timed event from midnight is not all-day', cal.isAllDay({ start: m0, end: m0 + 3600 }), false);
check('Row lookup is case-insensitive and trimmed', cal.rowFor(cal.getCalendarRows({ SETTING_CALENDAR_NAME_1: ' WORK ' }), 'work').color, 1);
check('All 3 named: unnamed calendars are skipped', cal.rowFor(cal.getCalendarRows({ SETTING_CALENDAR_NAME_1: 'A', SETTING_CALENDAR_NAME_2: 'B', SETTING_CALENDAR_NAME_3: 'D' }), 'C'), null);
check('Calendar 2 named, 1 blank: 1 takes the others', cal.getCalendarRows({ SETTING_CALENDAR_NAME_2: 'B' }).map(function (r) { return [r.name, r.color]; }), [['b', 7], ['', 1]]);
check('Hidden catch-all drops the others', (function () {
	var out = cal.eventsForWatch([{ start: NOW + 60, end: NOW + 120, calendar: 'Home' }, { start: NOW + 60, end: NOW + 120, calendar: 'Work' }],
		{ SETTING_CALENDAR_NAME_1: 'Work', SETTING_CALENDAR_PLACE_2: '3' }, { windowStart: NOW - 3600, windowEnd: NOW + 3600 });
	return out.map(function (e) { return e.color; });
})(), [1]);
check('Hidden named calendar is dropped too', cal.eventsForWatch([{ start: NOW + 60, end: NOW + 120, calendar: 'Work' }],
	{ SETTING_CALENDAR_NAME_1: 'Work', SETTING_CALENDAR_PLACE_1: '3' }, { windowStart: NOW - 3600, windowEnd: NOW + 3600 }).length, 0);
check('Alarm toggle packs colour and place', cal.packAlarmRows({ SETTING_ALARM_SHOW: true, SETTING_ALARM_COLOR: '4', SETTING_ALARM_PLACE: '1' }), 0x94);
check('Alarm off packs nothing', cal.packAlarmRows({ SETTING_ALARM_COLOR: '4' }), 0);

/* ---- migration from the old rows ---- */
var settings = require('../src/pkjs/settings.js');
var m = settings.migrateCalendarSettings({ SETTING_TIMELINE_EVENT: '1',
	SETTING_CALENDAR_SOURCE_1: '1', SETTING_CALENDAR_COLOR_1: '11', SETTING_CALENDAR_PLACE_1: '2',
	SETTING_CALENDAR_NAME_2: '', SETTING_CALENDAR_COLOR_2: '7',
	SETTING_CALENDAR_NAME_3: 'Work', SETTING_CALENDAR_COLOR_3: '2', SETTING_CALENDAR_PLACE_3: '1' });
check('Migrate: alarm row → alarm toggle with its colour/place', [m.SETTING_ALARM_SHOW, m.SETTING_ALARM_COLOR, m.SETTING_ALARM_PLACE], [true, '11', '2']);
check('Migrate: named row → Calendar 1, blank row → Calendar 2 (catch-all, its colour)',
	[m.SETTING_CALENDAR_NAME_1, m.SETTING_CALENDAR_COLOR_1, m.SETTING_CALENDAR_PLACE_1, m.SETTING_CALENDAR_NAME_2, m.SETTING_CALENDAR_COLOR_2, m.SETTING_CALENDAR_PLACE_2, m.SETTING_CALENDAR_SHOW, m.SETTING_TIMELINE_EVENT],
	['Work', '2', '1', '', '7', '0', true, '1']);
m = settings.migrateCalendarSettings({ SETTING_CALENDAR_NAME_1: 'A', SETTING_CALENDAR_NAME_2: 'B', SETTING_CALENDAR_SOURCE_3: '1' });
check('Migrate: two names + alarm row (no blank) → row 3 Hidden (others stay skipped)', m.SETTING_CALENDAR_PLACE_3, '3');
check('Migrate: source keys dropped', 'SETTING_CALENDAR_SOURCE_1' in m, false);
m = settings.migrateCalendarSettings({ SETTING_TIMELINE_EVENT: '0', SETTING_CALENDAR_COLOR_1: '5' });
check('Migrate: Off → toggle off, all calendars in row colour', [m.SETTING_CALENDAR_SHOW, m.SETTING_TIMELINE_EVENT, m.SETTING_CALENDAR_NAME_1, m.SETTING_CALENDAR_COLOR_1, m.SETTING_CALENDAR_PLACE_1, m.SETTING_ALARM_SHOW], [false, '2', '', '5', '0', false]);
m = settings.migrateCalendarSettings({ SETTING_CALENDAR_SHOW: true, SETTING_CALENDAR_NAME_1: 'Work', SETTING_CALENDAR_PLACE_2: '2', SETTING_CALENDAR_OTHER: true });
check('Interim "Other calendars" on → blank Calendar 2 keeps its position, key dropped', [m.SETTING_CALENDAR_PLACE_2, 'SETTING_CALENDAR_OTHER' in m], ['2', false]);
m = settings.migrateCalendarSettings({ SETTING_CALENDAR_SHOW: true, SETTING_CALENDAR_NAME_1: 'Work', SETTING_CALENDAR_OTHER: false });
check('Interim "Other calendars" off → blank Calendar 2 set to Hidden', m.SETTING_CALENDAR_PLACE_2, '3');
m = settings.migrateCalendarSettings({ SETTING_CALENDAR_SHOW: true, SETTING_CALENDAR_SOURCE_1: '1' });
check('Migrate runs once', m.SETTING_CALENDAR_SOURCE_1, '1');
check('Fresh install: nothing added', settings.migrateCalendarSettings({ SETTING_FORECAST_HOURS: '24' }), { SETTING_FORECAST_HOURS: '24' });
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
