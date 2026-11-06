'use strict';
// render-gate §5: what is injected before the page's own script runs, so two
// shots of one page are the same pixels. Date is frozen at 2026-01-01T12:00:00Z,
// animation, transition and the caret are off, and anything marked
// data-render-mask is hidden. Random and live data are the project's to seed.
const FROZEN = Date.UTC(2026, 0, 1, 12);
const CSS = '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}[data-render-mask]{visibility:hidden!important}';

const INIT = '(function () {'
    + ' var T = ' + FROZEN + ', N = Date;'
    + ' function F() { var a = [].slice.call(arguments); return a.length ? new (Function.prototype.bind.apply(N, [null].concat(a)))() : new N(T); }'
    + ' F.prototype = N.prototype; F.now = function () { return T; }; F.UTC = N.UTC; F.parse = N.parse; window.Date = F;'
    + ' function put() { var s = document.createElement("style"); s.textContent = ' + JSON.stringify(CSS) + '; (document.head || document.documentElement).appendChild(s); }'
    + ' if (document.documentElement) put(); else document.addEventListener("DOMContentLoaded", put);'
    + ' })();';

module.exports = { INIT };
