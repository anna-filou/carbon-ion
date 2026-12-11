/**
 * Carbon Weather — "Welcome to <city>" after a move (1.0.0).
 *
 * The phone keeps an anchor: the place of the last welcome (or of the first
 * fetch). When a fetch's location is more than MOVE_KM from it, the city name
 * is looked up once (BigDataCloud's free client-side reverse geocoding, no
 * key) and the watch shows "Welcome to <city>" for SHOW_SEC. Small moves,
 * or many small steps, never trigger it: the anchor moves only on a jump.
 *
 * @license GPL-3.0-or-later
 */
var STORE = 'carbon.welcome.v1';
var MOVE_KM = 25;
var SHOW_SEC = 3600;
var GEOCODE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

function distanceKm(lat1, lon1, lat2, lon2) {
	var r = Math.PI / 180, dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
	var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
		Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
	return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function read() {
	try { var v = JSON.parse(localStorage.getItem(STORE) || 'null'); return v && isFinite(v.lat) && isFinite(v.lon) ? v : null; } catch (e) { return null; }
}
function write(v) { try { localStorage.setItem(STORE, JSON.stringify(v)); } catch (e) { } }

/** What the watch gets now: {name, until} (name '' and until 0 when none). */
function current(st, nowSec) {
	return st && st.name && st.until > nowSec ? { name: st.name, until: st.until } : { name: '', until: 0 };
}

/**
 * Check a fetch's location; calls back with {name, until}.
 *
 * @param {number}   lat, lon
 * @param {boolean}  enabled  the "Welcome to a new city" setting
 * @param {Function} get      get(url, cb(err, text)) — network fetch
 * @param {string}   lang     locality language for the name
 * @param {number}   nowSec
 */
function check(lat, lon, enabled, get, lang, nowSec, cb) {
	var st = read();
	if (!isFinite(lat) || !isFinite(lon)) { cb(current(st, nowSec)); return; }
	if (!st) { write({ lat: lat, lon: lon, name: '', until: 0 }); cb(current(null, nowSec)); return; }
	if (distanceKm(st.lat, st.lon, lat, lon) < MOVE_KM) { cb(enabled ? current(st, nowSec) : current(null, nowSec)); return; }
	if (!enabled) { write({ lat: lat, lon: lon, name: '', until: 0 }); cb(current(null, nowSec)); return; }
	var url = GEOCODE_URL + '?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=' + encodeURIComponent(lang || 'en');
	get(url, function (err, text) {
		var name = '';
		if (!err) {
			try {
				var j = JSON.parse(text);
				name = String((j && (j.city || j.locality || j.principalSubdivision)) || '').trim();
			} catch (e) { name = ''; }
		}
		var next = { lat: lat, lon: lon, name: name, until: name ? nowSec + SHOW_SEC : 0 };
		write(next);
		cb(current(next, nowSec));
	});
}

module.exports = { check: check, distanceKm: distanceKm, MOVE_KM: MOVE_KM, SHOW_SEC: SHOW_SEC, STORE: STORE };
