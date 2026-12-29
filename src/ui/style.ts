import { DISPLAY, ITALIC, ROMAN } from './fonts.ts';
import { KOREAN } from './kr.ts';
const face = (fam: string, data: string, style = 'normal') => `@font-face{font-family:"${fam}";font-style:${style};font-weight:400;font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2")}`;

/** The notice lives in the string so that it survives a minifier that drops comments. */
const OFL = '/* The Fell Types: IM FELL Great Primer and IM FELL French Canon. Copyright (c) 2010, Igino Marini (www.iginomarini.com). Subset. Licensed under the SIL Open Font License, Version 1.1: https://openfontlicense.org */';
export const css = () => `${OFL}
${face('Fell', ROMAN)}${face('Fell', ITALIC, 'italic')}${face('Fell Canon', DISPLAY)}${face('KR', KOREAN)}
.pg{--paper:#f3ecd9;--ink:#0b1533;--indigo:#1d2c5c;--seal:#c8432f;--warm:#ffb552;--fg:var(--paper);--halo:11,20,48;--wash:9,18,44;
  --key:11,20,48;--say:#f3ecd9;--say-w:14,28,64;--deep:9,18,44; /* set per chapter: see tones.ts */
  --fs:clamp(16.5px,calc(8px + .55vw + .4vh),26px);--st:env(safe-area-inset-top,0px);--sr:env(safe-area-inset-right,0px);--sb:env(safe-area-inset-bottom,0px);--sl:env(safe-area-inset-left,0px);
  --ml:max(6.6vw,calc(var(--sl) + 24px));--mr:max(6.6vw,calc(var(--sr) + 24px));--mb:max(6vh,calc(var(--sb) + 18px));--mt:max(5vh,calc(var(--st) + 16px));
  position:fixed;inset:0;z-index:20;overflow:hidden;pointer-events:none;color:var(--fg);font:400 var(--fs)/1.42 Fell,"KR","IM FELL Great Primer",Georgia,serif;font-kerning:normal;font-synthesis:none;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;-webkit-user-select:none;user-select:none;-webkit-text-size-adjust:100%;text-align:left;letter-spacing:.002em;color-scheme:dark;forced-color-adjust:none}
.pg{--full:100vh}@supports (height:100dvh){.pg{--full:100dvh}}
.pg[data-text=large]{--fs:clamp(20.5px,calc(10px + .7vw + .5vh),33px)}
.pg *,.pg *::before,.pg *::after{box-sizing:border-box}
.pg :where(h1,h2,h3,p,ul,ol,li,dl,dt,dd,nav){margin:0;padding:0;font:inherit;list-style:none}
.pg button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.pg button:disabled{cursor:default}
.pg svg{display:block;overflow:visible}.pg i,.pg em{font-style:italic}
.pg [hidden]{display:none!important}
.pg .cn{font-family:"Fell Canon",Fell,"KR",Georgia,serif;letter-spacing:-.006em}
.pg .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.m-dark{fill:transparent}.m-lit{fill:currentColor}.m-mare{fill:none}.m-rim{fill:none;stroke:currentColor;stroke-width:.9;opacity:.55}
.fig{fill:var(--seal)}
.whole{display:inline-block}
/* a slip of dark paper with a knife-cut edge: under names, under the labels of the scale, under whatever the pointer is on, and under prompts */
.pg .tab{position:relative;isolation:isolate;color:var(--paper)}
.tab::before{content:"";position:absolute;z-index:-1;inset:0;background:rgba(var(--deep),.84);clip-path:polygon(0 6%,12% 1%,47% 4%,81% 0,99.4% 5%,100% 52%,99.2% 95%,71% 100%,38% 97%,9% 100%,.6% 94%)}

/* screens */
.pg .screen{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .4s ease,visibility 0s .4s}
.pg .screen.on{opacity:1;visibility:visible;transition:opacity .55s ease,visibility 0s}
.pg .screen.on.modal{pointer-events:auto}
.wash{position:absolute;inset:0;pointer-events:none}

/* menus: words, and Ebba standing beside the one you mean */
.menu{position:relative;display:flex;flex-direction:column;align-items:flex-start;width:max-content;max-width:100%}
.menu button{pointer-events:auto;font-size:1.42em;line-height:1.16;padding:.24em .5em .24em 0;opacity:.8;transition:opacity .2s;text-shadow:0 0 .5em rgba(var(--halo),.55)}
.menu button i{display:inline-block;opacity:.86;margin-left:.5em;font-size:.92em}
.menu button.now,.menu button:hover{opacity:1}
.menu button span,.quiet span,.set .end span,.set .lab span,.alm .t span{text-decoration:underline 1.5px transparent;text-underline-offset:.17em;transition:text-decoration-color .25s}
.menu button.now span,.quiet.now span,.set .end .now span,.set .row.now .lab span,.alm .now .t span{text-decoration-color:currentColor}
.mark{position:absolute;left:-1.86em;top:0;width:1.54em;height:2.1em;pointer-events:none;transition:transform .3s cubic-bezier(.3,.9,.3,1)}
.mark svg{width:100%;height:100%}
.menu .minor{font-size:1.16em}
@media (pointer:coarse){.menu button{min-height:44px;display:flex;align-items:center}}

/* title */
.title .wash{background:linear-gradient(to right,rgba(var(--wash),.9) 0,rgba(var(--wash),.78) 26%,rgba(var(--wash),.36) 48%,rgba(var(--wash),0) 68%)}
.title .entry{position:absolute;left:var(--ml);top:50%;transform:translateY(-52%);width:min(46vw,92vh,max(63vw - 37vh,37vw))} /* the last of these ends the word before the globe begins, with what stands on its rim (it is hung at .7 of the width, and is .68 of the height across) */
.word{position:relative;display:block}.word canvas{position:absolute;display:block;pointer-events:none}
.word-moon{position:absolute;left:0;top:0;display:block}.word-moon svg{width:100%;height:100%}
.word-touch{pointer-events:auto;cursor:grab;touch-action:none}.word-touch:active{cursor:grabbing}.word-touch::before{content:"";position:absolute;inset:-60%;border-radius:50%}
.def{font-size:1.22em;line-height:1.36;max-width:24em;text-wrap:balance;margin-top:.5em;text-shadow:0 0 .5em rgba(var(--halo),.8)}
.def i{margin-right:.28em}
.title .menu{margin-top:1.9em}
.title.on .def,.title.on .menu{animation:pg-in 1.1s .9s both}.title.on .menu{animation-delay:1.35s}
.title.again.on .def,.title.again.on .menu{animation-delay:.05s;animation-duration:.5s}
@keyframes pg-in{from{opacity:0}to{opacity:1}}

/* the almanac */
.alm{--col:max(calc((100vw - 2*var(--rim))/13),5.3em);--rim:max(1.2vw,var(--sl),var(--sr))}
.alm .wash{background:rgba(var(--wash),.62)}
.alm .head{position:absolute;left:var(--ml);right:var(--mr);display:flex;align-items:baseline;justify-content:space-between;bottom:calc(50% + var(--sheet)/2 + 1.1em);text-shadow:0 0 .6em rgba(var(--halo),.7)}
.alm .head h2{font-size:2.3em;line-height:1}
.alm{--sheet:min(21.6em,calc(var(--full) - var(--st) - var(--sb) - 8.6em))}
.alm .sheet{position:absolute;left:0;right:0;top:calc(50% + 1em);height:var(--sheet);transform:translateY(-50%);color:var(--ink)}
.alm .pap{position:absolute;inset:0 -5px;background-color:#f1e9d5;background-size:384px 384px}
.alm .scroll{position:absolute;inset:0 5px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain;-webkit-overflow-scrolling:touch;pointer-events:auto;scroll-snap-type:x proximity;scroll-padding:0 var(--rim)}
.alm .scroll::-webkit-scrollbar{display:none}
.alm .strip{position:relative;display:flex;height:100%;width:max-content;padding:0 var(--rim)}
.alm .ch{position:relative;flex:none;width:var(--col);height:calc(100% - 3.3em);scroll-snap-align:center;border-left:1px solid rgba(29,44,92,.34)}
.alm .ch:last-of-type{border-right:1px solid rgba(29,44,92,.34)}
.alm .ch>button.go{position:absolute;inset:0 0 auto;height:calc(100% - 2.7em);display:flex;flex-direction:column;align-items:center;text-align:center;padding:1em .12em 0;pointer-events:auto}
.alm .num{font-style:italic;line-height:1;color:var(--indigo)}
.alm .moon{width:2.9em;height:2.9em;margin:.72em 0 .78em;color:var(--indigo);flex:none}
.alm .m-dark{fill:var(--indigo)}.alm .m-lit{fill:#fbf6e8}:is(.alm,.done) .m-mare{fill:rgba(43,55,100,.24)}.alm .m-rim{stroke:var(--indigo);stroke-width:1.5;opacity:1}
.alm .t{font-size:1.07em;line-height:1.12;text-wrap:balance;min-height:2.24em;display:flex;align-items:flex-end;justify-content:center}
.alm .y{font-style:italic;font-size:.94em;line-height:1.2;margin-top:.42em;color:#2b3764;text-wrap:balance}
.alm .y .whole{white-space:nowrap;letter-spacing:-.02em;font-size:.95em}.pg[data-text=large] .alm{--col:max(calc((100vw - 2*var(--rim))/13),6em)}
.alm .no .moon{color:var(--indigo)}.alm .no :is(.m-dark,.m-lit,.m-mare){fill:none}.alm .no .m-rim{stroke-dasharray:1.2 3.1;stroke-linecap:round;stroke-width:1.3}
.alm .no .num{opacity:.72}
.alm .ch.now{background:rgba(158,118,56,.17)}
.alm .road{position:absolute;left:0;bottom:0;height:7em;width:100%;pointer-events:none}
.alm .road svg.sea{position:absolute;left:0;bottom:0;width:100%;height:3.3em}
.alm .post{position:absolute;bottom:3.3em;width:1.02em;height:1.82em;transform:translateX(-50%);color:var(--indigo)}
.alm .walker{position:absolute;bottom:3.26em;left:0;width:1.72em;height:2.34em;transition:transform .42s cubic-bezier(.35,.1,.25,1)}
.alm .walker svg{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .16s}.alm .walker svg.is{opacity:1}
.alm .foot{position:absolute;left:var(--ml);right:var(--mr);top:calc(50% + 1em + var(--sheet)/2 + .9em);display:flex;justify-content:space-between;align-items:center;gap:1.4em}
.alm .told{font-style:italic;font-size:1.06em;text-align:right;text-shadow:0 0 .6em rgba(var(--halo),.7)}
.alm .tm{display:none;margin-top:auto;padding-bottom:.3em;font-size:.86em;line-height:1.1;color:#2b3764;text-wrap:balance}@media (hover:none) and (min-height:340px){.alm .tm{display:block}.alm .told{display:none}} /* (a finger cannot point at a chapter without opening it: there the times stand in the columns, elsewhere they are told below) */
.alm .ar{position:absolute;top:0;bottom:3.3em;width:2.7em;display:none;align-items:center;justify-content:center;pointer-events:auto;z-index:2;background:#ece3cc;box-shadow:0 0 0 1px rgba(29,44,92,.34);color:var(--ink);transition:opacity .2s}
.alm .ar svg{width:1.7em;height:1.7em;fill:currentColor}.alm .ar.l{left:0}.alm .ar.r{right:0}.alm .ar[disabled]{opacity:0;pointer-events:none}
@media (hover:hover){.alm.wide .ar{display:flex}}
.alm .sheet{clip-path:inset(0 50% 0 50%);transition:clip-path 0s .4s}.alm.on .sheet{clip-path:inset(0 0 0 0);transition:clip-path .75s cubic-bezier(.45,.05,.15,1)}
.pg .quiet{pointer-events:auto;font-size:1.16em;padding:.4em .5em .4em 0;opacity:.86}.pg .quiet.now{opacity:1}

/* lamps */
.lamp,.lantern{overflow:visible}.l-roof,.l-post{fill:currentColor}.l-glass{fill:none;stroke:currentColor;stroke-width:1.3;stroke-linejoin:round;transition:fill .5s,stroke .5s}
.l-ring{fill:none;stroke:currentColor;stroke-width:1.2}.l-glow{fill:none;stroke:var(--warm);stroke-width:1.3;stroke-linecap:round;opacity:0;transition:opacity .5s .1s}
.lit .l-glass{fill:var(--warm);stroke:var(--warm)}.lit .l-glow{opacity:1}.u,.l-smoke{display:none}
.alm .lit .l-glass{fill:#f0a13a;stroke:#8a4d12;stroke-width:.8}.alm .lit .l-glow{stroke:#a65d17}

/* plates: loading and chapter cards */
.plate{position:absolute;inset:0;visibility:hidden;overflow:hidden;contain:strict}.plate.on{visibility:visible;pointer-events:auto}
.plate>canvas{position:absolute;top:0;left:-22%;width:144%;height:100%;will-change:transform}
.plate .in{position:absolute;inset:0}
.load{position:absolute;left:50%;top:50%;width:5.6em;height:5.6em;transform:translate(-50%,-50%);color:#f7f0dd}
.load .m-dark{fill:rgba(255,255,255,.075)}.load .m-rim{opacity:.35;stroke-width:.6}
.card .disc{position:absolute;right:max(9vw,var(--sr));top:50%;width:min(58vh,40vw);height:min(58vh,40vw);transform:translateY(-52%)}
.card .m-rim{display:none}
.card .txt{position:absolute;left:var(--ml);bottom:max(17vh,calc(var(--sb) + 40px));max-width:50vw}
.card .n{font-style:italic;font-size:1.7em;line-height:1;margin-bottom:.7em}
.card .ti{font-size:clamp(3.4em,8.4vw,7.6em);line-height:.93;margin-left:-.03em;text-wrap:balance}
.card .yr{position:relative;font-size:1.7em;line-height:1.25;margin-top:.85em;padding-left:1.7em}
.card .yr .fig{position:absolute;left:-.2em;bottom:-.1em;width:1.42em;height:1.94em}
.card .yr.two{padding-left:3em}.card .yr .flo{left:1.1em;fill:#e8a92a}
.card .txt>*{opacity:0}.card.show .txt>*{opacity:1;transition:opacity .7s}.card.show .ti{transition-delay:.12s}.card.show .yr{transition-delay:.6s}
.card .disc{opacity:0}.card.show .disc{opacity:1;transition:opacity .5s}
.card .kento{position:absolute;inset:0;opacity:0}.card.show .kento{opacity:.5;transition:opacity .6s .2s}
.card.gone .txt>*,.card.gone .disc,.card.gone .kento{opacity:0;transition:opacity .3s 0s}
.kento svg{position:absolute;width:1.5em;height:1.5em;fill:none;stroke:currentColor;stroke-width:1.4}
/* the printer's marks, one in every corner */
.kento .tl{left:calc(var(--sl) + 1.2em);top:calc(var(--st) + 1.2em)}.kento .tr{right:calc(var(--sr) + 1.2em);top:calc(var(--st) + 1.2em);transform:rotate(90deg)}.kento .br{right:calc(var(--sr) + 1.2em);bottom:calc(var(--sb) + 1.2em);transform:rotate(180deg)}.kento .bl{left:calc(var(--sl) + 1.2em);bottom:calc(var(--sb) + 1.2em);transform:rotate(-90deg)}
.card .wait{position:absolute;right:calc(var(--sr) + 4em);bottom:calc(var(--sb) + 1.5em);width:1.4em;height:1.4em;opacity:0}.card .wait.on{opacity:1}

/* play */
.hud{position:absolute;inset:0;opacity:0;visibility:hidden;transition:opacity .5s,visibility 0s .5s}.pg .hud{--halo:var(--key);color:var(--paper)}.hud.on{opacity:1;visibility:visible;transition:opacity .9s,visibility 0s}
.hud .grp{position:absolute}.pg .hud button{touch-action:none} /* a finger that sets off from a mark is moving the moon: the browser must not claim it for scrolling */
/* every mark is printed over its own ink keyline, so that it can be read on the moon and on a noon sky */
.hud .u{display:block;fill:rgb(var(--key));stroke:rgb(var(--key));stroke-width:3.4;stroke-linejoin:round;stroke-linecap:round}
.hud .u-glow{fill:none;stroke-width:4;opacity:0;transition:opacity .5s .1s}.hud .lit .u-glow{opacity:1}
.lamps button,.tools button{transition:opacity .7s}.hud.rest :is(.lamps button,.tools .stop){opacity:.84;transition-duration:2.4s}.hud.rest .near .rail{opacity:.72}.near .rail{transition:opacity .7s}
/* the last lamp is lit: its mark is seen to burn, and then all this steps back from the closing words. Only the way out stays, at half strength */
.hud.done>:is(.lamps,.who,.near:not(.asked)){opacity:0;visibility:hidden;pointer-events:none;transition:opacity 1.3s 1.6s,visibility 0s 2.9s}.hud.done .tools .stop{opacity:.5;transition:opacity 1.3s 1.6s}.hud.done .tools .stop:is(:hover,:focus-visible){opacity:1;transition:opacity .2s}
.hud .grp:focus-within :is(button,.rail){opacity:1!important}.hud[data-about=near] .near .rail,.near:is(.told,.asked) .rail{opacity:1!important}
.lamps{--w:1.78em;--n:5;left:calc(var(--sl) + max(1.5em,2.2vw) - (var(--w) - 1.06em)/2);top:calc(var(--st) + max(.5em,1.6vh));display:flex}
.lamps::before{content:"";position:absolute;z-index:-1;inset:.3em .1em .2em;background:rgba(var(--deep),.5);filter:blur(.62em);opacity:0;transition:opacity .6s}.lamps.thick::before{opacity:1} /* land behind the row: the marks stand on a wash of their own */
.lamps li{width:var(--w)}.lamps button{position:relative;pointer-events:auto;display:grid;place-items:center;width:100%;height:max(2.9em,44px)}
.lamps svg{width:1.06em;height:1.9em;transition:transform .2s;filter:drop-shadow(0 0 1px rgb(var(--key))) drop-shadow(0 0 3px rgba(var(--halo),.85))}.lamps button:hover svg{transform:scale(1.14)}.lamps button:active svg{transform:scale(.94)}
.lamps .lit svg{animation:pg-lit 1.1s cubic-bezier(.2,.8,.3,1)}@keyframes pg-lit{0%{transform:scale(1)}22%{transform:translateY(-14%) scale(1.22)}100%{transform:none}}
.lamps .saved .l-roof,.lamps .saved .l-post{fill:rgb(var(--key));stroke:currentColor;stroke-width:1.1;stroke-linejoin:round}.lamps .saved .l-glass{stroke-dasharray:1.7 1.9}.lamps .due svg{animation:pg-due 1.3s ease-in-out 3}@keyframes pg-due{0%,100%{transform:none}50%{transform:translateY(-10%) scale(1.16)}}
/* the last dark one, when nothing in the picture shows it: its mark stirs, once */
.lamps .stir svg{animation:pg-due 1.5s ease-in-out .15s}.lamps .stir button::before{content:"";position:absolute;left:50%;top:50%;width:3.3em;height:3.3em;margin:-1.65em 0 0 -1.65em;border-radius:50%;background:radial-gradient(circle,rgba(255,190,96,.75) 0,rgba(255,181,82,.4) 38%,rgba(255,181,82,0) 70%);opacity:0;pointer-events:none;animation:pg-stir 2.2s ease-in-out both}@keyframes pg-stir{0%,100%{opacity:0;transform:scale(.5)}35%,55%{opacity:1;transform:none}}
/* one that was pressed answers, whether the world had to turn for it or not */
.lamps .hit button::before,.lamps .out button::before{content:"";position:absolute;left:50%;top:50%;width:2.7em;height:2.7em;margin:-1.35em 0 0 -1.35em;box-sizing:border-box;border-radius:50%;border:1.6px solid var(--paper);box-shadow:0 0 0 1.4px rgb(var(--key)),inset 0 0 0 1.4px rgb(var(--key));opacity:0;pointer-events:none;animation:pg-hit 1.1s ease-out both}@keyframes pg-hit{0%{opacity:0;transform:scale(.55)}22%,55%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.12)}}
.tell{position:absolute!important;box-sizing:border-box;left:0;top:0;padding:.26em .7em .34em;font-size:1.1em;line-height:1.15;width:max-content;text-wrap:balance;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .4s,visibility 0s .4s}.tell.on{opacity:1;visibility:visible;transition:opacity .25s}.hud.done .tell{opacity:0}
/* the sea is on its way to one that burns: its mark trembles and its light ducks, till the moon is taken back */
.lamps .risk svg{transform-origin:50% 88%;animation:pg-lit 1.1s cubic-bezier(.2,.8,.3,1),pg-tremble .46s linear infinite}@keyframes pg-tremble{0%,100%{transform:none}22%{transform:rotate(-7deg)}50%{transform:rotate(1.5deg)}76%{transform:rotate(6deg)}}
.lamps .risk :is(.l-glass,.l-glow){animation:pg-gutter .92s linear infinite}@keyframes pg-gutter{0%,100%{opacity:1}18%{opacity:.35}34%{opacity:.8}58%{opacity:.2}80%{opacity:.7}}
/* a lamp has gone out: its mark shivers, blinks four times, and smokes */
.lamps .out svg{animation:pg-shiver .85s linear}@keyframes pg-shiver{0%,100%{transform:none}12%,48%{transform:rotate(-9deg)}30%,66%{transform:rotate(8deg)}84%{transform:rotate(-3deg)}}
.lamps .out .l-glass{animation:pg-wink 1.1s ease-in-out 4 both}.lamps .out .l-glow{animation:pg-glint 1.1s ease-in-out 4 both}@keyframes pg-wink{0%,100%{fill:transparent;stroke:currentColor}35%,60%{fill:var(--warm);stroke:var(--warm)}}@keyframes pg-glint{0%,100%{opacity:0}35%,60%{opacity:1}}
.lamps .out .l-smoke{display:block;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;animation:pg-out 3.4s ease-out 1.5s both}.lamps .out .l-smoke .u{fill:none;stroke-width:4}@keyframes pg-out{0%{opacity:0;transform:translateY(5px)}14%{opacity:1}60%{opacity:.9}100%{opacity:0;transform:translateY(-7px)}}
.tools{right:calc(var(--sr) + max(.4em,1.4vw));top:calc(var(--st) + max(.3em,1.2vh));display:flex}
.tools button{position:relative;pointer-events:auto;width:max(2.7em,44px);height:max(2.7em,44px);display:grid;place-items:center}
.tools svg{width:1.62em;height:1.62em;fill:currentColor;stroke:rgb(var(--key));stroke-width:3.8;stroke-linejoin:round;paint-order:stroke;transition:transform .2s}.tools button:hover svg{transform:scale(1.12)}.tools button:active svg{transform:scale(.94)}
.tools .ask{transition:opacity .5s,visibility 0s}.tools .ask.off{opacity:0;visibility:hidden;transition:opacity .5s,visibility 0s .5s}.tools .ask.call svg{animation:pg-call 2.6s ease-in-out infinite}@keyframes pg-call{0%,60%,100%{transform:none}78%{transform:scale(1.16) rotate(-5deg)}}
.tools .ask .tab{position:absolute;right:calc(100% - .1em);top:50%;transform:translateY(-50%);padding:.24em .62em .3em;font-size:1.04em;line-height:1;white-space:nowrap;opacity:0;visibility:hidden;transition:opacity .4s,visibility 0s .4s}.tools .ask.say .tab,.tools .ask:focus-visible .tab{opacity:1;visibility:visible;transition:opacity .4s,visibility 0s}
.tools .ask.was .tab{visibility:visible;transition:opacity .4s} /* the words have just folded away: for a moment their place is still the button's, or a tap on them would go through to the world */
.tools .ask.going svg{color:var(--warm)}
@media (hover:hover){.tools .ask:hover .tab{opacity:1;visibility:visible;transition:opacity .2s,visibility 0s}}
.pg button:focus-visible{outline:none}
.tools button:focus-visible::after,.lamps button:focus-visible::after,.away:focus-visible::after,.ahead:focus-visible::after{content:"";position:absolute;left:50%;top:50%;width:2.5em;height:2.5em;transform:translate(-50%,-50%);border:1.6px solid currentColor;border-radius:50%;box-shadow:0 0 0 1.6px rgb(var(--key)),inset 0 0 0 1.6px rgb(var(--key))}
/* under the lamps, where the moon has least business; if she does pass behind them the slips are solid, or white names would stand on her white face; for anything smaller they turn to glass */
.who{left:calc(var(--sl) + max(1.5em,2.2vw));top:calc(var(--st) + max(.5em,1.6vh) + max(2.9em,44px) + .35em);display:flex;gap:.7em}
.who button{pointer-events:auto;display:flex;align-items:flex-end;gap:.5em;padding:.46em .7em .5em;font-size:1.16em;line-height:1}.who button::after{content:"";position:absolute;inset:-.21em 0}
.who button::before{background:rgba(var(--deep),.76);transition:opacity .5s}.who button[aria-checked=true]::before{background:rgba(var(--deep),.92)}
.who.thin button::before{opacity:.26}.who button>*,.lamps svg{transition:opacity .4s,transform .2s}.who button.over::before,.tell.over::before{opacity:.13}.who button.over>*{opacity:.8}.lamps .over svg{opacity:.62}.who.thin button,.who button.over,.tell.over{text-shadow:0 0 .1em rgb(var(--key)),0 0 .1em rgb(var(--key)),0 0 .3em rgb(var(--key)),0 0 .5em rgb(var(--key))}
.who button span{padding-bottom:.1em;border-bottom:1.6px solid transparent;opacity:.86}.who button[aria-checked=true] span{border-color:currentColor;opacity:1}
.who .lantern{width:.92em;height:1.32em}.who button:focus-visible::after{inset:-3px;border:1.6px solid var(--paper);border-radius:3px}
.hud[data-about=who] .who button{animation:pg-nudge 1.5s ease-in-out 2}@keyframes pg-nudge{0%,100%{transform:none}50%{transform:scale(1.1)}}
.near{right:calc(var(--sr) + max(.2em,1vw));top:50%;width:48px;height:var(--nh);transform:translateY(-50%);--nh:clamp(10.5em,38vh,17em)}
.near .grab{position:absolute;inset:-1.1em 0;pointer-events:auto;cursor:ns-resize;touch-action:none;outline:none}
.near .rail{position:absolute;inset:0}.hud .near.thin:not(.told,.asked):not(:focus-within) .rail{opacity:.2!important;transition-duration:.35s}.hud .near.glass:not(.told,.asked):not(:focus-within) .rail{opacity:.42!important}.near path.rd,.near .lb{transition:opacity .5s}.near.short :is(path.rd,.lb.f),.near .lb.under{opacity:0}
.near .rail>svg{position:absolute;inset:0;width:100%;height:100%}
.near path.rl{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round}.near path.rd{fill:none;stroke:currentColor;stroke-width:1.7;stroke-dasharray:.1 5;stroke-linecap:round;opacity:.8}.near path.ru{fill:none;stroke:rgba(var(--key),.92);stroke-width:5}
.near .hd,.near .notch{position:absolute;left:50%;top:0;width:1.5em;height:1.5em;margin:-.75em 0 0 -.75em}.near .hd svg,.near .notch svg{width:100%;height:100%}.near .hd .m-lit{fill:#fbf5e4;stroke:rgb(var(--key));stroke-width:5;paint-order:stroke}
.near .lb{position:absolute;right:calc(50% + 1.15em);font-style:italic;font-size:1.02em;line-height:1;white-space:nowrap;text-shadow:0 0 .1em rgb(var(--key)),0 0 .1em rgb(var(--key)),0 0 .22em rgb(var(--key)),0 0 .5em rgba(var(--key),.8)}.near .lb::before{content:"";position:absolute;z-index:-1;inset:-.05em -.35em -.1em;background:rgba(var(--key),.62);filter:blur(.28em)}.near .lb{isolation:isolate}.near .lb.f{top:-.2em}.near .lb.n{bottom:-.2em}
/* where the help says to stand: a notch in lamp colour, and a ring waiting for the handle */
.near .notch{display:none;transform:scale(var(--s,1))}.near.told .notch{display:block}.near .notch .ring{fill:none;stroke:var(--warm);stroke-width:4;stroke-dasharray:9 6;paint-order:stroke;transform-box:fill-box;transform-origin:center;animation:pg-breathe 2.4s ease-in-out infinite}.near .notch .arrow{fill:var(--warm);stroke:rgb(var(--key));stroke-width:5;stroke-linejoin:round;paint-order:stroke}.near .notch.met .ring{stroke-dasharray:none}@keyframes pg-breathe{0%,100%{transform:scale(1.02)}50%{transform:scale(1.26)}}
.hud[data-about=near] .hd svg{animation:pg-nod 1.7s ease-in-out .3s 2}@keyframes pg-nod{0%,100%{transform:none}25%{transform:translateY(-.55em)}70%{transform:translateY(.55em)}}
.near:has(.grab:focus-visible) .rail::after{content:"";position:absolute;left:50%;top:var(--y);width:2.4em;height:2.4em;margin:-1.2em 0 0 -1.2em;border:1.6px solid currentColor;border-radius:50%;box-shadow:0 0 0 1.6px rgb(var(--key))}
/* the last act: the scale stands against a morning sky, in dark ink with a pale edge to it */
.pg[data-tone=day] .near{color:var(--say);--key:var(--say-w)}.pg[data-tone=day] .near .hd .m-lit{fill:#fffaf0;stroke:var(--say);stroke-width:4.4}
.pg :is(.away,.ahead){position:absolute;left:0;top:0;width:max(3.2em,48px);height:max(3.2em,48px);margin:calc(max(3.2em,48px)/-2) 0 0 calc(max(3.2em,48px)/-2);opacity:0;visibility:hidden;color:#fbf5e4;touch-action:none;cursor:grab;transition:opacity .4s,visibility 0s .4s,transform .14s linear}.pg :is(.away,.ahead).on{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .4s,visibility 0s,transform .14s linear}
.away.her{color:#ee6244}.away.her[data-who=flora]{color:#f0b43c}:is(.away,.ahead) svg{width:100%;height:100%;fill:currentColor;stroke:rgb(var(--key));stroke-width:3.4;stroke-linejoin:round;paint-order:stroke;transition:transform .2s}:is(.away,.ahead):hover svg{transform:scale(1.1)}:is(.away,.ahead) .hollow{display:none;fill:rgba(var(--key),.62);stroke:rgb(var(--key));stroke-width:5}.away.behind .full{fill:none;stroke:currentColor;stroke-width:1.9;stroke-dasharray:4.3 2.2;paint-order:normal}.away.behind .hollow{display:block}.away.behind svg{display:block}
.pg .ahead{cursor:pointer}.ahead .b{fill:rgb(var(--key));stroke:rgb(var(--key));stroke-width:5;stroke-linejoin:round}.ahead .one path:not(.b){stroke:none}.ahead .one .g{fill:none;stroke:currentColor!important;stroke-width:1.9;paint-order:normal}.ahead.behind svg{display:block}
.hud[data-about=drag] .away.on:not(.her) svg{animation:pg-nudge 1.7s ease-in-out 3}
.hud[data-about=drag] .away.on:not(.her)::before{content:"";position:absolute;inset:-6%;border-radius:50%;border:2px solid currentColor;box-shadow:0 0 0 1.4px rgb(var(--key)),inset 0 0 0 1.4px rgb(var(--key));opacity:0;animation:pg-ping 2.4s ease-out infinite}@keyframes pg-ping{0%{opacity:0;transform:scale(.5)}18%{opacity:1}70%,100%{opacity:0;transform:scale(1.5)}} /* (the words want her moved, and she is not in the picture: over a roof or a tree the little moon alone is overlooked) */
.lead{position:absolute;left:0;top:0;opacity:0;visibility:hidden;color:#fbf5e4;pointer-events:none;transition:opacity .45s,visibility 0s .45s}.lead.on{opacity:1;visibility:visible;transition:opacity .45s}.lead:not(.on) .go{animation:none}
.lead .go{position:absolute;left:0;top:0;animation:pg-lead 3.1s cubic-bezier(.45,.05,.35,1) infinite}@keyframes pg-lead{0%{opacity:0;transform:none}14%,24%{opacity:1;transform:none}68%,80%{opacity:1;transform:translate(var(--dx),var(--dy))}93%,100%{opacity:0;transform:translate(var(--dx),var(--dy))}}
.lead i{position:absolute;left:calc(var(--r)*-1);top:calc(var(--r)*-1);width:calc(var(--r)*2);height:calc(var(--r)*2);box-sizing:border-box;border-radius:50%;border:1.8px solid currentColor;background:rgba(251,245,228,.34)}.lead svg{position:absolute;left:-26px;top:-13px;width:52px;height:65px;filter:drop-shadow(0 2px 3px rgba(var(--halo),.45))}
.hover{position:absolute!important;left:0;top:0;padding:.24em .6em .32em;opacity:0;transition:opacity .16s;font-size:1.02em;line-height:1;white-space:nowrap}.hover.on{opacity:1}

/* the voice: her lines in a lower corner on a wash that hugs them, prompts on a slip of paper in the middle */
.pg.done-open .voice{z-index:1} /* (above the shade the plate throws on the picture, or they would seem to be printed a second time, paler) */
.voice{position:absolute;inset:0;transition:opacity .35s;--vl:calc(var(--sl) + max(26px,5.4vw));--vr:calc(var(--sr) + max(26px,5.4vw));--vb:max(8vh,calc(var(--sb) + 26px))}
.voice .ln{position:absolute;bottom:var(--vb);max-width:min(34ch,calc(100% - var(--vl) - var(--vr)));width:max-content;font-size:1.86em;line-height:1.3;text-wrap:balance;isolation:isolate;transition:opacity .5s ease,transform .6s ease}
.voice .ln[data-at~=top]{bottom:auto;top:var(--vt)}
.voice .ln[data-at~=over]{bottom:var(--vo)}.voice .ln.late[data-at~=top]{top:calc(var(--st) + max(7vh,60px))} /* (the row of lamps has gone by then) */
.voice .ln[data-at^=l]{left:var(--vl)}.voice .ln[data-at^=r]{right:var(--vr)}.voice .ln[data-at~=slim]{max-width:min(21ch,calc(100% - var(--vl) - var(--vr)))}
/* one ink to a chapter; by day the pale wash is laid on thicker where it has the sea or the land to cover, and takes its colour from the foam. On open water, where it would lie like a stain, the letters are white and the sea under them is a little deeper */
.voice .ln{--w:var(--say-w);--k:.7}.pg[data-tone=night] .voice .ln{--k:.56}.pg[data-tone=night] .voice .bk{filter:blur(.5em)}.pg[data-tone=day] .voice .ln.on-sea{--k:.82}.pg[data-tone=day] .voice .ln.on-foam{--w:var(--foam)}.pg[data-tone=day] .voice .ln.on-deep{--w:var(--sea-w);--k:.5;color:var(--sea)}.pg[data-tone=day] .voice .ln.on-deep .bk{filter:blur(.6em)}
.voice .ln{color:var(--say);text-shadow:0 0 .07em rgba(var(--w),.95),0 0 .2em rgba(var(--w),.8),0 0 .5em rgba(var(--w),.6)}
.voice .ln{transition:opacity .5s ease,transform .6s ease,color 1.1s,text-shadow 1.1s}.voice .bk i{transition:background-color 1.1s} /* (the light may go while she is speaking) */
.voice .tx{position:relative;display:block}.voice .bk{position:absolute;inset:0;z-index:-1;filter:blur(.34em);animation:pg-in .7s both}.voice .bk i{font-style:inherit;color:transparent;text-shadow:none;background:rgba(var(--w),var(--k));padding:.02em .5em;margin:0 -.5em;-webkit-box-decoration-break:clone;box-decoration-break:clone}.voice .bk i::before{content:attr(data-t)}
.voice .w{opacity:0;animation:pg-ink .85s cubic-bezier(.2,.6,.3,1) both}
@keyframes pg-ink{from{opacity:0;filter:blur(.12em)}to{opacity:1;filter:none}}
.voice .ln.old{opacity:0;transform:translateY(-.34em)}
.voice .ln.ebba{font-style:italic;font-size:2.16em;padding-left:1.36em;line-height:1.24}
.voice .ln.ebba .fig{position:absolute;left:0;bottom:.06em;width:.98em;height:1.34em}
.hint{--halo:var(--deep);position:absolute;left:0;bottom:max(3.4vh,calc(var(--sb) + 12px));display:flex;align-items:center;gap:.75em;width:max-content;max-width:min(33em,calc(100vw - var(--sl) - var(--sr) - 28px));padding:.5em 1.05em .56em .95em;font-size:1.16em;line-height:1.22;color:var(--paper);opacity:0;transition:opacity .3s,transform .6s ease;isolation:isolate}
.hint.on{opacity:1;transition-duration:.45s,.6s}.hint p{text-wrap:balance}.hint::before{content:"";position:absolute;z-index:-1;inset:0;background:rgba(var(--deep),.84);clip-path:polygon(0 5%,9% 1%,31% 3.5%,58% 0,83% 3%,99.6% 1%,100% 48%,99.5% 96%,78% 100%,52% 97%,24% 100%,.5% 97%)}
.gest{height:2em;flex:none}.g-line{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.g-dash{stroke-dasharray:3 3.6}.g-moon{fill:currentColor}.g-body{fill:currentColor;stroke:rgb(var(--halo));stroke-width:1.8;paint-order:stroke}.g-who path{fill:currentColor}.g-who path.g-line{fill:none}.g-t{fill:currentColor;font-size:13.5px;text-anchor:middle}.g-t.g-in{font-size:11.5px;fill:rgb(var(--halo))}
.g-stick{animation:pg-stick 3s ease-in-out infinite}@keyframes pg-stick{0%,100%{transform:none}25%{transform:translate(-3.4px,0)}60%{transform:translate(3.4px,-1.4px)}}.g-blink{animation:pg-blink 1.8s ease-in-out infinite}@keyframes pg-blink{0%,55%,100%{opacity:1}72%{opacity:.35}}.g-swing{animation:pg-swing 3s ease-in-out infinite}@keyframes pg-swing{0%,12%,100%{transform:translate(-4px,1px)}60%{transform:translate(5px,1px)}}.g-roll{animation:pg-roll 1.6s ease-in-out infinite}@keyframes pg-roll{0%,100%{transform:none}50%{transform:translateY(2.4px)}}
.g-move{animation:pg-drag 2.8s ease-in-out infinite}@keyframes pg-drag{0%,8%,100%{transform:none}46%,58%{transform:translate(15px,-3px)}} /* there and back: a picture that only ever goes to the right is taken for advice */
.g-press{animation:pg-press 2s ease-in-out infinite}@keyframes pg-press{0%,30%,100%{transform:translate(1.5px,2.5px)}44%,56%{transform:none}}.g-ring{animation:pg-ring 2s ease-out infinite;transform-origin:24px 9px;transform-box:view-box}.g-ring2{animation-delay:.14s}@keyframes pg-ring{0%,40%{opacity:0;transform:scale(.4)}56%{opacity:1}100%{opacity:0;transform:scale(1.15)}}
.g-slide{animation:pg-slide 3s ease-in-out infinite}@keyframes pg-slide{0%,12%{transform:none}55%,70%{transform:translateY(15px)}100%{transform:none}}.g-pulse{animation:pg-pulse 2.6s ease-in-out infinite;transform-origin:28px 16px;transform-box:view-box}@keyframes pg-pulse{0%,100%{transform:none}50%{transform:scale(1.9)}}
.pg.bare :is(.hud,.voice,.hint,.away,.ahead,.hover){opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:opacity .5s,visibility 0s .5s!important}.pg.bare .hud *{pointer-events:none!important}
.set .about{font-style:italic;font-size:.92em;line-height:1.3;text-wrap:balance;margin:1.1em 0 .4em;padding:0 1em 0 0;opacity:.78}
.note{position:absolute!important;left:50%;bottom:max(7vh,calc(var(--sb) + 22px));transform:translateX(-50%);padding:.3em .8em .4em;opacity:0;pointer-events:none;transition:opacity .6s;white-space:nowrap}.note.on{opacity:1}
.pg.menu-open .voice,.pg.menu-open .hint,.pg.menu-open :is(.away,.ahead),.pg.menu-open .hover,.pg.menu-open .lead{opacity:0!important}.pg.menu-open .hud{opacity:0;visibility:hidden}

@media (max-aspect-ratio:1/1){.pg.done-open .voice .ln:not([data-at~=over],[data-at~=top]){opacity:0}}

/* pause */
.pause .wash{background:linear-gradient(to right,rgba(var(--wash),.88) 0,rgba(var(--wash),.72) 40%,rgba(var(--wash),.5) 100%)}
.pg .pause{overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain;touch-action:pan-y}.pause::-webkit-scrollbar{display:none}.pause .wash{position:fixed}
.pause .body{position:relative;min-height:100%;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;padding:calc(var(--st) + 10px) var(--mr) calc(var(--sb) + 10px) var(--ml)}
.pause .ti{font-size:3.5em;line-height:1;margin-left:-.02em;text-wrap:balance}
.pause .yr{font-style:italic;font-size:1.3em;margin-top:.4em}
.pause .menu{margin-top:1.8em}

/* settings: a printed form */
.set .wash{background:rgba(var(--wash),.62)}
.leaf{position:absolute;color:var(--ink);background-color:#f1e9d5;background-size:384px 384px}
.set .leaf{left:50%;top:50%;transform:translate(-50%,-50%);width:min(43em,calc(100vw - var(--sl) - var(--sr) - 28px));max-height:calc(100% - var(--st) - var(--sb) - 28px);display:flex;flex-direction:column;pointer-events:auto;padding:1.7em 2.4em 1em 3.4em}
.set .leaf>*{flex:none}.set .leaf>.rows{flex:0 1 auto;min-height:4em;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;outline:none;--a:0px;--b:0px;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 var(--a),#000 calc(100% - var(--b)),transparent 100%);mask-image:linear-gradient(to bottom,transparent 0,#000 var(--a),#000 calc(100% - var(--b)),transparent 100%)}
.set .rows{margin:0 -.8em;padding:0 .8em}.set .rows.more{--b:2.6em}.set .rows.less{--a:2.6em}.set .rows::-webkit-scrollbar{display:none}
.set h2{font-size:2.2em;line-height:1;margin-bottom:.55em}
.set .row{position:relative;display:grid;grid-template-columns:9.2em 1fr;align-items:center;min-height:2.62em;border-top:1px solid rgba(29,44,92,.3)}
.set .row:last-of-type{border-bottom:1px solid rgba(29,44,92,.3)}
.set .lab{font-size:1.12em;line-height:1.2}
.set .opts{display:flex;flex-wrap:wrap;gap:0 .3em;margin-left:-.6em}
.set .opts button{position:relative;pointer-events:auto;padding:.36em .72em;font-size:1.12em;line-height:1.2;color:#36426f}
.set .opts button svg{position:absolute;inset:.02em -.02em .0em;width:calc(100% + .04em);height:calc(100% - .02em);fill:none;stroke:var(--ink);stroke-width:1.7;opacity:0}
.set .opts button[aria-checked=true]{color:var(--ink)}.set .opts button[aria-checked=true] svg{opacity:1}
.set .opts button[aria-checked=true] svg{animation:pg-draw .34s ease-out}
@keyframes pg-draw{from{clip-path:inset(-10% 104% -10% -4%)}to{clip-path:inset(-10% -4% -10% -4%)}}
.set .sl{position:relative;height:2.5em;max-width:21em;pointer-events:auto;cursor:ew-resize;touch-action:none;outline:none}
.set .sl>svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}.set .sl .rl{fill:none;stroke:var(--indigo);stroke-width:1.4;vector-effect:non-scaling-stroke}
.set .sl .hd{position:absolute;top:50%;width:1.46em;height:1.46em;margin:-.73em 0 0 -.73em}.set .sl .hd svg{width:100%;height:100%}.set .sl .m-dark{fill:var(--indigo)}.set .sl .m-lit{fill:#fffaf0}.set .sl .m-rim{stroke:var(--indigo);stroke-width:2.4;opacity:1}
.set .mark{left:-1.9em}
.set .row .go{pointer-events:auto;justify-self:start;font-size:1.12em;line-height:1.2;padding:.36em 0;color:#36426f}.set .row .go span{border-bottom:1px solid rgba(29,44,92,.45)}.set .row.now .go{color:var(--ink)}
.set .end{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0 2em;margin-top:.45em;min-height:2.6em;position:relative}
.set .end button{pointer-events:auto;font-size:1.12em;padding:.4em 0;line-height:1.2}
.set .ask-erase{display:flex;gap:.4em 1.3em;align-items:center;flex-wrap:wrap}.set .ask-erase p{font-size:1.12em;margin-right:1em}

/* controls: four columns side by side, or one at a time */
.ctl .leaf{width:min(62em,calc(100vw - var(--sl) - var(--sr) - 28px));padding-left:2.6em;padding-right:2.6em}.ctl .top{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:0 2em;margin-bottom:.5em}.ctl h2{margin-bottom:.2em}.ctl .opts{display:none}
.ctl table{border-collapse:collapse;width:100%;table-layout:fixed}.ctl th,.ctl td{text-align:left;vertical-align:middle;font-weight:400;padding:.42em .8em .46em 0;line-height:1.22;border-top:1px solid rgba(29,44,92,.3)}.ctl tr:last-child>*{border-bottom:1px solid rgba(29,44,92,.3)}
.ctl th[scope=row]{font-size:1.1em;width:9.2em}.ctl tr:first-child th{border-top:0;font-style:italic;color:#36426f;padding-bottom:.2em}.ctl tr:first-child th:first-child{width:9.2em}.ctl td{color:#2b3764}
.ctl .ico{display:inline-block;width:1.3em;height:1.3em;vertical-align:-.3em;margin:0 .3em 0 .1em;color:var(--indigo)}.ctl .ico svg{width:100%;height:100%;fill:currentColor}.ctl .ico.i-lamp{width:1em;height:1.7em;vertical-align:-.45em}
.ctl kbd{display:inline-grid;place-items:center;min-width:1.5em;height:1.44em;padding:0 .36em .06em;margin:.06em .1em .06em 0;font:inherit;font-size:.94em;line-height:1;color:var(--ink);border:1.4px solid var(--indigo);border-radius:.24em .2em .26em .22em;vertical-align:middle}.ctl kbd svg{width:1em;height:1em;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.ctl kbd{overflow:hidden}@media (max-height:760px){.pg[data-text=large] .ctl :is(th,td){padding-top:.26em;padding-bottom:.3em}}
.ctl .end{justify-content:flex-end}.ctl .mark{transition:none}
@media (max-width:900px),(max-height:480px){.ctl .leaf{width:min(34em,calc(100vw - var(--sl) - var(--sr) - 28px))}.ctl .opts{display:flex}.ctl td,.ctl tr:first-child{display:none}.ctl [data-d=mouse] td[data-d=mouse],.ctl [data-d=touch] td[data-d=touch],.ctl [data-d=keys] td[data-d=keys],.ctl [data-d=pad] td[data-d=pad]{display:table-cell}.ctl th[scope=row]{width:auto}.ctl table{table-layout:auto}}

/* the end plate */
.done .wash{background:linear-gradient(to left,rgba(var(--wash),.55) 0,rgba(var(--wash),.3) 34%,rgba(var(--wash),0) 62%)}
.done .slip{position:absolute;right:max(3.4vw,calc(var(--sr) + 18px));top:50%;width:min(16.4em,calc(100vw - 48px));transform:translateY(-50%);clip-path:inset(0 0 100% 0)}
.done .leaf{position:relative;pointer-events:auto;padding:1.8em 1.6em 1.1em;max-height:calc(var(--full) - var(--st) - var(--sb) - 20px);overflow-y:auto;scrollbar-width:none;touch-action:pan-y}.done .leaf::-webkit-scrollbar{display:none}
.done.on .slip{animation:pg-unroll .85s cubic-bezier(.3,.1,.15,1) .1s both}@keyframes pg-unroll{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 -2% 0)}}
.done .moon{width:2.1em;height:2.1em;color:var(--indigo);margin-bottom:1.1em}.done .m-dark{fill:var(--indigo)}.done .m-lit{fill:#fbf6e8}.done .m-rim{stroke:var(--indigo);stroke-width:1.7;opacity:1}
.done .ti{font-size:2.7em;line-height:.98;text-wrap:balance;margin-left:-.02em}.done .yr{font-style:italic;font-size:1.14em;margin-top:.5em}
.done .nt{font-size:1.14em;line-height:1.34;margin-top:.9em;max-width:11.4em;text-wrap:balance}
.done .seal{position:absolute;right:1.3em;bottom:1.1em;width:3.5em;height:3.5em;fill:var(--seal);transform:rotate(-5deg)}
.done.on .seal{animation:pg-stamp .42s cubic-bezier(.2,.9,.3,1) 1s both}@keyframes pg-stamp{0%{opacity:0;transform:rotate(-2deg) scale(1.7)}45%{opacity:1;transform:rotate(-5deg) scale(.95)}100%{opacity:1;transform:rotate(-5deg)}}
.done .menu{margin-top:1.5em;width:100%;padding-top:.8em;border-top:1px solid rgba(29,44,92,.4)}.done .menu button{text-shadow:none;opacity:1;color:#2b3764;font-size:1.14em}.done .menu button.now{color:var(--ink)}
.done .menu .leave{margin-top:.75em}.done .menu button.big{text-wrap:balance;font-size:1.5em;color:var(--ink);line-height:1.12;padding-bottom:.4em}.done .menu button.big i{display:inline;opacity:1;font-size:1em;margin-left:0}

/* the ending */
.end-s{--fg:#1d2450;--halo:252,240,220;--wash:251,235,212;color:var(--fg)}
.end-s .wash{background:radial-gradient(ellipse 88% 96% at 4% 100%,rgba(var(--wash),.95) 0,rgba(var(--wash),.88) 42%,rgba(var(--wash),.46) 70%,rgba(var(--wash),0) 100%)}
.end-s .sp{position:absolute;left:var(--ml);right:var(--mr);bottom:max(14vh,calc(var(--sb) + 40px));opacity:0;transition:opacity 1.6s ease;max-width:44em;text-shadow:0 0 .5em rgba(var(--halo),.7)}
@media (min-aspect-ratio:1/1){.end-s .sp{right:max(var(--mr),42vw)}} /* (the two of them sit in the right half) */
.end-s .sp.on{opacity:1;transition:opacity 1.9s ease}
.end-s .km{font-size:clamp(3.5em,9.6vw,8.6em);line-height:1;font-variant-numeric:lining-nums;white-space:nowrap;margin-left:-.02em}.end-s .km small{font-size:.4em;margin-left:.3em}
.end-s .big{font-size:2.5em;line-height:1.2;max-width:19em;text-wrap:balance}.end-s .sm{font-size:1.42em;line-height:1.4;margin-top:.7em;max-width:30em;text-wrap:balance;min-height:1.4em}.end-s .sm+.sm{margin-top:.5em}.end-s .two{display:grid}.end-s .two>*{grid-area:1/1}.end-s .two .room{visibility:hidden}
.end-s .word{width:min(52vw,80vh)}

@media (max-aspect-ratio:1/1){
  .pg{--ml:max(9.2vw,calc(var(--sl) + 34px));--mr:max(6vw,calc(var(--sr) + 20px))}
  .title .wash{background:linear-gradient(to top,rgba(var(--wash),.94) 0,rgba(var(--wash),.86) 42%,rgba(var(--wash),.4) 60%,rgba(var(--wash),0) 78%)}
  .title .entry{top:auto;bottom:max(6vh,calc(var(--sb) + 24px));transform:none;width:min(76vw,60vh)}
  .title .menu{margin-top:1.3em}.def{font-size:1.14em;width:max-content;max-width:calc(100vw - var(--ml) - 18px)}.title .menu.many{display:grid;grid-template-columns:max-content max-content;column-gap:2.6em}.title .menu.many button:first-of-type{grid-column:1/-1;justify-self:start}
  .alm{--col:max(9.2em,42vw);--sheet:min(24.5em,calc(var(--full) - var(--st) - var(--sb) - 8.8em))}.alm .t{font-size:1.45em}.alm .y{font-size:1.08em}.alm .moon{width:4.4em;height:4.4em;margin:1em 0}.alm .num{font-size:1.1em}
  .alm .ch>button.go{padding-top:1.4em}
  .pg[data-text=large] .set .opts{gap:0;margin-left:-.42em}.pg[data-text=large] .set .opts button{padding:.3em .42em;letter-spacing:-.004em}.pg[data-text=large] .set h2{font-size:1.9em;margin-bottom:.4em}.pg[data-text=large] .set .row{padding:.38em 0 0}.pg[data-text=large] .who{flex-direction:column;align-items:flex-start;gap:.42em}.pg[data-text=large] .hint .gest{height:1.6em}
  .pg[data-text=large] .set .end{margin-top:.2em}.ctl .leaf{padding-left:1.4em!important;padding-right:1.2em}.ctl .opts{gap:0!important;margin-left:-.5em}.ctl .opts button{padding:.3em .56em}.pg[data-text=large] .ctl .opts button{padding:.3em .4em;letter-spacing:-.01em}
  .card .txt{max-width:calc(100% - var(--ml) - var(--mr));bottom:max(13vh,calc(var(--sb) + 60px))}.card .ti{font-size:clamp(3.2em,16vw,6.4em)}.pg[data-text=large] .card .txt{bottom:max(10vh,calc(var(--sb) + 56px))}.pg[data-text=large] .card .ti{font-size:min(3.2em,15.4vw)}.pg[data-text=large] .card .yr{font-size:1.4em}
  .card .disc{right:auto;left:50%;top:29%;width:min(62vw,38vh);height:min(62vw,38vh);transform:translate(-50%,-50%)}
  .who{left:calc(var(--sl) + max(1.1em,2.2vw))}
  .lamps{left:calc(var(--sl) + max(1.1em,2.2vw) - (var(--w) - 1.06em)/2)}.tools .ask .tab{right:0;top:calc(100% - .1em);transform:none}
  .voice{--vl:calc(var(--sl) + 24px);--vr:calc(var(--sr) + 24px);--vb:max(6.5vh,calc(var(--sb) + 24px))}.voice .ln{font-size:1.52em}.voice .ln.ebba{font-size:1.72em}
  .near{top:46%}.pg[data-text=large] .near{top:42.5%}
  .set .leaf{padding:1.3em 1.2em .8em 2.6em}.set .row{grid-template-columns:1fr;padding:.5em 0 .1em}.set .lab{line-height:1.1}.set .mark{left:-1.72em}
  .done .wash{background:linear-gradient(to top,rgba(var(--wash),.6) 0,rgba(var(--wash),.3) 50%,rgba(var(--wash),0) 80%)}
  .done .slip{right:auto;left:50%;top:auto;bottom:max(4vh,calc(var(--sb) + 20px));transform:translateX(-50%);width:min(24em,calc(100vw - 40px))}.done .leaf{padding:1.3em 1.5em .8em}.done .moon{position:absolute;right:1.4em;top:1.4em;margin:0;width:1.8em;height:1.8em}.done .ti{padding-right:.82em}.done .menu{margin-top:1em;padding-top:.5em}.done .nt{margin-top:.6em}
  .end-s .wash{background:linear-gradient(to top,rgba(var(--wash),.94) 0,rgba(var(--wash),.84) 32%,rgba(var(--wash),.36) 50%,rgba(var(--wash),0) 66%)}.end-s .word{width:74vw}.end-s .big{font-size:1.9em}.end-s .km{font-size:clamp(2.6em,13.4vw,6em)}.end-s .sm{font-size:1.24em}
}
/* a telephone with the browser's bars showing: two rows under the word, so that it can stand clear of the world */
@media (max-aspect-ratio:1/1) and (max-height:700px){
  .title .entry{bottom:max(24px,calc(var(--sb) + 14px))}.title :is(.menu,.menu.many){display:flex;flex-flow:row wrap;column-gap:1.5em;margin-top:.9em;max-width:none;width:calc(100vw - var(--ml) - 10px)}.title .menu button{padding-right:0}.title .menu button:first-of-type{flex:0 0 100%}
}
@media (max-height:480px) and (min-aspect-ratio:1/1){
  .pg{--mb:max(5vh,calc(var(--sb) + 10px))}.pg[data-text=large]{--fs:18.8px}
  .title .entry{width:min(43vw,96vh)}.title .menu{margin-top:.8em}.def{margin-top:.42em;font-size:1.06em}.title .menu button{font-size:1.26em}
  .alm{--sheet:min(19.6em,calc(var(--full) - var(--sb) - var(--st) - 3.3em));--col:max(7em,14vw)}.alm .head{position:absolute;bottom:auto;top:calc(var(--st) + .5em)}.alm .head h2{font-size:1.5em}.alm .sheet{top:auto;bottom:calc(var(--sb) + 0px);transform:none}.alm .foot{top:calc(var(--st) + .2em);justify-content:flex-end}
  .alm .moon{width:2.5em;height:2.5em;margin:.5em 0}.alm .ch>button.go{padding-top:.7em}
  .pg[data-text=large] .alm{--col:9.1em}.pg[data-text=large] .alm .t{min-height:1.12em}
  .pg[data-text=large] .set .opts button{padding:.36em .36em}.pg[data-text=large] .set .row{grid-template-columns:5.5em 1fr}.pg[data-text=large] .set .rows{column-gap:1.5em}
  .card .ti{font-size:clamp(3em,9vw,5em)}.card .txt{bottom:max(13vh,calc(var(--sb) + 20px))}.card .n,.card .yr{font-size:1.36em}
  .who{left:calc(var(--sl) + max(1.1em,2.2vw));top:calc(var(--st) + max(.5em,1.6vh) + max(2.9em,44px) + .1em);flex-direction:column;gap:.5em;align-items:flex-start}
  .voice{--vl:calc(var(--sl) + max(22px,3.6vw));--vr:calc(var(--sr) + max(22px,3.6vw));--vb:max(7vh,calc(var(--sb) + 14px))}.voice .ln{font-size:1.44em}.voice .ln.ebba{font-size:1.6em}.voice .ln{max-width:min(30ch,calc(100% - var(--vl) - var(--vr)))}
  .near{--nh:clamp(8.5em,42vh,12em)}
  .pause .ti{font-size:2.6em}.pause .menu{margin-top:.8em}.pause .menu button{padding:.16em .5em .16em 0}
  .set .leaf{width:calc(100vw - var(--sl) - var(--sr) - 28px);padding:1em 1.6em .5em 2.8em}.ctl .leaf{padding-left:1.6em}.set h2{font-size:1.6em}.set .rows{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:max-content;column-gap:2.2em}.set .rows>.row:has([data-k=rings],[data-k=quality]){grid-column:1/-1}.ctl .rows{display:block}
  .title .menu{display:grid;grid-template-columns:max-content max-content;column-gap:2.6em}.title .menu button:first-of-type{grid-column:1/-1;justify-self:start}.set .row{grid-template-columns:5.6em 1fr}.set .opts{margin-left:-.4em;gap:0}.set .opts button{padding:.36em .5em}.set .row:last-of-type{border-bottom:0}
  .done .slip{width:min(15.6em,44vw)}.done .leaf{padding:1em 1.3em .5em}.done .moon{display:none}.done .ti{font-size:2em}.done .seal{width:3.2em;height:3.2em;bottom:1em;right:1.2em}.done .nt{margin-top:.4em}.done .menu{margin-top:.7em;padding-top:.3em}
  .end-s .big{font-size:1.9em}.end-s .km{font-size:clamp(3em,11vw,5em)}
}
@media (max-height:340px) and (min-aspect-ratio:1/1){ /* a slot of a window: the pause page goes to two columns, as the title does */
  .pause .ti{font-size:2.1em}.pause .yr{font-size:1.15em;margin-top:.2em}.pause .menu{margin-top:.4em;display:grid;grid-template-columns:max-content max-content;column-gap:2.6em}.pause .menu button:first-of-type{grid-column:1/-1;justify-self:start}
  .pg[data-text=large] .done .nt{display:none}.done .leaf{padding-top:.7em}
}
@media (max-height:480px) and (min-aspect-ratio:1/1) and (pointer:coarse){.pause .menu{display:grid;grid-template-columns:max-content max-content;column-gap:2.6em}.pause .menu button:first-of-type{grid-column:1/-1;justify-self:start}} /* (seven entries as tall as a fingertip do not stand one under another on a telephone lying on its side) */
@media (max-aspect-ratio:1/1) and (max-height:540px),(max-aspect-ratio:1/1) and (max-width:340px){ /* the smallest telephones */
  .pg{--fs:16px}.pg[data-text=large]{--fs:18.5px}.pg .who{flex-direction:column;align-items:flex-start;gap:.42em}
  .alm .moon{width:2.1em;height:2.1em;margin:.45em 0 .5em}.alm .t{min-height:1.12em}
  .pg[data-text=large] :is(.title .def,.done .nt){display:none}.done .ti{font-size:2.3em}.done .seal{width:2.9em;height:2.9em}.pause .ti{font-size:2.3em}
}
@media (pointer:coarse){.lamps{--w:min(44px,calc((100vw - var(--sl) - var(--sr) - max(5.6em,96px) - 1.2em)/var(--n)))}.menu button,.quiet,.set .end button{min-height:44px}.set .opts button,.set .row .go{min-height:42px;display:flex;align-items:center}}

.night{--halo:var(--deep);--wash:var(--deep);--fg:#f3ecd9;color:#f3ecd9}
.pg.held .voice *,.pg.held .hint *{animation-play-state:paused!important}
.pg.calm *,.pg.calm *::before{animation-duration:.01s!important;animation-delay:0s!important;animation-iteration-count:1!important}
.pg.calm .screen,.pg.calm .voice .ln,.pg.calm .hud .grp,.pg.calm .hint{transition-property:opacity,visibility}.pg.calm .mark,.pg.calm .walker,.pg.calm .sheet{transition:none!important}
.pg.calm .voice .w{animation:pg-in .01s both!important}.pg.calm .voice .ln{animation:pg-in .8s both!important}.pg.calm .g-move,.pg.calm .g-ring,.pg.calm .g-press,.pg.calm .g-slide,.pg.calm .g-pulse{animation:none!important}
.pg.calm .away::before{animation:none!important;opacity:.9!important}.pg.calm .voice .ln.old{transform:none;animation:pg-gone .5s both!important}@keyframes pg-gone{from{opacity:1}to{opacity:0}}.pg.calm .voice .bk{animation:none}.pg.calm :is(.g-stick,.g-blink,.g-swing,.g-roll,.lamps .due svg,.lamps .out svg,.ask.call svg,.who button,.away svg,.ahead svg,.near .hd svg,.near .ring,.lead .go){animation:none!important}.pg.calm .lamps .out .l-smoke{animation:pg-out 3.4s linear both!important}.pg.calm .lamps .out :is(.l-glass,.l-glow),.pg.calm .lamps .risk svg{animation:none!important}.pg.calm .lamps .risk :is(.l-glass,.l-glow){animation:none!important;opacity:.35}.pg.calm .lamps :is(.out,.hit) button::before{transform:none;animation:pg-glow 3s linear both!important}.pg.calm .lamps .stir svg{animation:none!important}.pg.calm .lamps .stir button::before{transform:none;animation:pg-glow 2.4s linear both!important}@keyframes pg-glow{0%,100%{opacity:0}30%,65%{opacity:1}}
`;
