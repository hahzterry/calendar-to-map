import test from "node:test";
import assert from "node:assert/strict";
import {readFile,stat,readdir} from "node:fs/promises";
import {normalizeFeed,filterRows,labelPrice,labelTime,safeLink} from "../web/discover/model.mjs";
import {deckFor,completeMission,cleanPassport,passportSummary,inviteUrl} from "../web/discover/social.mjs";
import {style} from "../web/discover/atlas.mjs";
const read=async p=>JSON.parse(await readFile(p,"utf8"));
const sample=normalizeFeed(await read("web/discover/events.json"));
test("seven example missions have real Atlanta coordinates and are explicitly not scheduled",()=>{
 assert.equal(sample.length,7);assert.ok(sample.every(r=>r.demo&&r.start===null&&r.lat>=33.6&&r.lat<=33.95&&r.lon>=-84.65&&r.lon<=-84.2));
 assert.equal(filterRows(sample,{when:"today"}).length,0);assert.equal(filterRows(sample,{social:"network"}).length,1);assert.equal(filterRows(sample,{social:"date"}).length,4+1);assert.equal(filterRows(sample,{category:"sports"}).length,1);assert.equal(filterRows(sample,{query:"Piedmont"}).length,1);
 assert.equal(filterRows(sample,{onlySaved:true,saved:new Set([sample[0].id])}).length,1);
});
test("public feeds validate coordinates, time, unique stable IDs and HTTPS links",()=>{
 const m={id:"public-demo",title:"Public event",lat:33.75,lon:-84.39,start:"2027-01-02T18:00:00-05:00",end:"2027-01-02T20:00:00-05:00",priceUSD:19.5,ticketUrl:"javascript:alert(1)",category:"__proto__",social:["date","date","unknown"]};
 const rows=normalizeFeed([m,m,{...m,id:"bad id"},{...m,id:"badtime",start:"2027-01-02"},{...m,id:"elsewhere",lat:34},{...m,id:"badcoords",lat:"33.75"}]);
 assert.equal(rows.length,1);assert.equal(rows[0].ticketUrl,null);assert.equal(rows[0].category,"community");assert.deepEqual(rows[0].social,["date"]);assert.equal(labelPrice(rows[0]),"$19.50");assert.match(labelTime(rows[0]),/6:00 PM/);
 assert.equal(safeLink("http://example.com"),null);assert.equal(safeLink("https://user:pass@example.com"),null);assert.equal(safeLink("https://lumeebooth.com/events/"),"https://lumeebooth.com/events/");
});
test("date filters use Atlanta time and keep currently ongoing events",()=>{
 const r={id:"one",title:"Evening event",lat:33.75,lon:-84.4,start:"2027-01-03T00:30:00Z",end:"2027-01-03T03:00:00Z"};
 const rows=normalizeFeed([r]);assert.equal(filterRows(rows,{when:"today",now:new Date("2027-01-02T23:00Z")}).length,1);
 assert.equal(filterRows(rows,{when:"today",now:new Date("2027-01-03T01:00Z")}).length,1);
 assert.equal(filterRows(rows,{now:new Date("2027-01-03T04:00Z")}).length,0);
});
test("pass-and-play decks, safe invitation and local once-per-mission XP",()=>{
 assert.equal(deckFor("date").length,3);assert.match(deckFor("date")[2][1],/both want to/);
 let p=completeMission({},sample[0].id);p=completeMission(p,sample[0].id);assert.deepEqual(passportSummary(p),{count:1,xp:25,level:"CITY ROOKIE"});
 p=completeMission(p,"no spaces!");assert.equal(passportSummary(p).xp,25);
 assert.equal(passportSummary(cleanPassport({evil:42,valid:true})).xp,25);
 const url=new URL(inviteUrl("https://map.lumeebooth.com/?private=secret#section","atl-stadium"));assert.equal(url.search,"?mission=atl-stadium");assert.equal(url.hash,"");
});
test("Atlanta contains mapped roads, water and detail cells, and style sources match",async()=>{
 const prefix="web/cities/atlanta/map/",index=await read(prefix+"index.json"),overview=await read(prefix+"overview.json"),land=await read(prefix+"land.json"),mask=await read(prefix+"mask.json");
 assert.ok(index.cells.length>=20);assert.ok(index.bbox[0]<-84.5&&index.bbox[2]>-84.3);assert.ok(overview.features.some(f=>f.properties.k==="road"));assert.ok(land.features.some(f=>f.properties.k==="lake"));assert.equal(mask.features.length,1);
 let roads=0;for(const n of index.cells){const cell=await read(prefix+"cells/"+n+".json");assert.ok(cell.features.length);roads+=cell.features.filter(f=>f.properties.k==="road").length}
 assert.ok(roads>15000);const st=style();assert.equal(st.version,8);for(const l of st.layers)if(l.source)assert.ok(Object.hasOwn(st.sources,l.source));
});
test("all UI IDs unique and controls present",async()=>{
 const html=await readFile("web/discover/index.html","utf8"),js=await readFile("web/discover/main.mjs","utf8");
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);
 for(const m of js.matchAll(/\$\("([^"]+)"\)/g))assert.ok(ids.includes(m[1]),m[1]);
});
