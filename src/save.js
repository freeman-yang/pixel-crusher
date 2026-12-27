import { upgrades } from './upgrades.js'

const key = 'pixel-crusher-v4'
// Additive fields are optional in earlier v4 codes. Unrecorded history
// cannot be reconstructed from a wallet or a single best score.
const counters = ['totalBlocks','totalShards','bestComboEver','clears']
const integer = (n,max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n>=0 ? Math.min(n,max) : 0
const plain = o => o!==null && typeof o==='object' && !Array.isArray(o)
const validStage = k => /^[1-9]\d*$/.test(k) && Number.isSafeInteger(+k)
function records(source,limit=100) {
  const result = {}
  if (plain(source)) for (const [stage,n] of Object.entries(source)) {
    if (!validStage(stage) || !Number.isFinite(n) || n<=0) continue
    if (limit===Infinity || (Number.isInteger(n) && n<=limit)) result[stage] = n
  }
  return result
}
export function newSave(data={}) {
  const levels = {}
  for (const [id,u] of Object.entries(upgrades)) levels[id] = integer(data?.levels?.[id],u.max)
  const stage = integer(data?.stage)||1
  const maxUnlockedStage = Math.max(stage,integer(data?.maxUnlockedStage))
  const lifetime = Object.fromEntries(counters.map(k=>[k,integer(data?.[k])]))
  return {version:4,levels,bank:integer(data?.bank),stage,maxUnlockedStage,runs:integer(data?.runs),...lifetime,
    stars:integer(data?.stars),breach:records(data?.breach,70),
    muted:data?.muted===true,shake:data?.shake!==false,
    bestPercent:records(data?.bestPercent),bestTime:records(data?.bestTime,Infinity)}
}

function upgradeSave(data,version) {
  if (version===1) {
    const v = data.levels || {}, n = integer(data.runs)
    const power = integer(v.power,16)
    return newSave({...data,levels:{
      power,width:v.radius,wave:power,charge:v.magnet,
      greed:Math.max(integer(v.duration,8),Math.ceil(integer(v.multiplier,9)*1.2)),
      chain:n>=2 ? 1 : 0,gravity:n>=4 ? 1 : 0,drones:n>=6 ? 2 : 0
    }})
  }
  if (version===4) return data
  const levels = {...data.levels,crit:0}
  if (version===2) {
    levels.width = levels.reach
    levels.power = levels.cleave
    delete levels.reach
    delete levels.cleave
  }
  return {...data,version:4,levels,maxUnlockedStage:data.stage,stars:0,breach:{}}
}
export function persist(save) {
  try {
    const json = JSON.stringify(save)
    localStorage.setItem(key,json)
    return localStorage.getItem(key)===json
  } catch { return false }
}
export function load() {
  try {
    for (let v=4;v>=1;v--) {
      const raw = localStorage.getItem('pixel-crusher-v'+v)
      if (raw===null) continue
      const save = newSave(upgradeSave(JSON.parse(raw),v))
      if (v!==4) persist(save)
      return save
    }
  } catch { /* Private browsing or an unreadable save. */ }
  return newSave()
}

export function selectStage(save,stage) {
  if (!Number.isSafeInteger(stage) || stage<1 || stage>save.maxUnlockedStage) return false
  save.stage = stage
  return true
}
export const canAscend = save => save.maxUnlockedStage>=6
export function ascend(save) {
  if (!canAscend(save)) return false
  // One star per campaign. Keep lifetime records, preferences and run count.
  const {muted,shake,runs,bestTime,bestPercent,stars} = save
  const lifetime = Object.fromEntries(counters.map(k=>[k,save[k]]))
  Object.assign(save,newSave({muted,shake,runs,bestTime,bestPercent,stars:stars+1,...lifetime}))
  return true
}

export function settle(save,game) {
  const stage = game.model.stage
  const pct = game.percent
  const seconds = Math.round(game.elapsed*1000)/1000
  const record = pct > (save.bestPercent[stage] || 0)
  const faster = game.cleared && seconds < (save.bestTime[stage] ?? Infinity)
  if (record) save.bestPercent[stage] = pct
  if (faster) save.bestTime[stage] = seconds
  save.runs++
  save.bank += game.score
  save.totalBlocks += game.totalBreaks ?? game.destroyed ?? 0
  save.totalShards += game.score
  save.bestComboEver = Math.max(save.bestComboEver,game.bestCombo)
  if (game.cleared) {
    save.clears++
    delete save.breach[stage]
    // A deliberate farming run keeps the selected stage. First clears advance.
    if (stage===save.maxUnlockedStage) save.stage = save.maxUnlockedStage = stage+1
  } else if (stage>1) {
    // Retain a share of the damage even when a tough tile didn't quite break.
    const {blocks} = game.model
    const damage = blocks.reduce((sum,b)=>sum+1-b.hp/b.maxHp,0)/blocks.length
    const old = save.breach[stage] || 0
    const carry = stage>=5 ? 1 : old ? .8 : .42
    const next = Math.min(70,old+Math.round((100-old)*damage*carry))
    if (next>0) save.breach[stage] = next
  }
  return {stage,pct,seconds,record:record||faster,combo:game.bestCombo,earned:game.score}
}

export function exportCode(save) {
  return btoa(JSON.stringify(newSave(save)))
}
export function importCode(code) {
  let data
  try { data = JSON.parse(atob(code.replace(/\s/g,''))) }
  catch { throw new Error('Invalid save code. Paste the complete code.') }
  const invalid = () => { throw new Error('Invalid or unsupported save. Your progress is unchanged.') }
  if (!plain(data) || !plain(data.levels) || ![2,3,4].includes(data.version)) invalid()
  const version = data.version
  if (version===2 && (data.levels.chain>3 || 'width' in data.levels || 'power' in data.levels)) invalid()
  if (version!==4 && 'crit' in data.levels) invalid()
  data = upgradeSave(data,version)
  const clean = newSave(data)
  if (counters.some(k=>Object.hasOwn(data,k) && data[k]!==clean[k])) invalid()
  const same = (raw,normalized) => plain(raw) &&
    Object.keys(raw).length===Object.keys(normalized).length &&
    Object.entries(normalized).every(([k,v]) => raw[k]===v)
  if (!['bank','stage','maxUnlockedStage','runs','muted','shake','stars'].every(k=>data[k]===clean[k]) ||
      !['levels','bestPercent','bestTime','breach'].every(k=>same(data[k],clean[k])) ||
      Object.keys(clean.breach).some(k=>+k<2 || +k>clean.maxUnlockedStage) ||
      Object.keys(clean.bestTime).some(k=>clean.bestPercent[k]!==100 || clean.bestTime[k]>(version===4 ? 120 : 45))) invalid()
  return clean
}
