import { mkdirSync, cpSync, copyFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const dest='dist/Bilye-Arenasi';
mkdirSync(dest,{recursive:true});
for(const path of ['public','shared','lib','licenses','server.mjs','package.json','package-lock.json','README.md','LICENSE','THIRD_PARTY.md','BASLAT.bat','BASLAT.sh','test','scripts']){
  if(existsSync(path))cpSync(path,join(dest,path),{recursive:true});
}
cpSync('node_modules',join(dest,'node_modules'),{recursive:true});
mkdirSync(join(dest,'node'),{recursive:true});copyFileSync(process.execPath,join(dest,'node','node.exe'));
const nodeLicense=await fetch('https://raw.githubusercontent.com/nodejs/node/'+process.version+'/LICENSE');
if(!nodeLicense.ok)throw new Error('Node license unavailable');writeFileSync(join(dest,'node','LICENSE'),await nodeLicense.text());
// Include corresponding upstream sources for any bundled AGPL packages, not only minified npm outputs.

const sources=join(dest,'third-party-sources');mkdirSync(sources,{recursive:true});
for(const name of ['tiktok-live-connector','tiktok-live-proto','tiktok-live-api-sdk']){
  const {readFileSync}=await import('node:fs');
  const pkg=JSON.parse(readFileSync(join('node_modules',name,'package.json'),'utf8'));
  const response=await fetch('https://registry.npmjs.org/'+name+'/'+pkg.version);
  if(!response.ok)throw new Error('Cannot resolve source: '+name);
  const meta=await response.json();
  const repo=String(meta.repository?.url||'').match(/github\.com[/:]([^/]+)\/([^#]+?)(?:\.git)?$/);
  if(!repo||!meta.gitHead)throw new Error('Exact upstream source missing: '+name);
  const archive=await fetch('https://codeload.github.com/'+repo[1]+'/'+repo[2]+'/tar.gz/'+meta.gitHead);
  if(!archive.ok)throw new Error('Source download failed: '+name);
  writeFileSync(join(sources,name+'-'+pkg.version+'.tar.gz'),Buffer.from(await archive.arrayBuffer()));
}
writeFileSync(join(dest,'OKU.txt'),'Bilye Arenasi\n\n1. ZIP dosyasini tamamen klasore cikarin.\n2. BASLAT.bat dosyasini acin.\n3. Deneme alanindan 32 bilye ekleyin ve yarisi baslatin.\n4. Gercek yayin icin TikTok kullanici adinizi yazip Canliya baglan dugmesine basin.\n5. Yayin ekranini 1080x1920 olarak LIVE Studio/OBS ile yakalayin.\n\nProgram penceresi acik kalmali. Kapatmak icin Ctrl+C.\nAyrintilar ve bilinen sinirlar README.md dosyasinda.\n');
console.log('Portable package ready: '+dest);
