// Deploy only the public event map. The local Python calendar proxy is intentionally excluded.
import {cp,mkdir,rm,access,readFile,writeFile} from "node:fs/promises";
const map="web/cities/atlanta/map";
await access(map+"/index.json");
await rm("dist",{recursive:true,force:true});await mkdir("dist",{recursive:true});
await cp("web/discover","dist",{recursive:true});
await mkdir("dist/cities/atlanta",{recursive:true});
await cp(map,"dist/cities/atlanta/map",{recursive:true});
await cp("DATA-LICENSES.md","dist/DATA-LICENSES.md");
try{await cp("web/cities/atlanta/coverage.json","dist/cities/atlanta/coverage.json")}catch{}
await cp("LICENSE","dist/LICENSE");
console.log("Public Atlanta map built in dist/. No calendar proxy, private settings UI or address lookup database included.");
