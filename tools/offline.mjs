// Optional, dependency-free export for double-click play on file:// origins.
// Keep module scopes and imports intact with a local import map.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'

const read = file => readFileSync(file,'utf8')
const imports = {}
for (const file of readdirSync('src').filter(f=>f.endsWith('.js'))) {
  const js = read('src/'+file).replaceAll("from './","from 'game/")
  imports['game/'+file] = 'data:text/javascript;base64,'+Buffer.from(js).toString('base64')
}
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">','<style>\n'+read('style.css')+'</style>')
  .replace(/<script type="module">[^]*?<\/script>/,
    '<script type="importmap">'+JSON.stringify({imports})+'</script>\n  <script type="module">import "game/main.js"</script>')
writeFileSync('play.html',html)
console.log('Exported play.html ('+Buffer.byteLength(html)+' bytes)')
