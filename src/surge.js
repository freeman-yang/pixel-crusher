// The offer is part of the simulation. Leaving a picker open cannot advance
// the clock, enemy cooldowns, delayed bombs, or the current Overdrive.
export const perks = {
  titan:{name:'Titan Blade',effect:'+50% saw radius',color:'#55faff',icon:'width',
    apply:g=>{ g.stats.sawRadius *= 1.5 }},
  storm:{name:'Crit Storm',effect:'+35% crit chance · 3× hits',color:'#ff6c9b',icon:'crit',
    apply:g=>{ g.stats.critChance += .35; g.stats.critDamage = 3 }},
  barrage:{name:'Cluster Barrage',effect:'Free Burst now · +2 bombs',color:'#ff945c',icon:'cluster',
    apply:g=>{ g.stats.bombs += 2; g.burst(true) }},
  siphon:{name:'Time Siphon',effect:'+4s now · +0.6s per 15 breaks',color:'#66ffab',icon:'greed',
    apply:g=>{ g.time += 4; g.siphon = 0 }},
  arc:{name:'Arc Overload',effect:'+2 arcs · +40% bolt damage',color:'#d894ff',icon:'chain',
    apply:g=>{ g.stats.chain += 2; g.stats.boltMultiplier *= 1.4 }},
  golden:{name:'Golden Surge',effect:'6s Overdrive · 2× shards',color:'#ffd050',icon:'power',
    apply:g=>g.ignite(6)}
}

export function offer(g) {
  const at = [35,70][g.perks.length]
  if (!at || g.surge || g.over || g.percent<at) return
  const pool = Object.keys(perks).filter(id=>!g.perks.includes(id))
  const cards = []
  while (cards.length<3) cards.push(pool.splice(Math.floor(g.random()*pool.length),1)[0])
  g.surge = {at,cards}
  g.sound.play('surge')
}

export function choose(g,index) {
  if (!g.surge || !Number.isInteger(index) || index<0 || index>=3) return false
  const id = g.surge.cards[index]
  g.perks.push(id)
  g.surge = null
  perks[id].apply(g)
  g.sound.play('buy')
  offer(g)
  return true
}
