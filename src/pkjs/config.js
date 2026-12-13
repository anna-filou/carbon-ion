/**
 * Clay configuration for Carbon Ion (2.8.2: regrouped into Weather /
 * Timeline / Calendar / Battery / Display / Advanced, short sentence-case
 * copy). Message keys are unchanged, so saved settings carry over.
 * Provider-dependent visibility lives in config/custom.js.
 *
 * Double-tap toggle stays hidden until PebbleOS delivers touch to watchfaces
 * (see src/c/modules/touch.c).
 *
 * @author    Nils Reich
 * @copyright 2026 Nils Reich
 * @license   GPL-3.0-or-later
 * @link      https://github.com/nilsreichhard/carbon-ion
 */

module.exports = [
	{
		"type": "heading",
		"defaultValue": "Carbon Weather"
	},
	{
		"type": "text",
		"defaultValue": "By PET Projects. Based on Carbon Ion by Nils Reich."
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Weather"
			},
			{
				"type": "select",
				"messageKey": "SETTING_WEATHER_PROVIDER",
				"label": "Provider",
				"defaultValue": "openmeteo",
				"options": [
					{
						"label": "Open-Meteo (default)",
						"value": "openmeteo"
					},
					{
						"label": "MET Norway (yr.no)",
						"value": "metno"
					},
					{
						"label": "GeoSphere Austria",
						"value": "geosphere"
					},
					{
						"label": "Meteoblue (key)",
						"value": "meteoblue"
					},
					{
						"label": "Tomorrow.io (key)",
						"value": "tomorrow"
					},
					{
						"label": "OpenWeatherMap (key)",
						"value": "owm"
					},
					{
						"label": "WeatherAPI.com (key)",
						"value": "weatherapi"
					}
				],
				"description": "Keyed providers fall back to Open-Meteo if the key fails. Options below follow what the provider offers."
			},
			{
				"type": "select",
				"messageKey": "SETTING_OM_MODEL",
				"label": "Model",
				"defaultValue": "best_match",
				"options": [
					{
						"label": "Best match (default)",
						"value": "best_match"
					},
					{
						"label": "MeteoSwiss ICON-CH1 · 1 km",
						"value": "meteoswiss_icon_ch1"
					},
					{
						"label": "MeteoSwiss ICON-CH2 · 2 km",
						"value": "meteoswiss_icon_ch2"
					},
					{
						"label": "DWD ICON-D2 · 2 km",
						"value": "icon_d2"
					},
					{
						"label": "GeoSphere AROME · 2.5 km",
						"value": "geosphere_arome_austria"
					},
					{
						"label": "KNMI HARMONIE · 5.5 km Europe",
						"value": "knmi_harmonie_arome_europe"
					},
					{
						"label": "DMI HARMONIE · 5.5 km Europe",
						"value": "dmi_harmonie_arome_europe"
					},
					{
						"label": "Météo-France AROME HD · 1.5 km",
						"value": "meteofrance_arome_france_hd"
					},
					{
						"label": "ECMWF IFS · global",
						"value": "ecmwf_ifs"
					}
				],
				"description": "Regional models are sharper but shorter; missing hours come from Best match. Rain chance always comes from Open-Meteo (the chosen model where it has one, else Best match)."
			},
			{
				"type": "input",
				"messageKey": "SETTING_WEATHER_API_KEY",
				"label": "API key",
				"defaultValue": "",
				"attributes": {
					"type": "password",
					"autocomplete": "off",
					"placeholder": "API key"
				},
				"description": "Stays on your phone; masked in diagnostics."
			},
			{
				"type": "text",
				"id": "wx_keyhint",
				"defaultValue": ""
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_OWM_ONECALL",
				"label": "Use One Call 3.0",
				"defaultValue": false,
				"description": "Hourly data, 48 h. Needs the separate One Call subscription."
			},
			{
				"type": "text",
				"id": "wx_notes",
				"defaultValue": ""
			},
			{
				"type": "select",
				"messageKey": "SETTING_TEMP_UNIT",
				"label": "Temperature unit",
				"defaultValue": -1,
				"options": [
					{
						"label": "Auto (locale)",
						"value": -1
					},
					{
						"label": "Celsius (°C)",
						"value": 0
					},
					{
						"label": "Fahrenheit (°F)",
						"value": 1
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_FETCH_INTERVAL",
				"label": "Refresh",
				"defaultValue": 15,
				"options": [
					{
						"label": "Every 15 min",
						"value": 15
					},
					{
						"label": "Every 30 min",
						"value": 30
					},
					{
						"label": "Every 60 min",
						"value": 60
					},
					{
						"label": "Every 2 hours",
						"value": 120
					},
					{
						"label": "Every 3 hours",
						"value": 180
					}
				]
			},
			{
				"type": "text",
				"id": "wx_attribution",
				"defaultValue": "<small>Weather data: Open-Meteo.com (CC BY 4.0).</small>"
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_USE_STATIC_LOCATION",
				"label": "Fixed coordinates",
				"defaultValue": false,
				"description": "Skip GPS for weather."
			},
			{
				"type": "input",
				"messageKey": "SETTING_STATIC_LAT",
				"label": "Latitude",
				"defaultValue": "",
				"attributes": {
					"type": "number",
					"step": "any",
					"placeholder": "47.3769"
				}
			},
			{
				"type": "input",
				"messageKey": "SETTING_STATIC_LON",
				"label": "Longitude",
				"defaultValue": "",
				"attributes": {
					"type": "number",
					"step": "any",
					"placeholder": "8.5417"
				}
			}
		]
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Timeline"
			},
			{
				"type": "select",
				"messageKey": "SETTING_FORECAST_HOURS",
				"label": "Range",
				"defaultValue": 24,
				"options": [
					{
						"label": "12 h ahead · 2 h past",
						"value": 12
					},
					{
						"label": "18 h ahead · 2 h past",
						"value": 18
					},
					{
						"label": "24 h ahead · 3 h past",
						"value": 24
					},
					{
						"label": "36 h ahead · 5 h past",
						"value": 36
					},
					{
						"label": "48 h ahead · 6 h past",
						"value": 48
					}
				],
				"description": "The past is narrow: it holds the temperature labels and is drawn dimmer."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_WRIST_FLICK",
				"label": "Wrist flick",
				"defaultValue": false,
				"description": "Flick runs the action below (max. every 2 s). Also lights the screen."
			},
			{
				"type": "select",
				"messageKey": "SETTING_FLICK_ACTION",
				"label": "Flick action",
				"defaultValue": 0,
				"options": [
					{
						"label": "Cycle range",
						"value": 0
					},
					{
						"label": "Toggle cloud layers",
						"value": 1
					}
				],
				"description": "Range: steps through the ranges ticked below. Layers: 1 ↔ 3 cloud rows."
			},
			{
				"type": "checkboxgroup",
				"messageKey": "SETTING_FLICK_RANGES",
				"label": "Ranges to cycle through",
				"defaultValue": [true, true, true, true, true],
				"options": ["12 h", "18 h", "24 h", "36 h", "48 h"],
				"description": "Your Range setting above is always included. Fewer than 2: all ranges."
			},
			{
				"type": "select",
				"messageKey": "SETTING_CLOUD_DISPLAY_MODE",
				"label": "Clouds",
				"defaultValue": 0,
				"options": [
					{
						"label": "Total (1 row)",
						"value": 0
					},
					{
						"label": "Split (3 rows)",
						"value": 1
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CLOUD_SENSITIVITY",
				"label": "Cloud sensitivity",
				"defaultValue": 1,
				"options": [
					{
						"label": "Very sensitive",
						"value": 0
					},
					{
						"label": "Sensitive",
						"value": 1
					},
					{
						"label": "Balanced",
						"value": 2
					},
					{
						"label": "Insensitive",
						"value": 3
					},
					{
						"label": "Off",
						"value": 4
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CLOUD_THICK",
				"label": "Cloud thickness",
				"defaultValue": 0,
				"options": [
					{
						"label": "On",
						"value": 0
					},
					{
						"label": "Off",
						"value": 1
					}
				],
				"description": "Shades clouds light (checkered pale), normal or thick (checkered dark) from how much sunlight gets through; at night it is estimated from rain, cloud layers and cover; greyed out for providers without that data (OpenWeatherMap, WeatherAPI). Thunderstorms and heavy rain/snow stay solid dark."
			},
			{
				"type": "select",
				"messageKey": "SETTING_SUNLIGHT_SENSITIVITY",
				"label": "Sunlight bars",
				"defaultValue": 4,
				"options": [
					{
						"label": "Very sensitive",
						"value": 0
					},
					{
						"label": "Sensitive",
						"value": 1
					},
					{
						"label": "Balanced",
						"value": 2
					},
					{
						"label": "Insensitive",
						"value": 3
					},
					{
						"label": "Off",
						"value": 4
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_PRECIP_SENSITIVITY",
				"label": "Rain sensitivity",
				"defaultValue": 1,
				"options": [
					{
						"label": "Very sensitive",
						"value": 0
					},
					{
						"label": "Sensitive",
						"value": 1
					},
					{
						"label": "Balanced",
						"value": 2
					},
					{
						"label": "Insensitive",
						"value": 3
					},
					{
						"label": "Off",
						"value": 4
					}
				],
				"description": "Minimum rain chance for a bar."
			},
			{
				"type": "select",
				"messageKey": "SETTING_RAIN_HEIGHT",
				"label": "Rain chart",
				"defaultValue": 3,
				"options": [
					{
						"label": "Amount + colour probability",
						"value": 3
					},
					{
						"label": "Probability",
						"value": 0
					},
					{
						"label": "Amount + checked dots probability",
						"value": 1
					},
					{
						"label": "Amount + line probability",
						"value": 2
					}
				],
				"description": "<b>Amount + colour</b>: taller bar = more rain (full at 8 mm/h); a brighter colour = higher chance (under 30 %, 30–60 %, over 60 %).<br><b>Probability</b>: taller bar = higher chance.<br><b>Amount + checked dots</b>: taller bar = more rain (full at 8 mm/h); the chance is the shading inside the bar (solid 70 %+, checkered 40 %+, dotted below).<br><b>Amount + line</b>: solid bars for the amount and a thin orange line for the chance, drawn down from the top like the bars (lower line = higher chance)."
			},
			{
				"type": "select",
				"messageKey": "SETTING_WEATHER_EVENT_DISPLAY",
				"label": "Weather events",
				"defaultValue": 0,
				"options": [
					{
						"label": "Range + icon",
						"value": 0
					},
					{
						"label": "Icon only",
						"value": 1
					},
					{
						"label": "None",
						"value": 2
					}
				],
				"description": "Thunder, snow, tornado, wind and fog markers."
			},
			{
				"type": "select",
				"messageKey": "SETTING_THUNDER_LEVEL",
				"label": "Thunder",
				"defaultValue": 0,
				"options": [
					{
						"label": "Any storm",
						"value": 0
					},
					{
						"label": "Strong only",
						"value": 1
					},
					{
						"label": "Off",
						"value": 2
					}
				],
				"description": "Strong storms: hail, high instability (CAPE) or a high thunder probability, where the provider reports it."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_EVENT_TORNADO",
				"label": "Tornado",
				"defaultValue": true,
				"description": "Funnel clouds and severe hail storms."
			},
			{
				"type": "select",
				"messageKey": "SETTING_SNOW_LEVEL",
				"label": "Snow",
				"defaultValue": 0,
				"options": [
					{
						"label": "Any",
						"value": 0
					},
					{
						"label": "Moderate and heavy",
						"value": 1
					},
					{
						"label": "Heavy only",
						"value": 2
					},
					{
						"label": "Off",
						"value": 3
					}
				],
				"description": "Which snowfall hours get a snowflake."
			},
			{
				"type": "select",
				"messageKey": "SETTING_FOG_LEVEL",
				"label": "Fog",
				"defaultValue": 0,
				"options": [
					{
						"label": "Visibility under 1000 m",
						"value": 0
					},
					{
						"label": "Visibility under 500 m",
						"value": 1
					},
					{
						"label": "Visibility under 200 m",
						"value": 2
					},
					{
						"label": "Off",
						"value": 3
					}
				],
				"description": "Fog codes always count; stricter levels need lower visibility. Shown as wavy lines."
			},
			{
				"type": "select",
				"messageKey": "SETTING_WIND_BFT",
				"label": "Strong wind",
				"defaultValue": "6",
				"options": [
					{
						"label": "Off",
						"value": "0"
					},
					{
						"label": "5 Bft and above",
						"value": "5"
					},
					{
						"label": "6 Bft and above",
						"value": "6"
					},
					{
						"label": "7 Bft and above",
						"value": "7"
					},
					{
						"label": "8 Bft and above",
						"value": "8"
					}
				],
				"description": "Sustained wind on the Beaufort scale (6 Bft = 39–49 km/h). Marks those hours as a wind event with the Beaufort number; above 7 Bft it turns light red."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_FEELS_LIKE",
				"label": "Show feels-like line",
				"description": "Dashed line on the temperature chart for the feels-like (apparent) temperature. Off: only the real temperature is drawn and the chart uses its full height.",
				"defaultValue": true
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_SHOW_HOURS",
				"label": "Show hours",
				"description": "Hour labels every 3 h under the temperature chart.",
				"defaultValue": true
			},
			{
				"type": "select",
				"messageKey": "SETTING_MOON_PHASE",
				"label": "Moon at midnight",
				"description": "The marker on the day/night bar at midnight. Crescent is easier to tell apart from the sun.",
				"defaultValue": 0,
				"options": [
					{
						"label": "Crescent",
						"value": 0
					},
					{
						"label": "Current moon phase",
						"value": 1
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_NEEDLE_MODE",
				"label": "Now line",
				"defaultValue": 0,
				"options": [
					{
						"label": "Top and bottom",
						"value": 0
					},
					{
						"label": "Top only",
						"value": 1
					},
					{
						"label": "Bottom only",
						"value": 2
					},
					{
						"label": "Hidden",
						"value": 3
					}
				]
			}
		]
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Calendar"
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_CALENDAR_SHOW",
				"label": "Show calendar events",
				"defaultValue": true,
				"description": "From your phone's calendars through the Pebble app (needs a Pebble app with calendar access). All-day events are skipped. The next event within 12 h also shows above the clock."
			},
			{
				"type": "select",
				"messageKey": "SETTING_TIMELINE_EVENT",
				"label": "Draw as",
				"defaultValue": 2,
				"options": [
					{
						"label": "Duration span",
						"value": 2
					},
					{
						"label": "Bar at start",
						"value": 1
					}
				]
			},
			{
				"type": "text",
				"id": "cal_h1",
				"defaultValue": "<strong>Calendar 1</strong>"
			},
			{
				"type": "input",
				"messageKey": "SETTING_CALENDAR_NAME_1",
				"label": "Name",
				"defaultValue": "",
				"attributes": {
					"placeholder": "All calendars",
					"autocomplete": "off"
				},
				"description": "As your phone shows it. Blank: every calendar not named in another row."
			},
			{
				"type": "select",
				"messageKey": "SETTING_CALENDAR_COLOR_1",
				"label": "Colour",
				"defaultValue": 1,
				"options": [
					{
						"label": "Cyan",
						"value": 0
					},
					{
						"label": "Blue",
						"value": 1
					},
					{
						"label": "Green",
						"value": 2
					},
					{
						"label": "Red",
						"value": 3
					},
					{
						"label": "Orange",
						"value": 4
					},
					{
						"label": "Purple",
						"value": 5
					},
					{
						"label": "Yellow",
						"value": 6
					},
					{
						"label": "Magenta",
						"value": 7
					},
					{
						"label": "Teal",
						"value": 8
					},
					{
						"label": "Pink",
						"value": 9
					},
					{
						"label": "Lime",
						"value": 10
					},
					{
						"label": "Melon",
						"value": 11
					},
					{
						"label": "Sky",
						"value": 12
					},
					{
						"label": "Mint",
						"value": 13
					},
					{
						"label": "Indigo",
						"value": 14
					},
					{
						"label": "Gold",
						"value": 15
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CALENDAR_PLACE_1",
				"label": "Position",
				"defaultValue": 0,
				"options": [
					{
						"label": "On the day bar",
						"value": 0
					},
					{
						"label": "Above the day bar",
						"value": 1
					},
					{
						"label": "Below the day bar",
						"value": 2
					},
					{
						"label": "Hidden",
						"value": 3
					}
				]
			},
			{
				"type": "text",
				"id": "cal_h2",
				"defaultValue": "<strong>Calendar 2</strong>"
			},
			{
				"type": "input",
				"messageKey": "SETTING_CALENDAR_NAME_2",
				"label": "Name",
				"defaultValue": "",
				"attributes": {
					"placeholder": "e.g. Personal",
					"autocomplete": "off"
				}
			},
			{
				"type": "select",
				"messageKey": "SETTING_CALENDAR_COLOR_2",
				"label": "Colour",
				"defaultValue": 7,
				"options": [
					{
						"label": "Cyan",
						"value": 0
					},
					{
						"label": "Blue",
						"value": 1
					},
					{
						"label": "Green",
						"value": 2
					},
					{
						"label": "Red",
						"value": 3
					},
					{
						"label": "Orange",
						"value": 4
					},
					{
						"label": "Purple",
						"value": 5
					},
					{
						"label": "Yellow",
						"value": 6
					},
					{
						"label": "Magenta",
						"value": 7
					},
					{
						"label": "Teal",
						"value": 8
					},
					{
						"label": "Pink",
						"value": 9
					},
					{
						"label": "Lime",
						"value": 10
					},
					{
						"label": "Melon",
						"value": 11
					},
					{
						"label": "Sky",
						"value": 12
					},
					{
						"label": "Mint",
						"value": 13
					},
					{
						"label": "Indigo",
						"value": 14
					},
					{
						"label": "Gold",
						"value": 15
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CALENDAR_PLACE_2",
				"label": "Position",
				"defaultValue": 0,
				"options": [
					{
						"label": "On the day bar",
						"value": 0
					},
					{
						"label": "Above the day bar",
						"value": 1
					},
					{
						"label": "Below the day bar",
						"value": 2
					},
					{
						"label": "Hidden",
						"value": 3
					}
				]
			},
			{
				"type": "text",
				"id": "cal_h3",
				"defaultValue": "<strong>Calendar 3</strong>"
			},
			{
				"type": "input",
				"messageKey": "SETTING_CALENDAR_NAME_3",
				"label": "Name",
				"defaultValue": "",
				"attributes": {
					"placeholder": "e.g. Family",
					"autocomplete": "off"
				}
			},
			{
				"type": "select",
				"messageKey": "SETTING_CALENDAR_COLOR_3",
				"label": "Colour",
				"defaultValue": 2,
				"options": [
					{
						"label": "Cyan",
						"value": 0
					},
					{
						"label": "Blue",
						"value": 1
					},
					{
						"label": "Green",
						"value": 2
					},
					{
						"label": "Red",
						"value": 3
					},
					{
						"label": "Orange",
						"value": 4
					},
					{
						"label": "Purple",
						"value": 5
					},
					{
						"label": "Yellow",
						"value": 6
					},
					{
						"label": "Magenta",
						"value": 7
					},
					{
						"label": "Teal",
						"value": 8
					},
					{
						"label": "Pink",
						"value": 9
					},
					{
						"label": "Lime",
						"value": 10
					},
					{
						"label": "Melon",
						"value": 11
					},
					{
						"label": "Sky",
						"value": 12
					},
					{
						"label": "Mint",
						"value": 13
					},
					{
						"label": "Indigo",
						"value": 14
					},
					{
						"label": "Gold",
						"value": 15
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CALENDAR_PLACE_3",
				"label": "Position",
				"defaultValue": 0,
				"options": [
					{
						"label": "On the day bar",
						"value": 0
					},
					{
						"label": "Above the day bar",
						"value": 1
					},
					{
						"label": "Below the day bar",
						"value": 2
					},
					{
						"label": "Hidden",
						"value": 3
					}
				]
			}
		]
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Alarm"
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_ALARM_SHOW",
				"label": "Show next alarm",
				"defaultValue": false,
				"description": "Draws a diamond on the day bar at the watch's next alarm."
			},
			{
				"type": "select",
				"messageKey": "SETTING_ALARM_COLOR",
				"label": "Colour",
				"defaultValue": 11,
				"options": [
					{
						"label": "Cyan",
						"value": 0
					},
					{
						"label": "Blue",
						"value": 1
					},
					{
						"label": "Green",
						"value": 2
					},
					{
						"label": "Red",
						"value": 3
					},
					{
						"label": "Orange",
						"value": 4
					},
					{
						"label": "Purple",
						"value": 5
					},
					{
						"label": "Yellow",
						"value": 6
					},
					{
						"label": "Magenta",
						"value": 7
					},
					{
						"label": "Teal",
						"value": 8
					},
					{
						"label": "Pink",
						"value": 9
					},
					{
						"label": "Lime",
						"value": 10
					},
					{
						"label": "Melon",
						"value": 11
					},
					{
						"label": "Sky",
						"value": 12
					},
					{
						"label": "Mint",
						"value": 13
					},
					{
						"label": "Indigo",
						"value": 14
					},
					{
						"label": "Gold",
						"value": 15
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_ALARM_PLACE",
				"label": "Position",
				"defaultValue": 0,
				"options": [
					{
						"label": "On the day bar",
						"value": 0
					},
					{
						"label": "Above the day bar",
						"value": 1
					},
					{
						"label": "Below the day bar",
						"value": 2
					}
				]
			}
		]
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Battery"
			},
			{
				"type": "select",
				"messageKey": "SETTING_TIMELINE_BATTERY",
				"label": "Battery markers",
				"defaultValue": 0,
				"options": [
					{
						"label": "20 / 10 / 5 / 0 %",
						"value": 0
					},
					{
						"label": "10 / 5 / 0 %",
						"value": 1
					},
					{
						"label": "5 / 0 %",
						"value": 2
					},
					{
						"label": "10 / 0 %",
						"value": 7
					},
					{
						"label": "0 %",
						"value": 5
					},
					{
						"label": "None",
						"value": 3
					}
				],
				"description": "Marks on the timeline when the battery is expected to reach each level, from your own usage (it learns your daily pattern over about 3 days)."
			}
		]
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Display"
			},
			{
				"type": "select",
				"messageKey": "SETTING_LIGHT_THEME",
				"label": "Theme",
				"defaultValue": 2,
				"options": [
					{
						"label": "Dark",
						"value": 0
					},
					{
						"label": "Light",
						"value": 1
					},
					{
						"label": "Auto",
						"value": 2
					}
				],
				"description": "Auto: light from sunrise to sunset, dark at night and without weather data."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_BACKLIGHT_COLORS",
				"label": "Backlight colours",
				"defaultValue": false,
				"description": "Stronger ticks and labels while the light is on."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_SHOW_BT_ALERT",
				"label": "Disconnect icon",
				"defaultValue": false,
				"description": "A red Bluetooth badge left of the clock while the phone is disconnected. Silent: no vibration."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_WELCOME",
				"label": "Welcome to a new city",
				"defaultValue": true,
				"description": "After you move 25 km or more, shows \"Welcome to Berlin\" on the date line for an hour, so you know the weather is for where you are. The city name comes from BigDataCloud, asked only after such a move."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_SHOW_SILENT_MODE",
				"label": "Quiet Time icon",
				"defaultValue": true
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_STEP_DISPLAY",
				"label": "Show steps",
				"description": "Today's steps next to the clock.",
				"defaultValue": true
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_SHOW_SLEEP",
				"label": "Show sleep",
				"description": "Last night's sleep on the date line (after noon: today's naps if at least 1 h).",
				"defaultValue": true
			},
			{
				"type": "select",
				"messageKey": "SETTING_DATE_FORMAT",
				"label": "Date format",
				"defaultValue": "%a %d",
				"options": [
					{
						"label": "Mon 15",
						"value": "%a %d"
					},
					{
						"label": "Monday, 1/15",
						"value": "%A, %m/%d"
					},
					{
						"label": "Monday, 15/1",
						"value": "%A, %d/%m"
					},
					{
						"label": "Monday, Jan 15",
						"value": "%A, %b %d"
					},
					{
						"label": "Mon, Jan 15",
						"value": "%a, %b %d"
					},
					{
						"label": "1/15/2026",
						"value": "%m/%d/%Y"
					},
					{
						"label": "15/1/2026",
						"value": "%d/%m/%Y"
					},
					{
						"label": "15 Jan 2026",
						"value": "%d %b %Y"
					},
					{
						"label": "2026-01-15",
						"value": "%Y-%m-%d"
					}
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_LEADING_ZERO",
				"label": "Leading zero",
				"description": "Auto: 24-hour clock shows 09:41, 12-hour clock shows 9:41. Without the zero the time stays centred.",
				"defaultValue": 0,
				"options": [
					{ "label": "Auto", "value": 0 },
					{ "label": "On", "value": 1 },
					{ "label": "Off", "value": 2 }
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CLOCK_ROUND",
				"label": "Round the clock",
				"description": "Shows the nearest 5, 10 or 15 minutes: with 5, 10:41 shows 10:40 and 10:43 shows 10:45.",
				"defaultValue": 0,
				"options": [
					{ "label": "Off", "value": 0 },
					{ "label": "5 min", "value": 5 },
					{ "label": "10 min", "value": 10 },
					{ "label": "15 min", "value": 15 }
				]
			},
			{
				"type": "select",
				"messageKey": "SETTING_CLOCK_AHEAD",
				"label": "Don't be late",
				"description": "Runs the clock ahead, and the date with it after midnight. Only the clock: the chart, events and weather keep the real time. Applied before rounding.",
				"defaultValue": 0,
				"options": [
					{ "label": "Off", "value": 0 },
					{ "label": "+10 min", "value": 10 },
					{ "label": "+20 min", "value": 20 }
				]
			}
		]
	},
	{
		"type": "backup",
		"id": "backup"
	},
	{
		"type": "submit",
		"defaultValue": "Save"
	},
	{
		"type": "section",
		"items": [
			{
				"type": "heading",
				"defaultValue": "Advanced"
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_SHOW_ADVANCED_OPTIONS",
				"label": "Show advanced",
				"defaultValue": false,
				"description": "Diagnostics and troubleshooting."
			},
			{
				"type": "toggle",
				"messageKey": "SETTING_CLEAR_CACHE",
				"label": "Clear cache on save",
				"defaultValue": false,
				"description": "Wipes cached weather, links and the log, then refetches."
			}
		]
	},
	{
		"type": "debug-info"
	}
];
