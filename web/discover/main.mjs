import {CATEGORIES,SOCIAL,normalizeFeed,filterRows,labelTime,labelPrice} from "./model.mjs";
import {PUBLIC_FEED,EVENTS_URL,CHAT_URL} from "./config.mjs";
import {deckFor,cleanPassport,completeMission,passportSummary,inviteUrl} from "./social.mjs";
import {openAtlas} from "./atlas.mjs";
const $=id=>document.getElementById(id);
const state={rows:[],category:"all",social:"all",query:"",when:"all",onlySaved:false,selected:null};
let saved=new Set();try{const parsed=JSON.parse(localStorage.getItem("lumee-map-saved-v1")||"[]");if(Array.isArray(parsed))saved=new Set(parsed.filter(v=>typeof v==="string"))}catch{}
let map=null, markers=new Map();
let passport=cleanPassport({});try{passport=cleanPassport(JSON.parse(localStorage.getItem("lumee-passport-v1")||"{}"))}catch{}
let game=null,adultOptIn=false;
const gameDialog=$("game-dialog");
function updatePassport(){const p=passportSummary(passport);$("passport-level").textContent=p.level;$("xp").textContent=p.xp;}
function persistPassport(){try{localStorage.setItem("lumee-passport-v1",JSON.stringify(passport))}catch{}updatePassport()}
function renderGame(){if(!game)return;const deck=deckFor(game.mode),ended=game.index>=deck.length;
 $("game-counter").textContent=ended?"QUEST FINISHED":"ROUND "+(game.index+1)+" / "+deck.length;
 $("game-prompt").textContent=ended?"Nice to meet you.":deck[game.index][0];$("game-copy").textContent=ended?(game.answered?"You can mark this activity complete or simply close it.":"All prompts skipped. Try again another time."):deck[game.index][1];
 $("game-status").textContent=ended&&passport[game.id]?"Already recorded in your passport.":"";
 $("game-next").hidden=ended;$("game-skip").hidden=ended;$("game-finish").hidden=!ended||!game.answered||!!passport[game.id];
}
function startGame(row){const mode=state.social==="all"?"all":state.social;if(mode==="date"&&!adultOptIn)return;
 game={id:row.id,mode,index:0,answered:0};$("game-mode").textContent=mode==="date"?"18+ DATE IDEAS":mode==="network"?"NETWORK QUEST":mode==="friends"?"FRIEND QUEST":"SOCIAL QUEST";
 $("game-title").textContent="Break the ice.";$("game-intro").textContent="Play together on one device. Take turns, skip anything, and share only by mutual choice. No answers are recorded.";renderGame();gameDialog.showModal();
}
$("game-close").onclick=()=>gameDialog.close();
$("game-next").onclick=()=>{if(!game||game.index>=deckFor(game.mode).length)return;game.index++;game.answered++;renderGame()};
$("game-skip").onclick=()=>{if(!game||game.index>=deckFor(game.mode).length)return;game.index++;renderGame()};
$("game-finish").onclick=()=>{if(!game||game.index<deckFor(game.mode).length||!game.answered)return;passport=completeMission(passport,game.id);persistPassport();renderGame();$("game-status").textContent="Mission recorded on this device. +25 XP (once per mission).";render()};
$("reset-passport").onclick=()=>{if(confirm("Reset local quest progress? Your saved event list is not affected.")){passport=cleanPassport({});persistPassport();render()}};

const invited=new URLSearchParams(location.search).get("mission");
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function link(href,label,cls="cta"){const a=el("a",cls,label);a.href=href;a.target="_blank";a.rel="noopener noreferrer";return a}
function message(t){$("map-message").textContent=t;$("map-message").hidden=!t}
function save(id){saved.has(id)?saved.delete(id):saved.add(id);try{localStorage.setItem("lumee-map-saved-v1",JSON.stringify([...saved]))}catch{}render()}
const mediaReduce=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
function select(id,move=true){const m=state.rows.find(r=>r.id===id);if(!m)return;state.selected=id;if(move&&innerWidth<780)document.querySelector(".map-shell").scrollIntoView({behavior:mediaReduce()?"instant":"smooth",block:"start"});if(move&&map){map.easeTo({center:[m.lon,m.lat],zoom:Math.max(map.getZoom(),13.4),duration:mediaReduce()?0:850,padding:{top:76,right:36,bottom:innerWidth<780?140:110,left:36}})}render()}
function renderDetail(){const row=state.rows.find(r=>r.id===state.selected);$("detail").hidden=!row;if(!row)return;const c=$("detail-content");c.replaceChildren(el("div","type",CATEGORIES[row.category].label.toUpperCase()+" / "+(row.demo?"DEMO MISSION":"PUBLIC EVENT")),el("h2","",row.title),el("p","detalle",[row.venue,row.area].filter(Boolean).join(" · ")),el("p","",labelTime(row)+" · "+labelPrice(row)),el("p","",row.description));
 if(row.demo){c.append(link(EVENTS_URL,"Browse actual Lumee events ↗"));if(row.gameUrl)c.append(link(row.gameUrl,"Play SHOT demo ↗","cta secondary"))}
 else{if(row.ticketUrl)c.append(link(row.ticketUrl,"See tickets ↗"));if(row.gameUrl)c.append(link(row.gameUrl,"Play this mission ↗","cta secondary"));if(row.videoUrl)c.append(link(row.videoUrl,"Watch event flyer ↗","cta secondary"))}
 const invite=el("button","cta secondary","Invite someone");invite.type="button";const status=el("p","invite-status","");
 invite.onclick=async()=>{const u=new URL(inviteUrl(location.href,row.id));try{if(navigator.share){await navigator.share({title:row.title,text:row.demo?"Explore this example Atlanta mission with me.":"Want to go together? "+row.title,url:u.href});status.textContent="Share sheet completed."}else if(navigator.clipboard){await navigator.clipboard.writeText(u.href);status.textContent="Invite link copied."}else status.textContent=u.href}catch(e){if(e.name!=="AbortError")status.textContent=u.href}};
 const quest=el("button","cta quest",passport[row.id]?"Play icebreaker again":"Play together · icebreaker");quest.type="button";quest.onclick=()=>startGame(row);
 c.append(quest,invite,status,link(CHAT_URL,"Plan together in Lumee Chat ↗","cta secondary"),link("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(row.lat+","+row.lon),"Open venue location ↗","cta secondary"));
}
function renderMarkers(visible){
 if(!map)return;const ids=new Set(visible.map(r=>r.id));
 for(const [id,marker] of markers){if(!ids.has(id)){marker.remove();markers.delete(id)}}
 for(const row of visible){const cat=CATEGORIES[row.category];if(!markers.has(row.id)){const b=el("button","marker",cat.icon);b.type="button";b.style.setProperty("--cat",cat.color);b.setAttribute("aria-label",row.title);b.onclick=()=>select(row.id);const marker=new maplibregl.Marker({element:b,anchor:"bottom"}).setLngLat([row.lon,row.lat]).addTo(map);markers.set(row.id,marker)}markers.get(row.id).getElement().setAttribute("aria-pressed",String(state.selected===row.id))}
}
function render(){updatePassport();const visible=filterRows(state.rows,{...state,saved});if(state.selected&&!visible.some(r=>r.id===state.selected))state.selected=null;
 $("saved-count").textContent=saved.size;$("total").textContent=visible.length+(visible.length===1?" result":" results");$("list-title").textContent=state.onlySaved?"Saved missions":"Explore missions";
 $("discover").setAttribute("aria-pressed",String(!state.onlySaved));$("saved").setAttribute("aria-pressed",String(state.onlySaved));
 for(const b of $("social-filters").children)b.setAttribute("aria-pressed",String(b.dataset.social===state.social));
 for(const b of $("filters").children)b.setAttribute("aria-pressed",String(b.dataset.cat===state.category));
 const list=$("list");list.replaceChildren();
 if(!visible.length)list.append(el("div","empty",state.onlySaved?"Nothing saved yet. Save events to find them later.":"No matching events. Change the filters."));
 for(const row of visible){const cat=CATEGORIES[row.category];const card=el("article","event-card"+(state.selected===row.id?" selected":""));card.style.setProperty("--cat",cat.color);const tag=el("span","pin-tag",cat.icon);tag.setAttribute("aria-hidden","true");const b=el("button","event-select");b.type="button";b.append(el("b","",row.title),el("small","",row.venue+" · "+labelPrice(row)),el("small","",labelTime(row)));if(passport[row.id])b.append(el("small","quest-done","✓ Quest completed"));b.onclick=()=>select(row.id);const s=el("button","save",saved.has(row.id)?"♥":"♡");s.type="button";s.setAttribute("aria-label",(saved.has(row.id)?"Remove ":"Save ")+row.title);s.setAttribute("aria-pressed",String(saved.has(row.id)));s.onclick=()=>save(row.id);card.append(tag,b,s);list.append(card)}
 renderMarkers(visible);renderDetail();
}
function resetMap(){if(!map)return;const visible=filterRows(state.rows,{...state,saved});if(visible.length){const bounds=new maplibregl.LngLatBounds();visible.forEach(r=>bounds.extend([r.lon,r.lat]));map.fitBounds(bounds,{padding:innerWidth<780?{top:80,bottom:35,left:45,right:45}:90,maxZoom:13,duration:mediaReduce()?0:800})}else map.easeTo({center:[-84.388,33.758],zoom:11.35,duration:0})}
for(const [key,label] of Object.entries(SOCIAL)){const b=el("button","",label);b.type="button";b.dataset.social=key;b.onclick=()=>{if(key==="date"&&!adultOptIn){if(!confirm("Date Ideas is for adults 18+. Are you 18 or older?"))return;adultOptIn=true}state.social=key;$("social-note").textContent=key==="date"?"Public date ideas for adults 18+. No user locations or matchmaking are shown.":key==="network"?"Find events suited to connecting with other professionals.":key==="friends"?"Discover activities to enjoy with friends or meet new people.":"Find local experiences to share with friends or discover solo.";render()};$("social-filters").append(b)}
for(const [cat,c] of Object.entries(CATEGORIES)){const b=el("button","",c.label);b.dataset.cat=cat;b.type="button";b.onclick=()=>{state.category=cat;render()};$("filters").append(b)}
$("search").addEventListener("input",e=>{state.query=e.target.value;render()});
$("when").addEventListener("change",e=>{state.when=e.target.value;render()});
$("discover").onclick=()=>{state.onlySaved=false;render()};$("saved").onclick=()=>{state.onlySaved=true;render()};$("close-detail").onclick=()=>{state.selected=null;render()};
$("recenter").onclick=resetMap;$("pitch").onclick=()=>{if(!map)return;const active=map.getPitch()>10;map.easeTo({pitch:active?0:48,duration:mediaReduce()?0:550});$("pitch").setAttribute("aria-pressed",String(!active))};
async function fetchFeed(url){const r=await fetch(url,{cache:"no-cache",credentials:"omit"});if(!r.ok)throw Error("Event feed "+r.status);return normalizeFeed(await r.json())}
(async()=>{
 try{state.rows=await fetchFeed(PUBLIC_FEED||"./events.json");$("notice").textContent=PUBLIC_FEED?(state.rows.some(r=>r.demo)?"Public feed includes clearly labeled examples.":"Public event feed · dates in Atlanta local time."):"Demo map: examples at real Atlanta places. No events are booked or scheduled."}
 catch(e){if(PUBLIC_FEED){try{state.rows=await fetchFeed("./events.json")}catch{}$("notice").textContent="Public feed unavailable. Showing example missions only."}else $("notice").textContent="Event data unavailable."}
 if(invited&&state.rows.some(r=>r.id===invited))state.selected=invited;render();try{map=await openAtlas(message);render();if(state.selected)select(state.selected,true);else resetMap()}catch(e){message("Interactive map unavailable on this device. Use the event list and venue links.");$("recenter").disabled=true;$("pitch").disabled=true;console.error(e)}
})();
