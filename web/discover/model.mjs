export const CATEGORIES = Object.freeze({all:{label:"All",icon:"•",color:"#ff5ba7"},culture:{label:"Culture",icon:"✦",color:"#eeb7ff"},sports:{label:"Sports",icon:"🏀",color:"#ffbe72"},business:{label:"Business",icon:"B",color:"#a7baff"},community:{label:"Community",icon:"♥",color:"#adf8d9"},nightlife:{label:"Nightlife",icon:"♪",color:"#ff86b4"}});
export const SOCIAL = Object.freeze({all:"Everyone",friends:"Meet friends",network:"Network",date:"Date ideas"});
export function safeLink(value){if(typeof value!=="string"||!value)return null;try{const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password?url.href:null}catch{return null}}
export function normalizeFeed(input){
 const rows=Array.isArray(input)?input:input?.events;if(!Array.isArray(rows))throw Error("Expected an events array.");const seen=new Set(),out=[];
 for(const row of rows.slice(0,1000)){if(!row||typeof row!=="object")continue;const id=typeof row.id==="string"?row.id.trim().slice(0,80):"",title=typeof row.title==="string"?row.title.trim().slice(0,130):"";const {lat,lon}=row;
  if(!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||!title||seen.has(id)||typeof lat!=="number"||typeof lon!=="number"||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<33.60||lat>33.95||lon< -84.65||lon> -84.20)continue;
  const demo=row.demo===true;const date=typeof row.start==="string"&&/T.*(?:Z|[+-]\d\d:\d\d)$/.test(row.start)&&Number.isFinite(Date.parse(row.start))?row.start:null;
  if(!demo&&!date)continue;
  const end=typeof row.end==="string"&&/T.*(?:Z|[+-]\d\d:\d\d)$/.test(row.end)&&Number.isFinite(Date.parse(row.end))&&Date.parse(row.end)>=Date.parse(date)?row.end:null;
  const category=Object.hasOwn(CATEGORIES,row.category)&&row.category!=="all"?row.category:"community";
  const str=(v,n)=>typeof v==="string"?v.trim().slice(0,n):"";
  const price=typeof row.priceUSD==="number"&&Number.isFinite(row.priceUSD)&&row.priceUSD>=0?row.priceUSD:null;
  seen.add(id);out.push({id,title,lat,lon,demo,start:date,end,category,venue:str(row.venue,120),area:str(row.area,70),description:str(row.description,800),ticketUrl:safeLink(row.ticketUrl),gameUrl:safeLink(row.gameUrl),videoUrl:safeLink(row.videoUrl),priceUSD:price,social:Array.isArray(row.social)?[...new Set(row.social.filter(k=>["friends","network","date"].includes(k)))]:[]});
 }
 return out;
}
const dateKey=d=>new Intl.DateTimeFormat("en-CA",{timeZone:"America/New_York",year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
export function filterRows(rows,{query="",category="all",social="all",when="all",onlySaved=false,saved=new Set(),now=new Date()}={}){
 const q=query.trim().toLowerCase();
 return rows.filter(r=>{
 if(category!=="all"&&r.category!==category)return false;if(social!=="all"&&!r.social.includes(social))return false;if(onlySaved&&!saved.has(r.id))return false;
 if(q&&![r.title,r.venue,r.area,r.description,CATEGORIES[r.category].label].join(" ").toLowerCase().includes(q))return false;
 if(r.demo)return when==="all";
 const start=new Date(r.start),end=new Date(r.end||r.start);if(+end<+now)return false;
 if(when==="today")return dateKey(start)===dateKey(now)||(+start<=+now&&+end>=+now);
 if(when==="week")return +start<=+now+7*864e5;
 return true;
 }).sort((a,b)=>Number(a.demo)-Number(b.demo)||(Date.parse(a.start||"")||0)-(Date.parse(b.start||"")||0));
}
export function labelTime(row){if(row.demo)return "Example mission · not scheduled";if(!row.start)return "Date to be confirmed";return new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(row.start))}
export function labelPrice(row){if(row.demo)return "Demo";if(row.priceUSD===null)return "See ticket details";return row.priceUSD===0?"Free":new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(row.priceUSD)}
