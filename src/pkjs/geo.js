/**
 * Carbon Weather — last known coordinates from the weather cache.
 * (1.0.0: the reverse-geocode name cache is gone; no city name lookup.)
 *
 * @license GPL-3.0-or-later
 */
var wxsend = require('./wxsend');

/**
 * Extract last-known coordinates from weather cache payload.
 *
 * @returns {{lat:number,lon:number}|null}
 */
function getLastKnownCoordsFromCache() {
	var cache = wxsend.readCache();
	if (!cache || !cache.payload) return null;
	var lat = cache.payload.lat;
	var lon = cache.payload.lon;
	if (!isFinite(lat) || !isFinite(lon)) return null;
	return { lat: lat, lon: lon };
}

module.exports = { getLastKnownCoordsFromCache: getLastKnownCoordsFromCache };
