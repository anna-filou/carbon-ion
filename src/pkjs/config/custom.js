/**
 * Clay custom function.
 */

module.exports = function () {
	var clayConfig = this;

	function normalizeBool(value) {
		if (value === 'false' || value === '0' || value === 0) return false;
		if (value === 'true' || value === '1' || value === 1) return true;
		return !!value;
	}

	function isBlank(value) {
		return value === null || value === undefined || String(value).trim() === '';
	}

	/**
	 * Controls visibility of static coordinate inputs and pre-fills them from
	 * userData when static mode is enabled and fields are blank.
	 */
	function applyStaticLocationVisibility() {
		var useStaticItem = clayConfig.getItemByMessageKey('SETTING_USE_STATIC_LOCATION');
		var latItem = clayConfig.getItemByMessageKey('SETTING_STATIC_LAT');
		var lonItem = clayConfig.getItemByMessageKey('SETTING_STATIC_LON');
		if (!useStaticItem || !latItem || !lonItem) return;

		var useStatic = normalizeBool(useStaticItem.get());
		if (!useStatic) {
			latItem.hide();
			lonItem.hide();
			return;
		}

		latItem.show();
		lonItem.show();

		var userData = clayConfig.meta.userData || {};
		if (isBlank(latItem.get()) && userData.lastKnownLat !== undefined && userData.lastKnownLat !== null) {
			latItem.set(String(userData.lastKnownLat));
		}
		if (isBlank(lonItem.get()) && userData.lastKnownLon !== undefined && userData.lastKnownLon !== null) {
			lonItem.set(String(userData.lastKnownLon));
		}
	}

	/**
	 * Controls visibility of location name override.
	 */
	function applyGeocodeVisibility() {
		var geocodeEnabledItem = clayConfig.getItemByMessageKey('SETTING_GEOCODE_ENABLED');
		var locationOverrideItem = clayConfig.getItemByMessageKey('SETTING_LOCATION_OVERRIDE');
		if (!geocodeEnabledItem || !locationOverrideItem) return;

		var geocodeEnabled = normalizeBool(geocodeEnabledItem.get());
		if (geocodeEnabled) {
			locationOverrideItem.hide();
			return;
		}

		locationOverrideItem.show();
	}

	/**
	 * Controls visibility of developer-oriented advanced options.
	 */
	function applyAdvancedVisibility() {
		var showAdvancedItem = clayConfig.getItemByMessageKey('SETTING_SHOW_ADVANCED_OPTIONS');
		var clearCacheItem = clayConfig.getItemByMessageKey('SETTING_CLEAR_CACHE');
		if (!showAdvancedItem || !clearCacheItem) return;

		if (normalizeBool(showAdvancedItem.get())) {
			clearCacheItem.show();
			return;
		}

		clearCacheItem.hide();
	}

	/* Provider capabilities come from weather/caps.js through userData
	 * (single source of truth; Clay's custom function can't require modules).
	 * The fallback only keeps the page usable if userData is missing. */
	var ud = (clayConfig.meta && clayConfig.meta.userData) || {};
	var CAPS = ud.wxCaps || { openmeteo: { label: 'Open-Meteo', layers: true, horizon: 60, key: false, minInterval: 15, src: 'Open-Meteo.com (CC BY 4.0)' } };
	var MODEL_SRC = { meteoswiss_icon_ch1: 'MeteoSwiss', meteoswiss_icon_ch2: 'MeteoSwiss', icon_d2: 'DWD',
		geosphere_arome_austria: 'GeoSphere Austria', knmi_harmonie_arome_europe: 'KNMI',
		dmi_harmonie_arome_europe: 'DMI', meteofrance_arome_france_hd: 'Météo-France', ecmwf_ifs: 'ECMWF' };

	function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
	function pad2(n) { return (n < 10 ? '0' : '') + n; }

	/* Hide/disable <option>s of a Clay select; keeps the value valid. */
	function limitOptions(item, allow) {
		if (!item || !item.$manipulatorTarget) return;
		var sel = item.$manipulatorTarget[0];
		if (!sel || !sel.options) return;
		var best = null, first = null;
		for (var i = 0; i < sel.options.length; i++) {
			var o = sel.options[i], ok = allow(o.value);
			o.disabled = !ok; o.hidden = !ok; o.style.display = ok ? '' : 'none';
			if (ok) { best = o.value; if (first === null) first = o.value; }
		}
		if (!allow(String(item.get())) && best !== null) item.set(best);
	}
	/* 3.1.2: the user's own refresh choice, restored when a provider that
	 * forced a higher minimum is switched away. */
	var userInterval = null, forcingInterval = false;
	/* For minimum-type limits (refresh): bump to the smallest allowed. */
	function limitMin(item, min) {
		if (!item || !item.$manipulatorTarget) return;
		var sel = item.$manipulatorTarget[0];
		if (!sel || !sel.options) return;
		var lowest = null;
		for (var i = 0; i < sel.options.length; i++) {
			var o = sel.options[i], ok = Number(o.value) >= min;
			o.disabled = !ok; o.hidden = !ok; o.style.display = ok ? '' : 'none';
			if (ok && (lowest === null || Number(o.value) < Number(lowest))) lowest = o.value;
		}
		if (userInterval === null) userInterval = String(item.get());
		var want = Number(userInterval) >= min ? userInterval : lowest;
		if (want !== null && String(item.get()) !== String(want)) {
			forcingInterval = true;
			try { item.set(want); } finally { forcingInterval = false; }
		}
	}
	/* 3.1.2: plain-language fallback warning from the last recorded problem. */
	function fallbackText(le) {
		var m = /^fallback:\s*(\w+)[: ]\s*(.*)$/.exec(String(le.msg || ''));
		if (!m) return '';
		var lbl = (CAPS[m[1]] && CAPS[m[1]].label) || m[1], why = m[2];
		var reason = /no API key/.test(why) ? 'has no API key' :
			/key\/quota rejected/.test(why) ? 'rejected the API key (wrong key or quota used up)' :
			/outside/.test(why) ? 'does not cover this location' : 'could not be reached';
		var de = new Date(le.t);
		return '<br><b>⚠ ' + pad2(de.getHours()) + ':' + pad2(de.getMinutes()) + ': ' + esc(lbl) + ' ' + reason +
			', so Open-Meteo data is shown instead.</b>' + (/key/.test(reason) ? ' Check the API key above.' : '');
	}

	/** Adapt every weather-dependent setting to the provider's real limits. */
	function applyProviderVisibility() {
		var prov = clayConfig.getItemByMessageKey('SETTING_WEATHER_PROVIDER');
		if (!prov) return;
		var v = String(prov.get());
		var c = CAPS[v] || CAPS.openmeteo;
		var key = clayConfig.getItemByMessageKey('SETTING_WEATHER_API_KEY');
		var model = clayConfig.getItemByMessageKey('SETTING_OM_MODEL');
		var onecall = clayConfig.getItemByMessageKey('SETTING_OWM_ONECALL');
		var hint = clayConfig.getItemById('wx_keyhint');
		var notes = clayConfig.getItemById('wx_notes');
		var attr = clayConfig.getItemById('wx_attribution');
		if (key) { if (c.key) key.show(); else key.hide(); }
		if (hint) {
			if (c.key && c.url) { hint.set('<small>Get a key: <a href="' + c.url + '">' + c.url.replace('https://', '') + '</a>. ' + esc(c.hint || '') + '</small>'); hint.show(); }
			else hint.hide();
		}
		if (model) { if (v === 'openmeteo') model.show(); else model.hide(); }
		var useOnecall = false;
		if (onecall) {
			if (v === 'owm') { onecall.show(); useOnecall = normalizeBool(onecall.get()); } else onecall.hide();
		}
		var horizon = (useOnecall && c.onecallHorizon) ? c.onecallHorizon : c.horizon;

		var n = [];
		if (!c.layers) n.push('No cloud layers: clouds stay 1 row.');
		if (c.gust === false) n.push('No wind data: the wind event is off.');
		if (c.strongStorm === false) n.push('Thunder: no storm strength data, so only Any storm or Off.');
		if (c.fogVis === false) n.push('Fog: no visibility data, so stricter fog levels are hidden.');
		if (horizon < 48) n.push('About ' + horizon + ' h ahead: longer ranges are hidden.');
		if ((c.minInterval || 15) > 15) n.push('Refreshes at most every ' + c.minInterval + ' min.');
		if (c.notes && !(useOnecall && v === 'owm')) n.push(esc(c.notes));
		if (notes) { if (n.length) { notes.set('<small>' + n.join('<br>') + '</small>'); notes.show(); } else notes.hide(); }

		var src = c.src;
		if (v === 'openmeteo' && model && MODEL_SRC[String(model.get())]) src += ', model ' + MODEL_SRC[String(model.get())];
		var lf = ud.lastFetch, last = '';
		if (lf && lf.t) {
			var d = new Date(lf.t);
			var used = (CAPS[lf.provider] && CAPS[lf.provider].label) || lf.provider;
			last = '<br>Last update ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' (' + d.toLocaleDateString() + ') from ' + esc(used) +
				(lf.requested && lf.requested !== lf.provider ? ' (fallback)' : '') + '.';
		}
		var le = ud.lastWxError;
		if (le && le.t && le.msg) {
			var fb = fallbackText(le);
			if (fb) last += fb;
			else {
				var de = new Date(le.t);
				last += '<br>Last problem ' + pad2(de.getHours()) + ':' + pad2(de.getMinutes()) + ': ' + esc(le.msg) + '.';
			}
		}
		if (attr) attr.set('<small>Weather data: ' + esc(src) + '.' + last + '</small>');

		limitOptions(clayConfig.getItemByMessageKey('SETTING_FORECAST_HOURS'), function (h) { return Number(h) <= horizon; });
		limitOptions(clayConfig.getItemByMessageKey('SETTING_CLOUD_DISPLAY_MODE'), function (m) { return c.layers || Number(m) === 0; });
		limitOptions(clayConfig.getItemByMessageKey('SETTING_FLICK_ACTION'), function (a) { return c.layers || Number(a) === 0; });
		limitMin(clayConfig.getItemByMessageKey('SETTING_FETCH_INTERVAL'), c.minInterval || 15);
		/* 3.1.2: cloud thickness greyed out (kept visible) without the data for it. */
		var thickItem = clayConfig.getItemByMessageKey('SETTING_CLOUD_THICK');
		if (thickItem && thickItem.enable && thickItem.disable) { if (c.thick === false) thickItem.disable(); else thickItem.enable(); }
		/* 2.9.3: wind event needs hourly wind from the provider (4.1.0: Beaufort). */
		var gustItem = clayConfig.getItemByMessageKey('SETTING_WIND_BFT');
		if (gustItem) { if (c.gust === false) gustItem.hide(); else gustItem.show(); }
		/* 2.9.6: Amount bar height needs hourly mm; Probability stays. */
		var rhItem = clayConfig.getItemByMessageKey('SETTING_RAIN_HEIGHT');
		if (rhItem) {
			if (c.mm === false) { if (Number(rhItem.get()) !== 0) rhItem.set(0); rhItem.hide(); } else rhItem.show();
		}
		/* 2.9.3: tornado only from providers that report funnel clouds / WMO 99. */
		var tornItem = clayConfig.getItemByMessageKey('SETTING_EVENT_TORNADO');
		if (tornItem) { if (c.tornado === false) tornItem.hide(); else tornItem.show(); }
		/* 2.9.4: levels the provider can't grade are hidden (Off and the default stay). */
		/* An unsupported level falls back to the default (0), never to Off. */
		function limitLevel(key, allow) {
			var it = clayConfig.getItemByMessageKey(key);
			if (it && !allow(String(it.get()))) it.set('0');
			limitOptions(it, allow);
		}
		limitLevel('SETTING_THUNDER_LEVEL', function (l) { return c.strongStorm !== false || Number(l) !== 1; });
		limitLevel('SETTING_FOG_LEVEL', function (l) { return c.fogVis !== false || Number(l) === 0 || Number(l) === 3; });
	}

	/** Flick action only when wrist flick is on. */
	function applyFlickVisibility() {
		var flick = clayConfig.getItemByMessageKey('SETTING_WRIST_FLICK');
		var act = clayConfig.getItemByMessageKey('SETTING_FLICK_ACTION');
		var ranges = clayConfig.getItemByMessageKey('SETTING_FLICK_RANGES');
		if (!flick || !act) return;
		var on = normalizeBool(flick.get());
		if (on) act.show(); else act.hide();
		if (ranges) { if (on && String(act.get()) === '0') ranges.show(); else ranges.hide(); }
	}

	/* 1.0.0: calendar fields follow the toggle; Calendar 2/3 appear once the
	 * one above has a name; "Other calendars" once any calendar is named;
	 * alarm colour/position follow the alarm toggle. */
	function calItem(k) { return clayConfig.getItemByMessageKey(k); }
	function showIf(item, on) { if (item) { if (on) item.show(); else item.hide(); } }
	function calName(i) { var it = calItem('SETTING_CALENDAR_NAME_' + i); return it ? String(it.get() || '').trim() : ''; }
	function applyCalendarVisibility() {
		var showItem = calItem('SETTING_CALENDAR_SHOW');
		var on = !showItem || normalizeBool(showItem.get());
		showIf(calItem('SETTING_TIMELINE_EVENT'), on);
		var prevNamed = true, anyNamed = false;
		for (var i = 1; i <= 3; i++) {
			var named = calName(i) !== '';
			var vis = on && (prevNamed || named);
			showIf(clayConfig.getItemById('cal_h' + i), vis);
			['NAME_', 'COLOR_', 'PLACE_'].forEach(function (k) { showIf(calItem('SETTING_CALENDAR_' + k + i), vis); });
			prevNamed = vis && named;
			anyNamed = anyNamed || named;
		}
		showIf(calItem('SETTING_CALENDAR_OTHER'), on && anyNamed);
		var alarmItem = calItem('SETTING_ALARM_SHOW');
		var alarmOn = alarmItem && normalizeBool(alarmItem.get());
		showIf(calItem('SETTING_ALARM_COLOR'), alarmOn);
		showIf(calItem('SETTING_ALARM_PLACE'), alarmOn);
	}

	/* 1.0.0: backup. Export: every setting as JSON text to copy; API keys,
	 * the cache wipe and the advanced toggle are left out. Import: paste that
	 * text and Apply fills the form; Save then stores and sends it. */
	var BACKUP_SKIP = /API_KEY|SETTING_CLEAR_CACHE|SETTING_SHOW_ADVANCED_OPTIONS/;
	function backupItems() {
		return clayConfig.getAllItems().filter(function (it) {
			return it.messageKey && !BACKUP_SKIP.test(it.messageKey);
		});
	}
	function exportText() {
		var s = {};
		backupItems().forEach(function (it) { s[it.messageKey] = it.get(); });
		return JSON.stringify({ app: 'carbon-weather', v: 1, settings: s });
	}
	function copyText(ta) {
		ta.focus(); ta.select();
		try { ta.setSelectionRange(0, ta.value.length); } catch (e) { }
		var ok = false;
		try { ok = document.execCommand('copy'); } catch (e) { }
		if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
			navigator.clipboard.writeText(ta.value).then(function () { }, function () { });
			ok = true;
		}
		return ok;
	}
	var TA_STYLE = 'width:100%;box-sizing:border-box;height:5.5rem;background:#333;color:#fff;border:none;' +
		'border-radius:0.25rem;padding:0.35rem;font:0.75rem monospace;margin-top:0.5rem';
	var BTN_STYLE = 'margin-top:0.5rem;background:#ff4700;color:#fff;border:none;border-radius:0.25rem;' +
		'padding:0.4rem 0.9rem;font-size:0.9rem';
	function setupBackup() {
		var exp = clayConfig.getItemById('backup_export');
		var imp = clayConfig.getItemById('backup_import');
		if (!exp || !imp || typeof document === 'undefined' || !clayConfig.getAllItems) return;
		exp.set('Export: copy this text and keep it somewhere (e.g. a note). API keys are not included.' +
			'<textarea id="bk_out" readonly style="' + TA_STYLE + '"></textarea>' +
			'<button type="button" id="bk_copy" style="' + BTN_STYLE + '">Copy</button> <small id="bk_copied"></small>');
		imp.set('Import: paste a copied settings text, tap Apply, then Save.' +
			'<textarea id="bk_in" style="' + TA_STYLE + '" placeholder="{&quot;app&quot;:&quot;carbon-weather&quot;, ...}"></textarea>' +
			'<button type="button" id="bk_apply" style="' + BTN_STYLE + '">Apply</button> <small id="bk_status"></small>');
		var out = document.getElementById('bk_out');
		function refresh() { if (out) out.value = exportText(); }
		refresh();
		backupItems().forEach(function (it) { it.on('change', refresh); });
		document.getElementById('bk_copy').addEventListener('click', function () {
			refresh();
			document.getElementById('bk_copied').textContent = copyText(out) ? 'Copied.' : 'Select the text and copy it.';
		});
		document.getElementById('bk_apply').addEventListener('click', function () {
			var st = document.getElementById('bk_status'), data;
			try { data = JSON.parse(document.getElementById('bk_in').value.trim()); } catch (e) { data = null; }
			if (!data || data.app !== 'carbon-weather' || !data.settings || typeof data.settings !== 'object') {
				st.textContent = 'Not a Carbon Weather settings text.';
				return;
			}
			var n = 0;
			backupItems().forEach(function (it) {
				if (!(it.messageKey in data.settings)) return;
				try { it.set(data.settings[it.messageKey]); n++; } catch (e) { }
			});
			refresh();
			st.textContent = n + ' settings applied. Tap Save to keep them.';
		});
	}

	clayConfig.on(clayConfig.EVENTS.AFTER_BUILD, function () {
		setupBackup();
		applyCalendarVisibility();
		['SETTING_CALENDAR_SHOW', 'SETTING_ALARM_SHOW', 'SETTING_CALENDAR_NAME_1', 'SETTING_CALENDAR_NAME_2', 'SETTING_CALENDAR_NAME_3'].forEach(function (k) {
			var it = calItem(k);
			if (!it) return;
			it.on('change', applyCalendarVisibility);
			/* Inputs fire change on blur; follow typing too. */
			var el = it.$manipulatorTarget && it.$manipulatorTarget[0];
			if (el && el.addEventListener) el.addEventListener('input', applyCalendarVisibility);
		});
		var provItem = clayConfig.getItemByMessageKey('SETTING_WEATHER_PROVIDER');
		/* 3.1.2: keep one API key per keyed provider while switching. */
		var keyItem = clayConfig.getItemByMessageKey('SETTING_WEATHER_API_KEY');
		var wxKeys = {}, uk = ud.wxKeys || {};
		Object.keys(uk).forEach(function (k) { wxKeys[k] = uk[k]; });
		var prevProv = provItem ? String(provItem.get()) : '';
		function onProviderChange() {
			var p = String(provItem.get());
			if (keyItem && p !== prevProv) {
				if (CAPS[prevProv] && CAPS[prevProv].key) {
					var cur = String(keyItem.get() || '').trim();
					if (cur) wxKeys[prevProv] = cur; else delete wxKeys[prevProv];
				}
				if (CAPS[p] && CAPS[p].key) keyItem.set(wxKeys[p] || '');
			}
			prevProv = p;
			applyProviderVisibility();
		}
		if (provItem) { applyProviderVisibility(); provItem.on('change', onProviderChange); }
		var intervalItem = clayConfig.getItemByMessageKey('SETTING_FETCH_INTERVAL');
		if (intervalItem) intervalItem.on('change', function () { if (!forcingInterval) userInterval = String(intervalItem.get()); });
		var modelItem = clayConfig.getItemByMessageKey('SETTING_OM_MODEL');
		if (modelItem) modelItem.on('change', applyProviderVisibility);
		var ocItem = clayConfig.getItemByMessageKey('SETTING_OWM_ONECALL');
		if (ocItem) ocItem.on('change', applyProviderVisibility);
		var flickItem = clayConfig.getItemByMessageKey('SETTING_WRIST_FLICK');
		if (flickItem) { applyFlickVisibility(); flickItem.on('change', applyFlickVisibility); }
		var flickActItem = clayConfig.getItemByMessageKey('SETTING_FLICK_ACTION');
		if (flickActItem) flickActItem.on('change', applyFlickVisibility);

		var geocodeEnabledItem = clayConfig.getItemByMessageKey('SETTING_GEOCODE_ENABLED');
		var useStaticItem = clayConfig.getItemByMessageKey('SETTING_USE_STATIC_LOCATION');
		var showAdvancedItem = clayConfig.getItemByMessageKey('SETTING_SHOW_ADVANCED_OPTIONS');
		if (!geocodeEnabledItem || !useStaticItem || !showAdvancedItem) return;

		applyGeocodeVisibility();
		geocodeEnabledItem.on('change', applyGeocodeVisibility);

		applyStaticLocationVisibility();
		useStaticItem.on('change', applyStaticLocationVisibility);

		applyAdvancedVisibility();
		showAdvancedItem.on('change', applyAdvancedVisibility);
	});
};
