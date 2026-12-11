/* Host test: node tools/test_welcome.js (1.0.0)
 * "Welcome to <city>": anchor, 25 km threshold, one lookup per move, 1 h. */
var store = {};
global.localStorage = { getItem: function (k) { return k in store ? store[k] : null; },
	setItem: function (k, v) { store[k] = String(v); }, removeItem: function (k) { delete store[k]; } };
var W = require('../src/pkjs/welcome.js');
var pass = 0, fail = 0;
function check(name, got, want) {
	var ok = JSON.stringify(got) === JSON.stringify(want); ok ? pass++ : fail++;
	console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n   got  ' + JSON.stringify(got) + '\n   want ' + JSON.stringify(want)));
}
var calls = [];
function get(reply) { return function (url, cb) { calls.push(url); cb(reply[0], reply[1]); }; }
var ok = get([null, JSON.stringify({ city: 'Berlin', locality: 'Mitte' })]);
var T = 1700000000, out;
function run(lat, lon, en, g, t) { W.check(lat, lon, en, g, 'en', t, function (w) { out = w; }); return out; }

check('First fetch: no welcome, no lookup', [run(47.37, 8.54, true, ok, T), calls.length], [{ name: '', until: 0 }, 0]);
check('Small move (10 km): nothing', [run(47.45, 8.6, true, ok, T + 60), calls.length], [{ name: '', until: 0 }, 0]);
check('Big move (Zürich → Berlin): welcome for 1 h, one lookup', [run(52.52, 13.40, true, ok, T + 3600), calls.length],
	[{ name: 'Berlin', until: T + 7200 }, 1]);
check('Lookup URL is BigDataCloud client API', /^https:\/\/api\.bigdatacloud\.net\/data\/reverse-geocode-client\?latitude=52\.52&longitude=13\.4&localityLanguage=en$/.test(calls[0]), true);
check('Next fetch nearby within the hour: still shown, no new lookup', [run(52.53, 13.41, true, ok, T + 5400), calls.length],
	[{ name: 'Berlin', until: T + 7200 }, 1]);
check('After the hour: gone', run(52.53, 13.41, true, ok, T + 7300), { name: '', until: 0 });
check('Lookup fails: no welcome, anchor still moves', [run(48.14, 11.58, true, get(['HTTP 500', null]), T + 9000), JSON.parse(store[W.STORE]).lat],
	[{ name: '', until: 0 }, 48.14]);
calls = [];
check('Setting off: no lookup on a move, anchor moves', [run(50.11, 8.68, false, ok, T + 9999), calls.length, JSON.parse(store[W.STORE]).lat],
	[{ name: '', until: 0 }, 0, 50.11]);
check('Distance Zürich–Berlin ≈ 670 km', Math.round(W.distanceKm(47.37, 8.54, 52.52, 13.40) / 10) * 10, 670);
console.log(pass + '/' + (pass + fail) + ' passed');
process.exit(fail ? 1 : 0);
