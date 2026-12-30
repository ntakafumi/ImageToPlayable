const fs=require('node:fs'),esbuild=require('esbuild')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const code=esbuild.buildSync({absWorkingDir:__dirname,entryPoints:['app.js'],minify:true,bundle:true,write:false,legalComments:'none',charset:'utf8'}).outputFiles[0].text
const brand='data:image/svg+xml;base64,'+fs.readFileSync('image2playable.svg').toString('base64')
const credits=['HAKONIWA-LICENSE.txt','../LICENSES/MIT.txt','../MOTIONS_LICENSE.md','THREE-LICENSE.txt'].map(f=>f.split('/').pop()+'\n'+read(f)).join('\n\n')
const html=read('src/index.html')
 .replace('__STYLE__',()=>read('src/style.css'))
 .replace('__BRAND__',()=>brand)
 .replace('/*__CODE__*/',()=>code.replace(/<\/script/ig,'<\\/script'))+'\n<!--\n'+credits.replaceAll('--','—')+'\n-->'
fs.writeFileSync('index.html',html)
