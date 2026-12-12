import { bootElements } from '@/features/landscape/elements';

/**
 * The ink boot: runs in <head>, before first paint. It reads no styles. Keep it tiny.
 *   html.js            JS is on (CSS shows the JS-only controls and folds what JS will fold)
 *   html.is-still      "Still the landscape" is on (remembered across visits: localStorage 'ink:still')
 *   html.games-wait, html.thumbs-wait    on Home the folding screen and the first game row can enter separately.
 *   Keep lazy images outside the browser's look-ahead range until their group is visible or the reader scrolls.
 *   html.el-<name>     server-rendered by the root layout; QA builds drop the ones switched off in this browser
 * A band still that fails to load is hidden (a capturing error listener: error events do not bubble, and this one
 * hears a failure from before the page hydrates), so Chrome's broken-image box never shows in the band.
 */
const BOOT = `(function(d,w){var h=d.documentElement,l=null;h.classList.add('js');
if(w.location.pathname==='/'&&!w.location.hash&&!w.scrollY&&w.IntersectionObserver){
  var io,panels='games-wait',thumbs='thumbs-wait';
  h.classList.add(panels,thumbs);
  function show(){if(io)io.disconnect();h.classList.remove(panels,thumbs)}
  w.addEventListener('scroll',show,{passive:true,once:true});
  d.addEventListener('DOMContentLoaded',function(){
    var card=d.querySelector('[data-games]'),row=card&&card.querySelector('[data-pick]');
    if(!row||!h.classList.contains(panels))return show();
    io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){h.classList.remove(e.target===card?panels:thumbs);io.unobserve(e.target)}
      });
    });
    io.observe(card);io.observe(row);
  },{once:true});
}
d.addEventListener('error',function(e){var t=e.target;if(t&&t.closest&&t.closest('.band__part'))t.style.visibility='hidden'},true);
try{l=w.localStorage}catch(e){}
try{if(l&&l.getItem('ink:still')==='1')h.classList.add('is-still')}catch(e){}
${bootElements()}})(document,window);`;

export function BootScript() {
  return <script dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
