// Exercise the launch code without contacting a provider or a public site.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { CONFIG } from '../src/config.js'
import { initTelemetry, track } from '../src/telemetry.js'
import { feedbackUrl, shareResult, shareText } from '../src/share.js'
import { newSave, persist, load, exportCode, importCode, settle, ascend } from '../src/save.js'

const url = 'https://freeman-yang.github.io/pixel-crusher/'
assert.equal(CONFIG.liveUrl,url)
assert.equal(CONFIG.goatCounterCode,'pixelcrusher')
assert.equal(CONFIG.gaMeasurementId,'')
const html = readFileSync('index.html','utf8')
assert(html.includes('data:image/svg+xml,'))
for (const prop of ['description','og:type','og:title','og:description','og:url','og:image',
  'twitter:title','twitter:description','twitter:card','twitter:image']) {
  assert(html.includes('"'+prop+'" content="'))
}
assert.equal(html.split(url+'cover.png').length,3)
const cover = readFileSync('cover.png')
assert.equal(cover.toString('ascii',1,4),'PNG')
assert(html.includes('"og:image:width" content="'+cover.readUInt32BE(16)+'"'))
assert(html.includes('"og:image:height" content="'+cover.readUInt32BE(20)+'"'))

const old = newSave({stage:5,runs:13,bank:142,stars:1,levels:{wave:1}})
const stats = ['totalBlocks','totalShards','bestComboEver','clears']
for (const k of stats) delete old[k]
const map = new Map([['pixel-crusher-v4',JSON.stringify(old)]])
globalThis.localStorage = {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}
const profile = load()
assert.deepEqual(profile,importCode(btoa(JSON.stringify(old))))
assert.deepEqual(stats.map(k=>profile[k]),[0,0,0,0])
assert.equal(profile.levels.wave,1)
const run = {model:{stage:5,blocks:[{hp:32,maxHp:100}]},elapsed:25,percent:68,cleared:false,
  score:310,bestCombo:260,destroyed:420,totalBreaks:425}
settle(profile,run)
assert.deepEqual(stats.map(k=>profile[k]),[425,310,260,0])
settle(profile,{...run,elapsed:19.4,percent:100,cleared:true,bestCombo:240,score:640,totalBreaks:621})
assert.deepEqual(stats.map(k=>profile[k]),[1046,950,260,1])
assert(ascend(profile))
assert.equal(profile.bank,0)
assert.deepEqual(stats.map(k=>profile[k]),[1046,950,260,1])
assert(persist(profile))
assert.deepEqual(load(),profile)
assert.deepEqual(importCode(exportCode(profile)),profile)
for (const key of stats) assert.throws(()=>importCode(btoa(JSON.stringify({...profile,[key]:-1}))))
delete globalThis.localStorage

const report = {stage:2,seconds:19.406,earned:640,pct:100,combo:240}
const text = shareText(report,1)
assert.equal(text,'💥 PIXEL CRUSHER — Stage 02 Cyber Pyramid: 100% CLEARED in 19.4s!\n'+
  '⚡ Max Combo: ×240 | 💎 +640 Shards | ★1 Ascended\nPlay free: '+url)
const partial = shareText({...report,pct:68})
assert(partial.includes('68% Demolished') && !/CLEARED|Ascended/.test(partial))
let copied, shared
const clipboard = {writeText:async t=>{copied=t}}
const mobile = {maxTouchPoints:1,clipboard,share:async data=>{shared=data}}
assert.equal(await shareResult(text,mobile),'shared')
assert.deepEqual(shared,{text})
assert.equal(await shareResult(text,{...mobile,share:async()=>{throw {name:'AbortError'}}}),'cancelled')
assert.equal(copied,undefined)
assert.equal(await shareResult(text,{...mobile,share:async()=>{throw Error('denied')}}),'copied')
assert.equal(copied,text)
assert.equal(await shareResult(partial,{clipboard}),'copied')
assert.equal(copied,partial)
assert.equal(await shareResult(text,{}),'manual')
assert.equal(await shareResult(text,{clipboard:{writeText:async()=>{throw Error('denied')}}}),'manual')
const feedback = new URL(feedbackUrl({...profile,stage:5},960,640))
assert.equal(feedback.origin+feedback.pathname,'https://github.com/freeman-yang/pixel-crusher/issues/new')
assert.deepEqual([...feedback.searchParams.keys()],['title','body'])
assert.equal(feedback.searchParams.get('title'),'[Feedback] PIXEL CRUSHER')
const body = feedback.searchParams.get('body')
for (const value of ['Stage: 5','Runs: 15','Stars: 2','Best: 100%','Viewport: 960×640']) assert(body.includes(value))
assert(!/levels|shards|userAgent|https?:|email|bank/.test(body))
console.log('Launch metadata, lifetime totals, migration, Ascend, share and feedback OK')

const scripts = [], hits = []
globalThis.window = {
  document:null,location:{protocol:'https:'},navigator:{onLine:true},
  matchMedia:()=>({matches:true}),goatcounter:{count:data=>hits.push(data)}
}
globalThis.document = {
  createElement:tag=>({tag,setAttribute(k,v){this[k]=v}}),
  head:{append:s=>scripts.push(s)}
}
const config = {...CONFIG}
try {
  CONFIG.goatCounterCode=''
  CONFIG.gaMeasurementId=''
  initTelemetry(profile)
  track('run_start',{stage:5})
  assert.equal(scripts.length,0)
  assert(!window.dataLayer)
  CONFIG.goatCounterCode='crusher-test'
  CONFIG.gaMeasurementId='G-TEST1234'
  window.navigator.onLine=false
  initTelemetry(profile)
  window.navigator.onLine=true
  window.location.protocol='file:'
  initTelemetry(profile)
  window.location.protocol='https:'
  window.navigator.doNotTrack='1'
  initTelemetry(profile)
  window.navigator.doNotTrack='0'
  window.navigator.globalPrivacyControl=true
  initTelemetry(profile)
  window.navigator.globalPrivacyControl=false
  assert.equal(scripts.length,0)
  initTelemetry(profile)
  initTelemetry(profile)
  assert.equal(scripts.length,2)
  assert(scripts.every(s=>s.tag==='script' && s.async && s.referrerPolicy==='no-referrer'))
  const [gc,ga] = scripts
  assert.equal(gc['data-goatcounter'],'https://crusher-test.goatcounter.com/count')
  assert.equal(JSON.parse(gc['data-goatcounter-settings']).no_onload,true)
  assert.equal(ga.src,'https://www.googletagmanager.com/gtag/js?id=G-TEST1234')
  const events = [
    ['session_start',{returning:true,device:'mobile'}],
    ['run_start',{stage:2,runs:15,stars:2}],
    ['surge_pick',{stage:2,threshold:35,perk:'titan'}],
    ['run_end',{stage:2,pct:100,cleared:true,shards:640,combo:240,seconds:19.406}],
    ['stage_clear',{stage:2,seconds:19.406,runs:16}],
    ['upgrade_buy',{id:'power',level:4,branch:'Cut'}],
    ['ascend',{stars:3}],['share_click',{}],['feedback_click',{}]
  ]
  track(...events[1])
  assert.equal(hits.length,0)
  gc.onload()
  ga.onload()
  for (const [name,params] of events.slice(2)) track(name,{...params,save:profile,email:'private'})
  track('unknown',{stage:2})
  assert.deepEqual(hits.map(d=>d.path),events.map(([name])=>name))
  assert(hits.every(d=>d.event && !d.referrer && !d.title.includes('private')))
  assert.equal(hits[2].title,'surge_pick stage=2 threshold=35 perk=titan')
  const sent = ()=>window.dataLayer.filter(cmd=>cmd[0]==='event')
  assert.deepEqual(sent().map(cmd=>[cmd[1],cmd[2]]),events.map(([name,data])=>
    [name==='session_start'?'game_session_start':name,{...data,send_to:CONFIG.gaMeasurementId}]))
  window.goatcounter.count=()=>{throw Error('blocked')}
  track('share_click')
  assert.equal(sent().length,events.length+1)
  window.navigator.onLine=false
  track('feedback_click')
  assert.equal(sent().length,events.length+1)
  window.navigator.onLine=true
  const blocked = await import('../src/telemetry.js?blocked')
  blocked.initTelemetry(newSave())
  for (const s of scripts.slice(2)) s.onerror()
  assert.doesNotThrow(()=>blocked.track('share_click'))
  document.head.append=()=>{throw Error('CSP')}
  const csp = await import('../src/telemetry.js?csp')
  assert.doesNotThrow(()=>csp.initTelemetry(newSave()))
  assert.doesNotThrow(()=>csp.track('run_start',null))
} finally {
  Object.assign(CONFIG,config)
  delete globalThis.window
  delete globalThis.document
}
assert.doesNotThrow(()=>track('share_click'))
console.log('Telemetry defaults, privacy signals, async queues, event fields and provider failures OK')
