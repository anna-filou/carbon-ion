/**
 * Clay custom component: backup (1.0.0)
 *
 * A collapsed <details> panel like the Debug one. Its contents (export and
 * import of the settings as text) are filled in by config/custom.js.
 *
 * @license GPL-3.0-or-later
 */

module.exports = {
	name: 'backup',

	template: [
		'<div class="carbon-backup">',
		'  <details class="section carbon-backup__section">',
		'    <summary class="component component-heading carbon-backup__summary tap-highlight"><h4>Backup</h4></summary>',
		'    <div class="component carbon-backup__details" data-manipulator-target></div>',
		'  </details>',
		'</div>',
	].join(''),

	style: '.carbon-backup h4 { display: inline-block; } .carbon-backup__details p { margin: 0 0 0.5rem; }',

	manipulator: 'html',
};
