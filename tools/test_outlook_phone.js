/* Host test: node tools/test_outlook_phone.js (4.1.0)
 * Phone-side outlook (line above the clock) and its 12-byte wire form. */
var P = require('../src/pkjs/weather/provider.js');
var O = require('../src/pkjs/weather/outlook.js');
var pass = 0, fail = 0;
function check(name, got, want) {
	var ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++;
	console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n   got  ' + JSON.stringify(got) + '\n   want ' + JSON.stringify(want)));
}
var NOW = P.gridStart(1797000000) + P.PAST * 3600 + 1800; /* half past a local hour */
function grid() {
	var g = P.emptyGrid('openmeteo', NOW);
	for (var i = 0; i < 72; i++) { g.temp[i] = 10; g.wmo_code[i] = 2; g.precip[i] = 0; g.pop[i] = 5; }
	g.wind = P.nulls(); for (var j = 0; j < 72; j++) g.wind[j] = 10;
	g.valid_hours = 60;
	return g;
}
var g = grid(), ns = Math.floor((NOW - g.start) / 3600);
function rel(o) { return [o.type, o.kind, o.bft, o.days, o.start ? (o.start - NOW) / 3600 : 0, o.end ? (o.end - NOW) / 3600 : 0]; }
var day0 = g.time[ns] - 0; /* not a local midnight; daily rows only need t */

check('Dry, hourly only: days from the hourly data', rel(O.compute(g, NOW, 6, null)), [O.TYPE.DRY, 0, 0, 2, 0, 0]);
for (var i = ns + 4; i < ns + 8; i++) { g.wmo_code[i] = 61; g.pop[i] = 70; g.precip[i] = 1; }
check('Rain coming in 3.5 h, for 4 h', rel(O.compute(g, NOW, 6, null)), [O.TYPE.PRECIP_NEXT, O.KIND.RAIN, 0, 0, 3.5, 7.5]);
g.pop[ns + 4] = 20;
check('An hour under 30 % chance is dry', rel(O.compute(g, NOW, 6, null))[4], 4.5);
g.wmo_code[ns] = 53; g.pop[ns] = 80; g.precip[ns] = 0.3;
check('Drizzle now (started at the hour top)', rel(O.compute(g, NOW, 6, null)), [O.TYPE.PRECIP_NOW, O.KIND.DRIZZLE, 0, 0, -0.5, 0.5]);
g = grid();
for (var k = ns + 2; k < ns + 5; k++) { g.wmo_code[k] = k === ns + 3 ? 95 : 61; g.pop[k] = 60; }
check('A storm hour makes the episode a storm', O.compute(g, NOW, 6, null).kind, O.KIND.STORM);
g = grid();
for (var s = ns + 1; s < ns + 4; s++) { g.wmo_code[s] = 73; g.pop[s] = 90; }
g.wmo_code[ns + 4] = 61; g.pop[ns + 4] = 90;
check('Mostly snow is snow', O.compute(g, NOW, 6, null).kind, O.KIND.SNOW);

g = grid();
var end = g.time[59] + 3600;
var daily = [];
for (var d = 0; d < 8; d++) daily.push({ t: day0 - 12 * 3600 + d * 86400, code: 3, psum: 0, pmax: 10, wmax: 15 });
check('Dry for 7 days with daily rows', rel(O.compute(g, NOW, 6, daily)).slice(0, 4), [O.TYPE.DRY, 0, 0, 7]);
daily[4] = { t: daily[4].t, code: 71, psum: 4, pmax: 70, wmax: 15 };
var od = O.compute(g, NOW, 6, daily);
check('Snow from the daily rows, at midday of that day', [od.type, od.kind, od.start === daily[4].t + 12 * 3600], [O.TYPE.PRECIP_NEXT, O.KIND.SNOW, true]);
daily[4].pmax = 35;
check('Daily chance under 40 % is dry', O.compute(g, NOW, 6, daily).type, O.TYPE.DRY);

g.wind[ns + 9] = 52; g.wind[ns + 10] = 65; g.wind[ns + 11] = 40;
check('No rain, wind 7-8 Bft in 8.5 h (max over the episode)', rel(O.compute(g, NOW, 6, daily)), [O.TYPE.WIND, 0, 8, 0, 8.5, 11.5]);
check('Wind off: dry', O.compute(g, NOW, 0, daily).type, O.TYPE.DRY);
g = grid(); daily[6].wmax = 80;
var ow = O.compute(g, NOW, 6, daily);
check('Gale from the daily rows', [ow.type, ow.bft], [O.TYPE.WIND, 9]);

var pk = O.pack({ type: 2, kind: 1, bft: 0, days: 0, start: 0x01020304, end: 0xA0B0C0D0 });
check('Wire: 12 bytes, little-endian times', pk, [2, 1, 0, 0, 4, 3, 2, 1, 0xD0, 0xC0, 0xB0, 0xA0]);
var wx = require('../src/pkjs/wxsend.js');
var dict = wx.buildWeatherDict({ fetch_time: NOW, outlook: pk, wind_bft: [7, 8] });
check('wxsend sends WEATHER_OUTLOOK and WEATHER_WIND_BFT', [dict.WEATHER_OUTLOOK, dict.WEATHER_WIND_BFT.slice(0, 3), dict.WEATHER_WIND_BFT.length], [pk, [7, 8, 0], 72]);
/* 4.1.0: tomorrow's high far from today's (lower priority than weather). */
(function () {
	function local(off) { var d = new Date(NOW * 1000); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off); return d.getTime() / 1000; }
	var m1 = local(1), m2 = local(2);
	function tg(today, tmw) {
		var x = grid();
		for (var i = 0; i < 72; i++) x.temp[i] = x.time[i] >= m1 && x.time[i] < m2 ? tmw : today;
		x.valid_hours = 72;
		return x;
	}
	var o = O.compute(tg(20, 30), NOW, 6, null);
	check('Tomorrow 10 °C warmer: TEMP 30, tomorrow', [o.type, o.kind, o.days, o.start, o.end], [O.TYPE.TEMP, 30, 0, m1, m2]);
	o = O.compute(tg(12, 3), NOW, 6, null);
	check('Tomorrow 9 °C colder: TEMP 3', [o.type, o.kind], [O.TYPE.TEMP, 3]);
	check('7 °C change: no TEMP', O.compute(tg(20, 27), NOW, 6, null).type, O.TYPE.DRY);
	o = O.compute(tg(10, -2), NOW, 6, null, 'fahrenheit');
	check('Fahrenheit: kind in °F, days 1, packs signed', [o.kind, o.days, O.pack(o)[1]], [28, 1, 28]);
	check('Negative high packs as int8', O.pack(O.compute(tg(10, -2), NOW, 6, null))[1], 254);
	var w = tg(20, 30);
	for (var k = ns + 2; k < ns + 5; k++) { w.wmo_code[k] = 61; w.pop[k] = 80; }
	check('Rain wins over a temperature change', O.compute(w, NOW, 6, null).type, O.TYPE.PRECIP_NEXT);
	w = tg(20, 30); for (var j = 0; j < 72; j++) w.wind[j] = 45;
	check('Wind wins over a temperature change', O.compute(w, NOW, 6, null).type, O.TYPE.WIND);
})();

console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
