// Inline code that has to run before the page paints, carried over from the static site.

/** Page-intro state: preloader on first visit, colour wash when arriving from another page. */
export const INTRO_SCRIPT = "(function(d){try{if(window.matchMedia(\"(prefers-reduced-motion: reduce)\").matches)return;var s=window.sessionStorage;d.classList.add(\"mk-intro-pending\");if(s.getItem(\"ll-page-transition\")===\"1\"){d.classList.add(\"mk-arriving\");var c=s.getItem(\"ll-page-transition-colour\");if(c)d.style.setProperty(\"--ll-arrive-colour\",c);}else if(!s.getItem(\"mk-preloaded\"))d.classList.add(\"mk-preloading\");}catch(e){}window.setTimeout(function(){d.classList.remove(\"mk-preloading\",\"mk-arriving\",\"mk-intro-pending\");},6000);})(document.documentElement);";

/** Covers the page until the stylesheets have loaded. */
export const FIRST_PAINT_CSS = "html::before{content:\"\";position:fixed;inset:0;z-index:2147483647;pointer-events:none;background:var(--ll-arrive-colour,#efeee8)}html.mk-preloading::before{background:#ff4f12}html.ll-css-failsafe::before{display:none}";

/** Removes the cover if the stylesheets fail to load. */
export const CSS_FAILSAFE_SCRIPT = "window.setTimeout(function(){document.documentElement.classList.add(\"ll-css-failsafe\")},3500);";

/** The résumé deck page: marks the document when it is shown inside the overlay iframe. */
export const DECK_EMBED_SCRIPT = "if (window.self !== window.top || new URLSearchParams(window.location.search).get(\"embedded\") === \"1\") {\n        document.documentElement.classList.add(\"ll-deck-embedded\");\n      }";
