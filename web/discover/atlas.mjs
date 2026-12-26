const empty=()=>({type:"FeatureCollection",features:[]});
const BASE="../cities/atlanta/map/";
const roadWidth=scale=>["interpolate",["exponential",1.6],["zoom"],8,["*",scale,["match",["get","c"],0,1.8,1,1.3,2,1,0.6]],15,["*",scale,["match",["get","c"],0,9,1,7,2,5,3,3,2]]];
function road(id,source,detail,casing){return {id,source,type:"line",...(detail?{minzoom:11}:{maxzoom:11}),filter:["==",["get","k"],"road"],layout:{"line-cap":"round","line-join":"round"},paint:{"line-color":casing?"#171a22":["case",["<=",["get","c"],2],"#697181","#454c59"],"line-width":roadWidth(casing?1.45:1)}}}
function polygons(id,source,kind,color,detail){return {id,source,type:"fill",...(detail?{minzoom:11}:{maxzoom:11}),filter:["==",["get","k"],kind],paint:{"fill-color":color}}}
export function style(){return {version:8,sources:{land:{type:"geojson",data:empty()},overview:{type:"geojson",data:empty()},detail:{type:"geojson",data:empty()},mask:{type:"geojson",data:empty()}},layers:[
 {id:"background",type:"background",paint:{"background-color":"#242631"}},
 {id:"land",type:"fill",source:"land",filter:["==",["get","k"],"land"],paint:{"fill-color":"#2c2e39"}},
 {id:"water",type:"fill",source:"land",filter:["==",["get","k"],"lake"],paint:{"fill-color":"#233e51"}},
 polygons("green-o","overview","green","#34473e",false),polygons("green-d","detail","green","#34483e",true),
 {id:"outside",source:"mask",type:"fill",paint:{"fill-color":"#1d202a","fill-opacity":0.6}},
 {id:"boundary",source:"mask",type:"line",paint:{"line-color":"#6a7184","line-width":1.3,"line-dasharray":[4,3]}},
 road("road-casing-o","overview",false,true),road("road-o","overview",false,false),road("road-casing-d","detail",true,true),road("road-d","detail",true,false)
]}}
async function json(url){const r=await fetch(url);if(!r.ok)throw Error(url+" "+r.status);return r.json()}
export async function openAtlas(onMessage){
 if(!globalThis.maplibregl)throw Error("Map engine could not load.");
 const map=new maplibregl.Map({container:"map",style:style(),center:[-84.388,33.758],zoom:11.35,minZoom:9,maxZoom:17,maxPitch:55,maxBounds:[[-84.66,33.57],[-84.19,33.96]],attributionControl:false,dragRotate:false});
 const loaded=new Map(),pending=new Set();let grid=null;
 async function detail(){
  if(!grid||map.getZoom()<10.7)return;
  const b=map.getBounds(),[w,s]=grid.bbox,cell=grid.cell;
  const names=[];for(let r=Math.floor((b.getSouth()-s)/cell)-1;r<=Math.floor((b.getNorth()-s)/cell)+1;r++)for(let c=Math.floor((b.getWest()-w)/cell)-1;c<=Math.floor((b.getEast()-w)/cell)+1;c++){const key=r+"_"+c;if(grid.has.has(key)&&!loaded.has(key)&&!pending.has(key))names.push(key)}
  if(!names.length)return;
  names.forEach(n=>pending.add(n));const responses=await Promise.allSettled(names.map(n=>json(BASE+"cells/"+n+".json")));
  responses.forEach((res,i)=>{pending.delete(names[i]);if(res.status==="fulfilled")loaded.set(names[i],res.value.features)});
  map.getSource("detail")?.setData({type:"FeatureCollection",features:[...loaded.values()].flat()});
 }
 const labels=[];
 function showLabels(){const z=map.getZoom();for(const {node,min} of labels)node.style.display=z>=min?"":"none"}
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("Map initialization timed out")),20000);
 map.once("load",()=>{clearTimeout(t);resolve()});map.once("error",e=>{if(!map.loaded()){clearTimeout(t);reject(e.error||Error("Map initialization failed"))}})});
 try{
  const [land,mask,overview,index]=await Promise.all(["land","mask","overview","index"].map(n=>json(BASE+n+".json")));
  map.getSource("land").setData(land);map.getSource("mask").setData(mask);map.getSource("overview").setData(overview);
  grid={...index,has:new Set(index.cells)};
  for(const feature of overview.features){if(feature.properties.k!=="label")continue;const kind=feature.properties.c;if(!["city","town","suburb","neighbourhood"].includes(kind))continue;const node=document.createElement("span");node.className="atlas-label "+kind;node.textContent=feature.properties.n;new maplibregl.Marker({element:node}).setLngLat(feature.geometry.coordinates).addTo(map);labels.push({node,min:kind==="city"?9:kind==="town"?10:kind==="suburb"?11.5:13.5})}
  showLabels();map.on("zoom",showLabels);map.on("moveend",detail);await detail();onMessage("");
 }catch(e){onMessage("City geometry unavailable. Mission locations can still be selected from the list.");console.error(e)}
 map.addControl(new maplibregl.NavigationControl({showCompass:false}),"bottom-right");
 return map;
}
