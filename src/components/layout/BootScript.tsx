import { bootElements } from '@/features/landscape/elements';

/**
 * The ink boot: runs in <head>, before first paint. Ask both first-screen faces to decode while the body is parsed.
 * This never waits for the fonts. Browsers without this API keep the ordinary CSS swap.
 *   html.js            JS is on (CSS shows the JS-only controls and folds what JS will fold)
 *   html.is-still      "Still the landscape" is on (remembered across visits: localStorage 'ink:still')
 *   html.games-wait    the folding screen waits until it is visible or the reader scrolls.
 *   html.el-<name>     server-rendered by the root layout; QA builds drop the ones switched off in this browser
 * A band still that fails to load is hidden (a capturing error listener: error events do not bubble, and this one
 * hears a failure from before the page hydrates), so Chrome's broken-image box never shows in the band.
 */
const BOOT = `(function(d,w){var h=d.documentElement,l=null;h.classList.add('js');
try{d.fonts.forEach(function(f){if(f.family==='ink'||f.family==='text')f.load().catch(function(){})})}catch(e){}
if(w.location.pathname==='/'&&!w.location.hash&&w.IntersectionObserver){
  var io,panels='games-wait';
  h.classList.add(panels);
  function show(){if(io)io.disconnect();h.classList.remove(panels)}
  w.addEventListener('scroll',show,{passive:true,once:true});
  d.addEventListener('DOMContentLoaded',function(){
    var card=d.querySelector('[data-games]');
    if(!card||!h.classList.contains(panels))return show();
    io=new IntersectionObserver(function(entries){if(entries[0].isIntersecting)show()});
    io.observe(card);
  },{once:true});
}
d.addEventListener('error',function(e){var t=e.target;if(t&&t.closest&&t.closest('.band__part'))t.style.visibility='hidden'},true);
try{l=w.localStorage}catch(e){}
try{if(l&&l.getItem('ink:still')==='1')h.classList.add('is-still')}catch(e){}
${bootElements()}})(document,window);`;

export function BootScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
