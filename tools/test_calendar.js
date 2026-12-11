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
store['clay-settings'] = JSON.stringify({ SETTING_TIMELINE_EVENT: '2',
	SETTING_CALENDAR_NAME_1: 'Work', SETTING_CALENDAR_COLOR_1: '1',
	SETTING_CALENDAR_NAME_2: '', SETTING_CALENDAR_COLOR_2: '7', SETTING_CALENDAR_PLACE_2: '1',
	SETTING_CALENDAR_SOURCE_3: '1' });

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
	check('Rows: named row, blank row catches the rest, ms timestamps scaled',
		p.timeline_events.map(function (e) { return [e.start - NOW, e.color, e.place]; }), [[3600, 1, 0], [7200, 7, 1]]);
});
check('Row lookup is case-insensitive and trimmed', cal.rowFor(cal.getCalendarRows({ SETTING_CALENDAR_NAME_1: ' WORK ' }), 'work').color, 1);
check('No blank row: unnamed calendars are skipped', cal.rowFor(cal.getCalendarRows({ SETTING_CALENDAR_NAME_1: 'A', SETTING_CALENDAR_NAME_2: 'B', SETTING_CALENDAR_SOURCE_3: '1' }), 'C'), null);
check('Alarm row packs, calendar rows do not', cal.packAlarmRows({ SETTING_CALENDAR_SOURCE_3: '1', SETTING_CALENDAR_COLOR_3: '4' }) >>> 0, (0x84 << 16) >>> 0);
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
