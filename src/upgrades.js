// Live stats and the before/after comparisons in the shop use the same curves.
const tier = (n,base,gain) => Number((base+n*gain).toFixed(2))
const gain = (from,to) => '+'+Math.round(100*(to/from-1))+'%'
const power = [1.4, 2.3, 3.4, 4.8, 6.5, 8.6, 11.2, 14.4, 18.4]
export const branches = ['Cut','Burst','Tech']
export const upgrades = {
  width: {
    branch:'Cut', name:'Saw Width', base:45, growth:1.75, max:8,
    icon:'M11 1 14 4 19 3 18 8 22 11 18 14 19 19 14 18 11 22 8 18 3 19 4 14 0 11 4 8 3 3 8 4zM11 6a5 5 0 1 0 0 10 5 5 0 1 0 0-10M11 9a2 2 0 1 0 0 4 2 2 0 1 0 0-4',
    effect:n => ({sawRadius:tier(n,1.45,.35)}),
    label:s => s.sawRadius.toFixed(2), unit:'radius',
    jump:(a,b) => gain(a.sawRadius**2,b.sawRadius**2)+' area',
    hint:'Widen the blade to carve more rows in one swipe.'
  },
  power: {
    branch:'Cut', name:'Plasma Power', base:55, growth:1.78, max:8,
    icon:'M10 1h10l-7 8h6L4 22l4-9H2z',
    effect:n => ({power:power[n]}),
    label:s => s.power.toFixed(1), unit:'damage',
    jump:(a,b) => gain(a.power,b.power)+' dmg',
    hint:'Cut through tougher bricks and steel in fewer ticks.'
  },
  chain: {
    branch:'Cut', name:'Chain Lightning', base:75, growth:2.1, max:5,
    icon:'M2 2h6v6H6v3h4V9h3V6h2V2h6v6h-4v4h-4v3h6v6h-6v-3h-3v-4H3V8H2z',
    effect:n => ({chain:n}),
    label:s => s.chain, unit:'arcs', unlock:'1 lightning arc',
    hint:'Each block carved by your saw zaps nearby targets.'
  },
  crit: {
    branch:'Cut', name:'Crit Mastery', base:95, growth:1.85, max:8,
    icon:'M11 0l3 6 7-3-3 7 4 4-7 1-1 7-5-5-7 3 3-7-5-4 7-1zM10 6v7h2V6zm0 8v2h2v-2z',
    effect:n => ({critChance:tier(n,0,.04),megaChance:n/200}),
    label:s => Math.round(s.critChance*100)+'%', unit:'crit',
    hint:'Critical hits deal 2.5× damage. One in eight critical hits deals 5×.'
  },
  wave: {
    branch:'Burst', name:'Mega Shockwave', base:50, growth:1.75, max:8,
    icon:'M9 1h4v5H9zm0 15h4v5H9zM1 9h5v4H1zm15 0h5v4h-5zM8 8h6v6H8zM2 4l2-2 4 4-2 2zm12 12 2-2 4 4-2 2zM14 6l4-4 2 2-4 4zM2 18l4-4 2 2-4 4z',
    effect:n => ({blastRadius:tier(n,3.4,.5),blastPower:tier(n,5,4)}),
    label:s => s.blastRadius.toFixed(1), unit:'radius',
    jump:(a,b) => gain(a.blastPower,b.blastPower)+' dmg',
    hint:'Widen the shockwave and increase damage by 4 per level.'
  },
  cluster: {
    branch:'Burst', name:'Cluster Bombs', base:110, growth:2.05, max:5,
    icon:'M3 4h6v6H3zm10 7h7v7h-7zM2 15h5v5H2zm11-9h3V3h3v3h-3v3h-3z',
    effect:n => ({bombs:n ? n+1 : 0}),
    label:s => s.bombs, unit:'bombs', unlock:'2 cluster bombs',
    hint:'Follow every burst with a delayed chain of blasts.'
  },
  charge: {
    branch:'Burst', name:'Turbo Charge & Magnet', base:40, growth:1.72, max:8,
    icon:'M2 3h6v4H2zm12 0h6v4h-6zM2 9h6v5h6V9h6v7h-3v3H5v-3H2z',
    effect:n => ({recharge:tier(n,1,.25),magnet:tier(n,1,.4)}),
    label:s => s.recharge+'×', unit:'charge',
    hint:'Recharge in fewer breaks and pull shards in faster.'
  },
  gravity: {
    branch:'Tech', name:'Gravity Black Hole', base:180, growth:2.05, max:4,
    icon:'M6 2h10v2h3v4h2v8h-3v3H8v-2H5v-5h2V9h6v5h-3v-2H9v3h6v-2h2V8h-3V6H7v2H4v6H1V7h2V4h3z',
    effect:n => ({gravity:n,wellRadius:n ? tier(n,3.5,.7) : 0,wellRate:n ? 7-n*.8 : 0}),
    label:s => s.wellRate+'s', unit:'delay', unlock:'1 black hole',
    hint:'Pull in rubble, crush a wider area and detonate more often.'
  },
  drones: {
    branch:'Tech', name:'Auto-Drones', base:220, growth:1.95, max:4,
    icon:'M1 4h7v3H6v3h2V8h7v2h2V7h-2V4h7v3h-2v7h-5v3H8v-3H3V7H1zm9 7v3h3v-3z',
    effect:n => ({drones:n}),
    label:s => s.drones, unit:'drones', unlock:'1 laser drone',
    hint:'Autonomous cutters orbit your saw.'
  },
  greed: {
    branch:'Tech', name:'Run Time & Shard Boost', base:55, growth:1.82, max:8,
    icon:'M7 1h8v3H7zm0 4h8v2h3v3h2v6h-2v2h-3v2H7v-2H4v-2H2v-6h2V7h3zm3 3v6h5v-2h-3V8z',
    effect:n => ({duration:25+2.5*n,multiplier:tier(n,1,.3)}),
    label:s => s.duration+'s / '+s.multiplier+'×', unit:'',
    hint:'Gain 2.5 seconds and 0.3× more shards per level.'
  }
}

export function comparison(u,n) {
  const a = u.effect(n), now = u.label(a)
  if (n===u.max) return ('MAX · '+now+' '+u.unit).trim()
  if (!n && u.unlock) return 'UNLOCK · '+u.unlock+'!'
  const b = u.effect(n+1)
  const delta = u.jump ? ' · '+u.jump(a,b) : ' '+u.unit
  return (now+' → '+u.label(b)+delta).trim()
}

export function price(id,level) {
  const {base,growth} = upgrades[id]
  return Math.round(base * growth ** level / 5) * 5
}
export const forms = ['Plasma saw','Turbo saw','Twin corona','Star reactor']
export function stats(save) {
  const result = {orbLevel:0}
  for (const [id,u] of Object.entries(upgrades)) {
    const level = save.levels[id]
    Object.assign(result,u.effect(level))
    if (u.branch!=='Tech') result.orbLevel += level
  }
  const n = result.orbLevel
  result.form = n>=10 ? 3 : n>=5 ? 2 : n>=1 ? 1 : 0
  result.relic = 1+(save.stars || 0)*.5
  result.multiplier *= result.relic
  result.critDamage = 2.5
  result.boltMultiplier = 1
  return result
}
export function canBuy(save,id) {
  if (!Object.hasOwn(upgrades,id)) return false
  const n = save.levels[id]
  return n < upgrades[id].max && save.bank >= price(id,n)
}
export function buy(save,id) {
  if (!canBuy(save,id)) return false
  save.bank -= price(id,save.levels[id])
  save.levels[id]++
  return true
}
