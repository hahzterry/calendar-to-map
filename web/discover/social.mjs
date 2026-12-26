// Local pass-and-play. No identities, responses, or current location are collected.
const DECKS=Object.freeze({
 friends:[
  ["ATL in one sentence","Take turns describing your ideal Saturday in Atlanta. Find one activity you both like."],
  ["Two-minute soundtrack","Name a song, artist or genre that fits your ideal Atlanta adventure. No playback required."],
  ["Next mission","Pick a public activity you'd both voluntarily like to do next. Share an invite only if both agree."]
 ],
 network:[
  ["Your 15-second intro","Introduce yourself and one thing you're working on. Ask a follow-up question."],
  ["Find the crossover","Find one shared skill, customer or creative interest. Both people can pass."],
  ["One useful next step","Offer one helpful resource or idea. Swap contact details only if both people choose to."]
 ],
 date:[
  ["Set the vibe","Take turns describing a public first-date activity you'd enjoy. It's fine if your answers differ."],
  ["City favorites","Share a favorite Atlanta food, park or creative activity. Ask one respectful follow-up."],
  ["Make it mutual","Agree on a public meetup idea only if you both want to. There is no obligation to exchange details or meet again."]
 ],
 all:[
  ["Find a common interest","Each person names one activity they enjoy. Pick one thing in common."],
  ["Atlanta bucket list","Name one Atlanta place or event you would like to explore together."],
  ["Your next move","Choose a public mission and share an invitation only if everyone agrees."]
 ]
});
export const deckFor=key=>DECKS[Object.hasOwn(DECKS,key)?key:"all"];
export const POINTS=25;
export function cleanPassport(data){
 const rec=Object.create(null);
 if(data&&typeof data==="object"&&!Array.isArray(data))for(const [k,v] of Object.entries(data).slice(0,1000))if(/^[a-zA-Z0-9_-]{1,80}$/.test(k)&&v===true)rec[k]=true;
 return rec;
}
export function completeMission(data,id){
 const rec=cleanPassport(data);
 if(typeof id==="string"&&/^[a-zA-Z0-9_-]{1,80}$/.test(id))rec[id]=true;
 return rec;
}
export function passportSummary(data){const count=Object.keys(cleanPassport(data)).length;return {count,xp:count*POINTS,level:count>=10?"ATL EXPLORER":count>=3?"CONNECTOR":"CITY ROOKIE"}}
export function inviteUrl(current,id){const u=new URL(current);u.search="";u.hash="";u.searchParams.set("mission",id);return u.href}
