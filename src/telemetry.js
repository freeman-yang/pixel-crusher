import { CONFIG } from './config.js'

// Never copy a profile, a URL or an arbitrary object into an event.
const fields = {
  session_start:['returning','device'],
  run_start:['stage','runs','stars'],
  surge_pick:['stage','threshold','perk'],
  run_end:['stage','pct','cleared','shards','combo','seconds'],
  stage_clear:['stage','seconds','runs'],
  upgrade_buy:['id','level','branch'],
  ascend:['stars'],
  share_click:[],
  feedback_click:[]
}
const destinations = []
const tokens = new Set(['device','id','branch','perk'])
const flags = new Set(['returning','cleared'])

function permitted() {
  const nav = window.navigator
  return /^https?:$/.test(window.location.protocol) && nav.onLine!==false &&
    !nav.globalPrivacyControl && nav.doNotTrack!=='1' && window.doNotTrack!=='1'
}

function safe(fn) {
  try { fn() } catch { /* Storage, network and analytics failures never affect play. */ }
}

// Providers load independently. Retain only a small in-memory queue while a
// script loads, and discard it on failure. Nothing is persisted or retried.
function connect(src,attributes,initialize) {
  const script = document.createElement('script')
  let pending = [], send
  script.async = true
  script.referrerPolicy = 'no-referrer'
  for (const [name,value] of Object.entries(attributes)) script.setAttribute(name,value)
  script.onerror = () => { pending = null }
  script.onload = () => safe(()=>{
    const queue = pending
    pending = null
    if (!queue || !permitted()) return
    send = initialize()
    for (const args of queue) safe(()=>send(...args))
  })
  script.src = src
  document.head.append(script)
  destinations.push((event,data)=>{
    if (send) send(event,data)
    else if (pending && pending.length<32) pending.push([event,data])
  })
}

function goat(code) {
  connect('https://gc.zgo.at/count.js',{
    'data-goatcounter':'https://'+code+'.goatcounter.com/count',
    'data-goatcounter-settings':'{"no_onload":true}'
  },()=> (event,data)=>{
    const details = Object.entries(data).map(([k,v])=>k+'='+v)
    window.goatcounter.count({event:true,path:event,title:[event,...details].join(' '),referrer:''})
  })
}

function google(id) {
  window.dataLayer ??= []
  function gtag() { window.dataLayer.push(arguments) }
  gtag('js',new Date())
  gtag('config',id,{
    send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
    page_location:CONFIG.liveUrl,page_referrer:''
  })
  connect('https://www.googletagmanager.com/gtag/js?id='+id,{},()=> (event,data)=>{
    // GA4 reserves session_start for its own automatic session event.
    gtag('event',event==='session_start' ? 'game_session_start' : event,{...data,send_to:id})
  })
}

export function track(event,params={}) {
  safe(()=>{
    if (!destinations.length || !Object.hasOwn(fields,event) || !permitted()) return
    const data = {}
    for (const key of fields[event]) {
      const value = params[key]
      if (tokens.has(key)) {
        if (typeof value==='string' && /^[a-zA-Z_]{1,32}$/.test(value)) data[key] = value
      } else if (flags.has(key) ? typeof value==='boolean' : Number.isFinite(value)) {
        data[key] = value
      }
    }
    for (const send of destinations) safe(()=>send(event,data))
  })
}

export function initTelemetry(save) {
  safe(()=>{
    const {goatCounterCode:code,gaMeasurementId:id} = CONFIG
    if (destinations.length || (!code && !id) || !permitted()) return
    if (/^[a-z0-9][a-z0-9-]{0,62}$/i.test(code)) safe(()=>goat(code))
    if (/^G-[A-Z0-9]+$/.test(id)) safe(()=>google(id))
    const device = window.matchMedia?.('(pointer: coarse)').matches ? 'mobile' : 'desktop'
    track('session_start',{returning:save.runs>0,device})
  })
}
