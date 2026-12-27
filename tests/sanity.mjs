// Run with Node 22. No test framework or browser required.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { Game, sawPeriod, feverBlocks } from '../src/game.js'
import { Synth } from '../src/audio.js'
import { monument, shielded } from '../src/structures.js'
import { layout } from '../src/render.js'
import { upgrades, branches, comparison, stats, price, buy, canBuy } from '../src/upgrades.js'
import { perks } from '../src/surge.js'
import { selectStage, canAscend, ascend, newSave, persist, load, settle, exportCode, importCode } from '../src/save.js'

const files = readdirSync('.', {recursive:true}).filter(path => /\.m?js$/.test(path))
for (const file of files) execFileSync(process.execPath,['--check',file])
console.log('Syntax OK for', files.length, 'files')
await import('./launch.mjs')

const surfaces = new Set()
for (let stage=1; stage<=100; stage++) {
  const m = monument(stage)
  assert(m.blocks.length >= 250 && m.blocks.length <= 650)
  const cells = new Set()
  for (const b of m.blocks) {
    assert(Number.isInteger(b.x) && Number.isInteger(b.y-.5))
    assert(Math.abs(b.x) < m.width/2 && b.y>0 && b.y<m.height)
    assert(b.hp === b.maxHp && Number.isFinite(b.hp) && b.hp>0)
    assert(/^#[0-9a-f]{6}$/i.test(b.color))
    assert(Number.isFinite(b.value) && b.value>0)
    cells.add(b.x+'/'+b.y)
    surfaces.add(b.skin)
  }
  assert.equal(cells.size,m.blocks.length)
  const types = new Set(m.blocks.map(b=>b.kind))
  for (const kind of ['brick','steel','core','vault']) assert(types.has(kind))
  const armored = stage===2 || stage===5 || m.mods.includes('ARMORED')
  const jacket = m.name==='Mecha Kaiju'
  assert.equal(m.shell.length>0,armored || jacket)
  assert.equal(m.blocks.some(b=>b.guard),armored || jacket)
  assert.equal(m.relays.length>0,stage===3 || (stage>=5 && armored))
  assert.equal(m.fuses.length>0,stage===4 || stage===5 || m.mods.includes('VOLATILE'))
  if (stage<=5) assert.equal(m.scale,[1,2.6,5.2,9.5,16][stage-1])
  for (const line of m.fuses) assert(line.length>=5 && line.every(b=>b.kind==='fuse' && b.y===line[0].y))
  if (stage<=5) console.log(m.name,m.blocks.length,'blocks')
  if (stage>5) assert(m.scale > monument(stage-1).scale)
  for (const [w,h,top,bottom,compact] of [[1366,659,116,505,false],[390,784,118,615,false],[844,344,12,316,true]]) {
    const v = layout(w,h,top,bottom,m,2,compact)
    assert(v.unit > 0 && v.y>=top-.01 && v.base<=bottom+.01)
    assert(v.unit*m.width <= w*(compact ? .49 : 1))
  }
}
assert.deepEqual(monument(21),monument(21))
assert.notDeepEqual(monument(21).blocks.map(b=>b.skin),monument(26).blocks.map(b=>b.skin))
assert(monument(5).blocks.filter(b=>b.kind==='core').length>2)
for (const s of surfaces) assert(readFileSync('src/render.js','utf8').includes('  '+s+': ['))
console.log('Grid, skins, layout and Endless generation OK for 100 stages')

const curves = {
  crit:[95,1.85,8], width:[45,1.75,8], power:[55,1.78,8], chain:[75,2.1,5],
  wave:[50,1.75,8], cluster:[110,2.05,5], charge:[40,1.72,8],
  gravity:[180,2.05,4], drones:[220,1.95,4], greed:[55,1.82,8]
}
assert.equal(Object.keys(upgrades).length,10)
for (const branch of branches) assert.equal(Object.values(upgrades).filter(u=>u.branch===branch).length,branch==='Cut' ? 4 : 3)
for (const [id,u] of Object.entries(upgrades)) {
  assert.deepEqual([u.base,u.growth,u.max],curves[id])
  assert.equal(price(id,0),u.base)
  assert(comparison(u,0).includes(u.unlock ? 'UNLOCK' : '→'))
  assert(comparison(u,u.max).startsWith('MAX'))
  const rich = newSave({bank:1e9})
  assert(!buy(newSave(),id))
  let previousCost = 0
  for (let i=0;i<=u.max;i++) {
    const cost = price(id,i), values = u.effect(i), bank = rich.bank
    assert(Number.isFinite(cost) && cost>previousCost)
    const last = i && u.effect(i-1)
    let improved = false
    for (const [stat,value] of Object.entries(values)) {
      assert.equal(stats(rich)[stat],value)
      assert(Number.isFinite(value))
      if (i>0) {
        const cooldown = stat==='wellRate' && i>1
        assert(cooldown ? value<last[stat] : value>=last[stat])
        if (value!==last[stat]) improved = true
      }
    }
    if (i>0) assert(improved)
    assert.equal(canBuy(rich,id),i<u.max)
    assert.equal(buy(rich,id),i<u.max)
    assert.equal(bank-rich.bank,i<u.max ? cost : 0)
    previousCost = cost
  }
}
const initial = stats(newSave())
assert.deepEqual(stats(newSave({runs:100})),initial)
assert.equal(initial.multiplier,1)
assert.equal(initial.duration,25)
assert.equal(stats(newSave({levels:{greed:8}})).duration,45)
assert.equal(stats(newSave({levels:{greed:8}})).multiplier,3.4)
assert.equal(initial.sawRadius,1.45)
assert.equal(initial.blastRadius,3.4)
assert.equal(upgrades.width.effect(8).sawRadius,4.25)
assert.equal(upgrades.wave.effect(8).blastRadius,7.4)
assert.match(comparison(upgrades.width,0),/1.45 → 1.80 · \+54% area/)
assert.match(comparison(upgrades.power,0),/1.4 → 2.3 · \+64% dmg/)
assert.deepEqual([0,1,2,3].map(i=>upgrades.power.effect(i).power),[1.4,2.3,3.4,4.8])
for (const [width,wave,form] of [[0,0,0],[1,0,1],[2,3,2],[3,7,3]]) {
  assert.equal(stats(newSave({levels:{width,wave}})).form,form)
}
console.log('Ten upgrade paths, prices, level caps, four orb forms and no passive gates OK')

const storage = new Map()
globalThis.localStorage = {
  getItem:id => storage.get(id) ?? null,
  setItem:(id,value) => storage.set(id,value)
}
const old = {stage:4,runs:6,bank:630,muted:true,shake:false,levels:{power:2,radius:3,magnet:1,duration:3,multiplier:2}}
storage.set('pixel-crusher-v1',JSON.stringify(old))
const migrated = load()
assert.deepEqual(migrated.levels,{crit:0,power:2,width:3,chain:1,wave:2,charge:1,greed:3,gravity:1,drones:2,cluster:0})
for (const k of ['stage','bank','runs','muted','shake']) assert.equal(migrated[k],old[k])
assert.equal(storage.get('pixel-crusher-v1'),JSON.stringify(old))
assert(buy(migrated,'cluster'))
assert(persist(migrated))
assert.deepEqual(load(),migrated)
const record = newSave()
function result(pct,seconds) {
  return settle(record,{model:{stage:1},stats:{duration:25},percent:pct,elapsed:seconds,cleared:pct===100,bestCombo:12,score:80})
}
assert(result(28,25).record)
assert(!result(25,25).record)
assert.equal(record.bestPercent[1],28)
assert.equal(record.bestTime[1],undefined)
assert(result(100,22.82).record)
assert.equal(record.stage,2)
assert.equal(record.bestTime[1],22.82)
assert.equal(record.bank,240)
assert.equal(record.runs,3)
record.levels = migrated.levels
const code = exportCode(record)
assert.deepEqual(importCode(' '+code+'\n'),record)
for (const bad of ['##','',btoa('null'),btoa('{}'),...[
  {version:1},{bank:-1},{stage:0},{runs:1.5},{muted:'0'},{levels:{...record.levels,power:99}},
  {bestPercent:{1:101}},{bestTime:{1:150}},{stars:-1},{maxUnlockedStage:1},{breach:{2:99}},{bestTime:{2:15}}
].map(change=>btoa(JSON.stringify({...record,...change})))]) {
  assert.throws(()=>importCode(bad))
}
assert.deepEqual(load(),migrated)
// Backups from a real v2 profile use the old level names, with separate
// radius and power investments. Prefer v2 over v1 and never rewrite either.
storage.delete('pixel-crusher-v4')
const v2 = {...record,version:2,levels:{cleave:6,reach:4,chain:3,wave:5,cluster:3,charge:2,gravity:2,drones:1,greed:4}}
const oldCode = btoa(JSON.stringify(v2))
storage.set('pixel-crusher-v2',JSON.stringify(v2))
const converted = load()
assert.equal(converted.version,4)
assert.deepEqual(converted.levels,{crit:0,power:6,width:4,chain:3,wave:5,cluster:3,charge:2,gravity:2,drones:1,greed:4})
assert.deepEqual(converted,importCode(oldCode))
assert.deepEqual(converted,importCode(exportCode(converted)))
for (const k of ['bestTime','bestPercent','stage','bank','muted','shake','runs']) assert.deepEqual(converted[k],v2[k])
assert.equal(storage.get('pixel-crusher-v2'),JSON.stringify(v2))
assert.throws(()=>importCode(btoa(JSON.stringify({...v2,levels:{...v2.levels,chain:4}}))))
storage.delete('pixel-crusher-v4')
const v3 = {...v2,version:3,stage:5,levels:{...converted.levels}}
delete v3.levels.crit
storage.set('pixel-crusher-v3',JSON.stringify(v3))
assert.deepEqual(load(),importCode(btoa(JSON.stringify(v3))))
assert.equal(load().levels.crit,0)
assert.equal(load().maxUnlockedStage,5)
assert.equal(storage.get('pixel-crusher-v3'),JSON.stringify(v3))
assert(persist(newSave()))
assert.deepEqual(load(),newSave()) // Reset does not remigrate the old key.
storage.set('pixel-crusher-v4','{invalid')
assert.deepEqual(load(),newSave())
delete globalThis.localStorage
assert(!persist(migrated))
console.log('Legacy migration, records, storage failure, save code round-trip and invalid imports OK')

// No audio device needed. A dense frame should yield a staggered rising
// pentatonic cascade and a bounded number of voices, even for 100+ breaks.
function rip(gold,hits=5) {
  const synth = new Synth(false), notes = []
  synth.ctx = {currentTime:1}
  synth.tone = (...args) => notes.push(args)
  synth.play('carve',hits,gold,hits)
  assert(notes.some(n=>n[0]==='noise'))
  const pops = notes.filter(n=>n[0]==='triangle' && n[3]===.072)
  assert(pops.length>=4 && pops.length<=7)
  for (const [i,n] of pops.entries()) {
    if (i) assert(n[2]>pops[i-1][2] && n[5]>pops[i-1][5])
    assert(n[5]<.091)
  }
  synth.setMuted(true)
  const before = notes.length
  synth.play('burst')
  assert.equal(notes.length,before)
  return pops[0][2]
}
assert(rip(true)>rip(false))
rip(false,150)

const silent = {play(){}}
const game = (stage=1,levels={}) => new Game(newSave({stage,levels}),silent)
function aim(g,x,y) {
  Object.assign(g.orb,{x,y})
  g.resetMotion()
}
const close = (a,b) => assert(Math.abs(a-b)<1e-7,a+' vs '+b)

// Independently check every tile against the capsule, including the two
// round ends. One video frame is shorter than the bite interval.
for (const width of [0,1,4,8]) {
  const g = game(1,{width})
  aim(g,-9,17)
  g.moveTo({x:9,y:17})
  g.tick(1/60)
  const radius = 1.45+.35*width
  let touched = 0
  for (const b of g.model.blocks) {
    const inside = Math.hypot(Math.max(0,Math.abs(b.x)-9),b.y-17)<=radius
    close(b.hp,inside ? Math.max(0,b.maxHp-1.4) : b.maxHp)
    if (inside) touched++
  }
  assert(touched>=38 && g.destroyed>=38)
  assert(g.fx.shake>0 && g.fx.path.length>=2)
  assert(g.fx.chips.some(p=>p.streak && p.vx>0))
  assert(g.fx.chips.some(p=>p.spin && p.vx>0 && p.size>=.38))
}
const corner = game()
aim(corner,-10,8)
corner.moveTo({x:10,y:8})
corner.moveTo({x:10,y:20})
corner.tick(1/120)
const cell = (g,x,y) => g.model.blocks.find(b=>b.x===x && b.y===y)
assert.equal(cell(corner,0,8.5).hp,0)
assert.equal(cell(corner,0,14.5).hp,cell(corner,0,14.5).maxHp)
const sweep = game()
aim(sweep,-18,26)
sweep.orb.x = 18
sweep.tick(1/60)
assert(sweep.model.blocks.filter(b=>Math.abs(b.y-26)<1).every(b=>!b.hp))
assert(sweep.destroyed>50)
assert(sweep.model.blocks.filter(b=>b.kind==='brick').every(b=>b.maxHp<=initial.power))

// Sitting in place still cuts ALL nearby cells, once per 35 ms. Entering
// different animation frames must not change material contact time.
assert.equal(sawPeriod,.035)
for (const hz of [30,60,120]) {
  for (const kind of ['masonry','steel']) {
    const g = game()
    const target = g.model.blocks.find(b=>b.kind===kind)
    aim(g,target.x,target.y)
    g.tick(1/hz)
    for (const b of g.model.blocks) {
      const inside = Math.hypot(b.x-target.x,b.y-target.y)<=1.45
      assert.equal(b.hp<b.maxHp,inside)
    }
    while (target.hp>0 && g.elapsed<.31) g.tick(1/hz)
    assert.equal(target.hp,0)
    assert(g.elapsed>=.15 && g.elapsed<.301)
  }
}
const bite = game()
aim(bite,0,31.5)
const steel = cell(bite,0,31.5)
bite.tick(.034)
close(steel.hp,steel.maxHp-1.4)
bite.tick(.001)
close(steel.hp,steel.maxHp-2.8)
const remote = game()
for (const b of remote.model.blocks.slice(10)) b.hp = 0
remote.destroyed = remote.model.blocks.length-10
aim(remote,45,45)
remote.tick(.05)
assert.equal(remote.left,10)

const fever = game()
assert.equal(feverBlocks,38)
aim(fever,-12,17)
fever.moveTo({x:5,y:17})
fever.tick(1/60)
assert(fever.destroyed>0 && fever.destroyed<38)
close(fever.heat,fever.destroyed/38)
fever.moveTo({x:12,y:17})
fever.tick(1/60)
assert(fever.destroyed>=38 && fever.golden)
assert.equal(fever.fever,5)
close(fever.sawRadius,initial.sawRadius*1.45)
close(fever.sawPower,initial.power*1.8)
const brick = fever.model.blocks.find(b=>b.hp && b.kind==='brick')
const before = fever.earned
fever.hit(brick,brick.hp)
close(fever.earned-before,brick.value*2)
aim(fever,90,90)
for (let i=0;i<299;i++) fever.tick(1/60)
assert(fever.golden)
fever.tick(1/60)
assert(!fever.golden)
assert.equal(fever.sawRadius,initial.sawRadius)
assert.equal(fever.sawPower,initial.power)
assert.equal(fever.earned,fever.collected)
assert(fever.bestCombo>0 && fever.combo===0)
console.log('Uncapped capsule, corners, stationary contact, steel, directional debris, pop cascade and Overdrive OK')

for (const level of [1,2,3,4,5]) {
  const g = game(1,{chain:level})
  const b = cell(g,0,8.5)
  g.hit(b,g.sawPower)
  g.resolveEvents(.05)
  const arcs = g.fx.rays.filter(r=>r.bolt)
  assert.equal(new Set(arcs.map(a=>a.tx+'/'+a.ty)).size,level)
  assert(!g.events.some(e=>e.type==='bolt'))
}
for (const [charge,blocks] of [[0,45],[8,15]]) {
  const g = game(1,{charge})
  g.charge = 0
  const bricks = g.model.blocks.filter(b=>b.kind==='brick').slice(0,blocks)
  for (const b of bricks) {
    assert(g.charge<1)
    g.hit(b,b.hp)
  }
  assert.equal(g.charge,1)
}

const chain = game(1,{chain:3})
const core = chain.model.blocks.find(b=>b.kind==='core')
chain.hit(core,core.hp)
chain.resolveEvents(.05)
assert.equal(chain.fx.rays.filter(r=>r.bolt).length,3)
chain.resolveEvents(.03)
assert(chain.destroyed>10)
const vault = chain.model.blocks.find(b=>b.kind==='vault' && b.hp)
const combo = chain.combo
chain.hit(vault,vault.hp)
assert.equal(chain.combo-combo,6)
const cluster = game(1,{cluster:5,wave:1})
aim(cluster,3,24.5)
assert(cluster.burst() && !cluster.burst())
assert.equal(cluster.bombs.length,6)
const launch = cluster.destroyed
cluster.bounce(.125)
assert(cluster.bombs.some(b=>b.x!==b.origin.x))
cluster.bounce(.124)
assert.equal(cluster.bombs.length,6)
cluster.bounce(.001)
assert.equal(cluster.bombs.length,5)
cluster.bounce(.3)
assert.equal(cluster.bombs.length,0)
assert(cluster.destroyed>launch)
assert.equal(game(1,{cluster:1}).stats.bombs,2)
const giant = game(1,{wave:8,charge:8})
aim(giant,0,17.5)
assert(giant.burst() && giant.destroyed>100)
assert(giant.charge<=.5 && !giant.burst())
const powers = game(1,{gravity:2,drones:4})
aim(powers,0,15.5)
assert.equal(powers.drones.length,4)
powers.nextHole = 0
powers.tick(1/60)
assert(powers.hole)
assert(powers.fx.rays.length>=4)
assert(powers.fx.chips.some(p=>p.sink===powers.hole))
for(let i=0;i<100;i++) powers.tick(1/60)
assert.equal(powers.hole,null)
console.log('Chain Lightning, vaults, burst recharge lockout, delayed bombs, gravity and drones OK')

const pyramid = game(2,{wave:5})
const treasure = pyramid.model.blocks.find(b=>b.kind==='vault' && b.guard)
pyramid.hit(treasure,1)
assert.equal(treasure.hp,treasure.maxHp)
assert.equal(treasure.guard.hp,treasure.guard.maxHp-1)
aim(pyramid,treasure.guard.x,treasure.guard.y)
assert(pyramid.burst())
assert.equal(treasure.guard.hp,0)
pyramid.hit(treasure,1)
assert(treasure.hp<treasure.maxHp)
const castle = game(3)
const protectedBlock = castle.model.blocks.find(b=>b.shields?.length===1)
const relay = protectedBlock.shields[0]
assert(shielded(protectedBlock))
castle.hit(protectedBlock,2)
assert.equal(protectedBlock.hp,protectedBlock.maxHp-1)
castle.hit(relay,relay.hp)
assert(!shielded(protectedBlock))
castle.hit(protectedBlock,2)
assert.equal(protectedBlock.hp,protectedBlock.maxHp-3)
const kaiju = game(4)
const line = kaiju.model.fuses[0], center = Math.floor(line.length/2)
kaiju.hit(line[center],line[center].hp)
assert(line[center-1].hp>0)
kaiju.resolveEvents(.033)
assert(!line[center-1].hp && !line[center+1].hp && line[0].hp>0)
for (let i=0;i<35;i++) kaiju.resolveEvents(.033)
assert(line.every(b=>b.hp===0))
assert(kaiju.model.fuses[1].every(b=>b.hp>0))
console.log('Shell interception, Burst cracking, exact 50% relay protection and bidirectional fuse propagation OK')

// Test a real repair cycle before slicing the moving bot with the same
// capsule used for the monument. Rebuilding must reverse demolition.
const reg = game(2)
const damaged = reg.model.blocks.find(b=>b.kind==='brick')
reg.hit(damaged,damaged.hp)
assert.equal(reg.destroyed,1)
aim(reg,40,40)
for (let i=0;i<250;i++) reg.tick(1/60)
assert(damaged.hp>0 && damaged.hp<damaged.maxHp)
assert.equal(reg.destroyed,0)
assert.equal(reg.totalBreaks,1)
const bot = reg.encounter.bots[0]
assert.equal(bot.kind,'repair')
const loot = reg.earned
aim(reg,bot.x-4,bot.y)
reg.moveTo({x:bot.x+4,y:bot.y})
reg.tick(1/60)
assert.equal(reg.encounter.bots.length,0)
assert.equal(reg.earned,loot+15)

const hazard = game(3)
aim(hazard,40,40)
hazard.encounter.warn(hazard)
for (let i=0;i<80;i++) hazard.tick(1/60)
assert.equal(hazard.stagger,0)
assert.equal(hazard.encounter.rings.length,1)
hazard.tick(1/60)
close(hazard.time,25-1.35-1.2)
close(hazard.stagger,.45)
assert(!hazard.burst())
hazard.moveTo({x:0,y:20})
for (let i=0;i<26;i++) hazard.tick(1/60)
assert.equal(hazard.orb.x,40)
hazard.tick(1/60)
assert.equal(hazard.stagger,0)
assert.equal(hazard.orb.x,0)
const dodge = game(3)
aim(dodge,40,40)
dodge.combo=32
dodge.comboTime=1.55
dodge.encounter.warn(dodge)
dodge.moveTo({x:45,y:40})
for (let i=0;i<81;i++) dodge.tick(1/60)
close(dodge.time,25-1.35)
assert.equal(dodge.stagger,0)
assert.equal(dodge.combo,32)

const swarm = game(4)
aim(swarm,-40,40)
for (let i=0;i<100;i++) swarm.tick(1/60)
assert.equal(swarm.encounter.bots.length,3)
const minion = swarm.encounter.bots[0], startX = minion.x
swarm.tick(.05)
assert.notEqual(startX,minion.x)
aim(swarm,minion.x,minion.y)
swarm.tick(.01)
assert(swarm.earned>=9 && swarm.combo>=5)
assert.equal(swarm.encounter.bots.length,2)
swarm.tick(.04)
assert(swarm.fx.rays.some(r=>r.bolt))
console.log('Repair and interception, 1.35s warnings, dodge, stagger, minion orbit, rewards and lightning OK')

const boss = game(5)
aim(boss,50,50)
const locked = boss.model.blocks.filter(b=>b.sealed)
assert(locked.some(b=>b.kind==='core') && locked.some(b=>b.kind==='fuse'))
boss.hit(locked[0],1e6)
assert.equal(locked[0].hp,locked[0].maxHp)
assert.equal(boss.encounter.phase,1)
function breakTo(g,fraction) {
  for (const b of g.model.blocks) {
    if (g.destroyed/g.model.blocks.length>=fraction) return
    if (b.hp && !b.sealed) g.hit(b,1e6)
  }
}
breakTo(boss,.34)
boss.tick(.01)
assert.equal(boss.encounter.phase,2)
assert(boss.encounter.bots.some(b=>b.kind==='minion') && boss.encounter.bots.some(b=>b.kind==='repair'))
breakTo(boss,.67)
boss.tick(.01)
assert.equal(boss.encounter.phase,3)
assert(locked.every(b=>!b.sealed && !b.guard && !shielded(b)))
assert(boss.model.fuses.length>=2)
const fuse = boss.model.fuses[0][0]
boss.hit(fuse,1e5)
assert(boss.ignited.has(fuse.y))
assert.deepEqual([...new Set(Array.from({length:10},(_,i)=>monument(6+i).mods).flat())].sort(),
  ['ARMORED','REGEN','SWARM','VOLATILE'])
console.log('Omega Leviathan interlocks, enrage, meltdown and Endless combinations OK')

const paused = game()
aim(paused,50,50)
breakTo(paused,.35)
paused.tick(.01)
assert.equal(paused.surge.at,35)
assert.equal(new Set(paused.surge.cards).size,3)
const frozen = JSON.stringify([paused.time,paused.elapsed,paused.events,paused.charge,paused.fever])
paused.tick(3)
assert(!paused.burst() && !paused.choose(3))
assert.equal(JSON.stringify([paused.time,paused.elapsed,paused.events,paused.charge,paused.fever]),frozen)
assert(paused.choose(1))
assert(!paused.choose(0))
breakTo(paused,.7)
paused.tick(.01)
assert.equal(paused.surge.at,70)
assert(!paused.surge.cards.includes(paused.perks[0]))
assert(paused.choose(2))
paused.tick(.01)
assert.equal(paused.surge,null)
assert.equal(paused.perks.length,2)
assert.equal(Object.keys(perks).length,6)
function pick(id) {
  const g = game()
  aim(g,0,17)
  g.charge = 0
  g.surge = {at:35,cards:[id]}
  assert(g.choose(0))
  return g
}
close(pick('titan').sawRadius,initial.sawRadius*1.5)
const storm = pick('storm')
assert.equal(storm.stats.critChance,.35)
assert.equal(storm.stats.critDamage,3)
const barrage = pick('barrage')
assert(barrage.destroyed>0 && barrage.bombs.length===2)
const siphon = pick('siphon')
close(siphon.time,29)
for (const b of siphon.model.blocks.slice(0,30)) siphon.hit(b,1e6)
close(siphon.time,30.2)
const arcs = pick('arc')
assert.equal(arcs.stats.chain,2)
close(arcs.stats.boltMultiplier,1.4)
const gold = pick('golden')
close(gold.fever,6)
assert.equal(gold.sawPower,initial.power*1.8)
assert.deepEqual(game().stats,initial)
for (const [roll,mult,label] of [[.01,5,'MEGA!'],[.1,2.5,'CRIT!'],[.8,1,null]]) {
  const g = new Game(newSave({stage:2,levels:{crit:8}}),silent,()=>roll)
  const b = g.model.blocks.find(b=>b.kind==='brick')
  g.hit(b,1)
  close(b.hp,b.maxHp-mult)
  if (label) assert(g.fx.labels.some(p=>p.text===label))
}
console.log('Both Surge thresholds, simulation pause, all six perks, crit and mega crit OK')

const profile = newSave({stage:5,bank:1000,levels:{power:4},muted:true})
assert(!selectStage(profile,6) && !selectStage(profile,0) && !ascend(profile))
const failed = new Game(profile,silent)
breakTo(failed,.3)
settle(profile,failed)
assert(profile.breach[5]>0)
const weak = new Game(profile,silent)
assert(weak.model.strength<failed.model.strength)
assert(selectStage(profile,2))
settle(profile,{model:{stage:2},elapsed:17,percent:100,cleared:true,bestCombo:100,score:200})
assert.equal(profile.maxUnlockedStage,5)
assert.equal(profile.stage,2)
assert(selectStage(profile,5))
assert.equal(new Game(profile,silent).model.strength,weak.model.strength)
settle(profile,{model:{stage:5},elapsed:48,percent:100,cleared:true,bestCombo:300,score:400})
assert.equal(profile.stage,6)
assert.equal(profile.breach[5],undefined)
assert(canAscend(profile) && selectStage(profile,1) && ascend(profile))
assert(profile.stars===1 && profile.bank===0 && profile.stage===1 && profile.maxUnlockedStage===1)
assert(profile.muted && profile.bestTime[5]===48 && Object.values(profile.levels).every(n=>!n))
assert(!ascend(profile) && !selectStage(profile,2))
assert.deepEqual(importCode(exportCode(profile)),profile)
for (const stars of [1,2,5]) {
  const g = new Game(newSave({stars}),silent)
  const b = g.model.blocks.find(b=>b.kind==='masonry')
  g.hit(b,1)
  close(b.maxHp-b.hp,1+stars*.5)
  g.earned = 100
  assert.equal(g.score,100+50*stars)
}
console.log('Saved breach, stage selection, farming, Ascend reset, permanent damage and shard gains OK')


// Repeated horizontal swipes across the whole structure, easing in/out at
// the ends. The timing includes repositioning between strokes. After 88%,
// steer toward individual survivors at up to 45 tiles/s. No injected damage.
function replay(save,hz=60,period=1.2,duration=.42,phase=.56,burstInterval=3.5,seed=11,plan=['titan','siphon','arc','storm','barrage','golden']) {
  const fevers = []
  const random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
  const g = new Game(save,{play(s){ if (s==='fever') fevers.push(g.elapsed) }},random)
  const row = i => g.model.height*(.5-.445*Math.cos(i*phase))
  let target, lastBurst = 0, frames = 0
  while (!g.over) {
    const t = g.elapsed, i = Math.floor(t/period)
    if (g.percent>=88) {
      if (!target?.hp || target.sealed) target = g.nearest(g.orb,Infinity)
      const dx = target.x-g.orb.x, dy = target.y-g.orb.y
      const f = Math.min(1,45/hz/Math.hypot(dx,dy))
      g.moveTo({x:g.orb.x+dx*f,y:g.orb.y+dy*f})
    } else {
      const progress = Math.min(1,(t-i*period)/duration)
      const u = .5-.5*Math.cos(progress*Math.PI)
      g.moveTo({x:(i%2 ? 1 : -1)*(1-2*u)*(g.model.width/2+1.5),y:row(i)*(1-u)+row(i+1)*u})
    }
    if (!g.stagger && t-lastBurst>=burstInterval && g.charge>=1 && g.nearest(g.orb,2)) {
      assert(g.burst())
      lastBurst = t
    }
    g.tick(1/hz)
    while (g.surge) {
      const pick = plan.find(id=>g.surge.cards.includes(id))
      assert(g.choose(g.surge.cards.indexOf(pick)))
    }
    assert(++frames<=110*hz+1)
  }
  assert.equal(g.model.blocks.filter(b=>!b.hp).length,g.destroyed)
  assert(g.totalBreaks>=g.destroyed)
  assert.equal(g.cleared,g.bonus>0)
  for (let i=0;i<100;i++) g.tick(1/60)
  assert.equal(g.collected,g.earned)
  assert.equal(g.visibleScore,g.score)
  assert.equal(g.fx.shards.length,0)
  return {g,fevers}
}

const starter = ['width','power','chain','charge']
function spend(save,plan) {
  const purchased = []
  for (const id of plan) if (buy(save,id)) purchased.push(id)
  return purchased
}


const standard = ['power','width','crit','wave','greed','chain','charge','drones','gravity','cluster']
const toys = ['cluster','gravity','drones']

// A stroke that stays below the first perk threshold isolates the v3 saw.
for (const hz of [30,60,120]) {
  const {g,fevers} = replay(newSave(),hz,1.2,.4,.94)
  assert(g.percent>=30 && g.percent<=40)
  assert(g.score>=175 && g.score<=220)
  assert(fevers.length>=1 && fevers.length<=3)
  console.log(hz+' Hz warm-up:',g.percent+'%',g.score,'shards,',fevers.length,'Overdrives')
}

// Each campaign starts with an empty wallet. Only normal purchases and
// damage retained by settle() carry into the next attempt.
const strokes = [[1.25,.45,.48],[1.2,.42,.56],[1.2,.4,.94],[1.1,.32,.56],[1.1,.32,.94]]
const seeds = [11,99,55,101]
const openers = [], payouts = [], totals = []
const clearCounts = Array.from({length:5},()=>[0,0])
function campaign(stroke,seed,interval) {
  const save = newSave()
  const history = Array.from({length:5},()=>[])
  let payout
  for (let run=1;run<=15 && save.stage<6;run++) {
    const {g} = replay(save,60,...stroke,interval,seed+run)
    const {stage} = settle(save,g)
    history[stage-1].push(g.percent)
    const purchases = spend(save,run===1 ? starter :
      run===2 ? [...toys,'power','width','wave','greed'] : standard)
    if (run===1) {
      payout = g.score
      assert.deepEqual(purchases.slice(0,3),starter.slice(0,3))
      assert([3,4].includes(purchases.length))
    }
    assert.deepEqual(importCode(exportCode(save)),save)
  }
  assert.equal(save.stage,6)
  assert(canAscend(save))
  assert(save.levels.crit && toys.every(id=>save.levels[id]))
  return {history,payout,runs:save.runs}
}

for (const stroke of strokes) for (const seed of seeds) {
  const {history,payout,runs} = campaign(stroke,seed,3.5)
  openers.push(history[0][0])
  payouts.push(payout)
  for (const [i,attempts] of history.entries()) {
    assert.equal(attempts.at(-1),100)
    assert([2,3].includes(attempts.length),'Stage '+(i+1)+' attempts: '+attempts)
    clearCounts[i][attempts.length-2]++
  }
  totals.push(runs)
  if (totals.length===1) console.log('Example campaign (%):',history.map(a=>a.join(' → ')).join(' | '))
}
openers.sort((a,b)=>a-b)
const mid = openers.length/2
const median = (openers[mid-1]+openers[mid])/2
assert(median>=30 && median<=40)
const range = a=>Math.min(...a)+'–'+Math.max(...a)
console.log('Run 1:',range(openers)+'% (median '+median+'%),',range(payouts),'shards, 3–4 purchases')
console.log(totals.length,'campaigns,',range(totals),'runs. Two / three attempts by stage:',
  clearCounts.map(a=>a.join('/')).join(', '))

// Nearly continuous swipes and frequent Bursts. The warm-up may clear
// immediately with this input. Keep the bosses challenging even then.
const aggressive = [[.66,.58,.56],[.58,.5,.34],[.86,.8,.42]]
const bossAttempts = []
for (const stroke of aggressive) for (const seed of [11,99]) {
  const {history} = campaign(stroke,seed,1.2)
  for (const attempts of history.slice(1)) {
    assert([2,3].includes(attempts.length),'Sustained-sweep boss attempts: '+attempts)
    bossAttempts.push(attempts.length)
  }
}
console.log('Sustained sweeps:',bossAttempts.length,'bosses in',range(bossAttempts),'attempts each')

// Test a deep Endless tier with a single Relic Star and maxed shard gear.
const maxGear = Object.fromEntries(Object.entries(upgrades).map(([id,u])=>[id,u.max]))
const endless = newSave({stage:100,levels:maxGear,stars:1})
while (endless.stage===100 && endless.runs<5) settle(endless,replay(endless).g)
assert.equal(endless.maxUnlockedStage,101)
console.log('Stage 100 cleared in',endless.runs,'attempts. All checks passed.')
