// The centerline is x = 0. Half-widths make each facade symmetric by default.
// A later tile at the same address replaces the one behind it.
const names = ['Neon Pagoda', 'Cyber Pyramid', 'Pixel Castle', 'Mecha Kaiju', 'Omega Leviathan']
const shape = stage => stage<=5 ? stage-1 : 3+(stage%2)
export const stageTitle = stage => names[shape(stage)]
const armor = new Set(['steel', 'plate', 'obsidian'])
const palette = {
  ivory:'#ffefbf', eye:'#ff5634',
  red: '#ff5366', wood: '#cd3456', trim: '#ff9862', lantern: '#ff6030',
  window: '#ffbe42', teal: '#17c2ce', edge: '#46fff2', tile: '#266595',
  stone: '#806fbb', steel: '#7587bd', obsidian: '#495184', plate: '#8995c7',
  dark: '#362858', purple: '#a268ed', glass: '#50eafa', pink: '#ff569e',
  gold: '#ffcf48', core: '#ff3884', plasma: '#ff9429', vault: '#ffd436'
}

function pagoda({ put, row, pair }) {
  // Gilt finial and three sweeping, upturned roofs.
  put(0, 0, 'gold')
  put(0, 1, 'trim')
  row(2, 1, 'gold')
  put(0, 3, 'red')
  for (let i = 0; i < 3; i++) {
    const y = 4 + 9 * i, eave = 9 + 3 * i, wall = 5 + 2 * i
    row(y, wall - 3, 'teal')
    row(y + 1, wall - 1, 'tile')
    row(y + 2, eave - 4, 'tile')
    row(y + 3, eave - 2, 'tile')
    row(y + 4, eave - 1, 'edge')
    row(y + 3, 1, 'teal')
    for (let x = 0; x < eave - 2; x++) {
      const rise = Math.min(3, Math.floor((eave - 3 - x) * 4 / (eave - 2)))
      pair(x, y + 3 - rise, 'teal')
    }
    pair(eave - 2, y + 3, 'edge')
    pair(eave - 1, y + 2, 'teal')
    pair(eave - 1, y + 3, 'edge')
    pair(eave, y + 1, 'gold')
    pair(eave, y + 2, 'edge')
    pair(eave, y + 3, 'trim')
    pair(eave - 1, y + 4, 'trim')
    pair(eave - 2, y + 5, 'lantern')
    pair(eave - 2, y + 6, 'lantern')
    row(y + 5, wall + 1, 'wood')
    row(y + 6, wall, 'dark')
    row(y + 7, wall, 'window')
    row(y + 8, wall + 1, 'red')
    for (let x = 1; x <= wall; x++) {
      if (x === wall || x === 2 || (x === 5 && wall > 6)) {
        pair(x, y + 5, 'trim')
        pair(x, y + 6, 'red')
        pair(x, y + 7, 'red')
        pair(x, y + 8, 'steel')
      } else if (x < wall - 1) pair(x, y + 6, 'window')
    }
    for (let j = 6; j <= 7; j++) pair(1, y + j, 'wood')
    put(0, y + 6, 'gold')
    put(0, y + 7, i === 1 ? 'plasma' : 'core')
    if (i > 0) pair(wall - 1, y + 7, 'vault')
  }
  row(31, 10, 'steel')
  row(32, 12, 'stone')
  row(33, 13, 'obsidian')
  for (let y = 31; y <= 33; y++) {
    row(y, y - 28, 'plate')
    pair(y - 28, y, 'gold')
    pair(y - 20, y, 'teal')
  }
}

function pyramid({ put, row, pair }) {
  put(0, 0, 'vault')
  row(1, 1, 'gold')
  for (let y = 2; y < 26; y++) {
    const w = 2 + Math.floor(y / 3) * 2
    row(y, w, ['obsidian', 'purple', 'tile'][y % 3])
    pair(w, y, y % 3 ? 'teal' : 'edge')
    if (y > 5) {
      row(y, 2, 'dark')
      pair(2, y, 'gold')
      row(y, 1, y % 2 ? 'glass' : 'tile')
    }
  }
  for (let y = 10; y < 26; y += 6) {
    const w = 2 + Math.floor(y / 3) * 2
    for (let line = -1; line <= 1; line++) {
      for (let dx = -1; dx <= 1; dx++) pair(w - 3 + dx, y + line, 'dark')
    }
    pair(w - 3, y, 'core')
    pair(w - 4, y, 'vault')
  }
  for (let y = 3; y < 26; y += 7) put(0, y, 'plasma')
  row(26, 18, 'steel')
}

function castle({ put, row, pair }) {
  for (let y = 0; y < 5; y++) put(0, y, 'gold')
  for (let y = 0; y < 3; y++) for (let x = 1; x <= 5 - y; x++) put(x, y, 'red')
  for (let y = 5; y < 26; y++) {
    const w = y < 8 ? 6 : y < 16 ? 5 : 10
    if (y === 5) {
      for (let x = 0; x <= w; x += 2) pair(x, y, 'stone')
    } else row(y, w, y === 8 || y === 17 ? 'steel' : 'stone')
    if (y >= 10 && y <= 14) {
      pair(3, y, 'glass')
      put(0, y, 'pink')
    }
    if (y >= 18) {
      row(y, Math.min(y - 17, 4), 'gold')
      row(y, Math.min(y - 18, 3), y % 3 ? 'wood' : 'dark')
    }
  }
  for (let y = 9; y < 26; y++) {
    const w = y < 13 || y > 23 ? 3 : 2
    for (let i = -w; i <= w; i++) {
      if (y === 9 && !(i % 2)) continue
      let tile = Math.abs(i) === w ? 'plate' : 'stone'
      if (y === 12 || y === 24) tile = 'pink'
      if (i === 0 && y >= 14 && y < 22) tile = 'window'
      pair(10 + i, y, tile)
    }
  }
  pair(10, 11, 'core')
  pair(10, 20, 'vault')
  pair(6, 22, 'plasma')
  put(0, 11, 'vault')
  put(0, 20, 'core')
  row(26, 14, 'obsidian')
}

// Hand-drawn half sprites, mirrored on x=0. A character is one destructible
// tile, including the enamel, eyes, teeth, engine, claws and wing tips.
const inks = {
  a:'obsidian', s:'steel', p:'plate', d:'dark', o:'gold', t:'teal', e:'edge',
  b:'tile', c:'glass', r:'red', w:'wood', g:'vault', h:'plasma', x:'core',
  v:'purple', f:'ivory', y:'eye', m:'pink'
}
function mirror({pair},rows) {
  rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
    if (ch!=='.') pair(x,y,inks[ch])
  }))
}
function kaiju(layout) {
  mirror(layout,[
    '.......o',
    '......or',
    '.....orr',
    'rrr..rwa',
    'wwrrrwaa',
    'swwrrrwa',
    'aspwwwra',
    'raadyyda',
    'prdyydap',
    'aasddarr',
    'ppppppsa',
    'dfdfdfad......r',
    'dfdddfda.....rw',
    'mwddddsa..r.rrw',
    'ffdfdfaa.rrrrwa',
    'sppppawwrrrwwaa',
    'aassawrrwwraagpa',
    'rrwaapsaaapppssa',
    'wwappoopa.aaaww',
    'rapohdaw...rppr',
    'odxoapa...rwsa',
    'rapooapw...aapa.o',
    'wwappawa..frra.oo',
    'aawwwwaa..f.ff.f',
    'pssspsssa....f',
    'aarrraaasa',
    'wwwwaaprra',
    '..aaappwra',
    '...awwwwaa',
    '...asssgpa',
    '..asppsaspa',
    '..ffaffafff'
  ])
}
function leviathan(layout) {
  mirror(layout,[
    'o.........o',
    'eo.......oo',
    'teo.....oet',
    'bteo...oetb',
    'otbo..oetb....e',
    'voobboettb...et',
    'avooebbbba..etb',
    'tvveoaatta.etob',
    'btavvvebbbetoob',
    'etbavvvebeoobb',
    'ddbyyyaddbbba',
    'toaddddveo....e',
    'tetoovvtb....et',
    'afoeetbva...etb',
    'dffdfdfat..etbo',
    'dddfddfatoetag',
    'mdddd.datetob',
    'vvmd..atobb',
    'dddffdaetb',
    'faafffttb...e',
    'ettootvva...et',
    'btvvvttt.eta.et',
    'vooaova..etb..t',
    'ovxvotb..ttb..t',
    'voeootb...eb..e',
    'bvvvtbg...et..e',
    'tbbbtb..e..eb',
    '.etoet..et..eb',
    '..tba...eb...et',
    '.etb....eto...t',
    '.tb......eot..e',
    'et........eette',
    'e............e'
  ])
}

const architects = [pagoda,pyramid,castle,kaiju,leviathan]
const eaves = new Set([7,8,9,16,17,25,26])
const trim = new Set(['edge','trim','gold','lantern'])
const pagodaHP = {brick:1.4,masonry:12.5,steel:12.5,core:9,vault:9}
const rewards = {brick:.625,masonry:.5,steel:1.5,core:2,vault:4}
const tierSets = [
  ['SWARM','VOLATILE'], ['ARMORED','REGEN'], ['REGEN','VOLATILE'],
  ['ARMORED','SWARM'], ['ARMORED','VOLATILE'], ['SWARM','REGEN']
]
export function modifiers(stage) {
  if (stage<=5) return []
  const tier = stage-5
  const mods = [...tierSets[(tier-1)%tierSets.length]]
  const extras = ['ARMORED','SWARM','REGEN','VOLATILE'].filter(m=>!mods.includes(m))
  if (tier>4) mods.push(extras[tier%2])
  if (tier%5===0) mods.push(extras[1-tier%2])
  return mods
}

export function monument(stage,breach=0) {
  const index = shape(stage)
  const tiles = new Map()
  function put(x, y, skin) {
    tiles.set(x + ',' + y, { x, y, skin })
  }
  function pair(x, y, skin) {
    put(-x, y, skin)
    put(x, y, skin)
  }
  function row(y, w, skin) {
    for (let x = -w; x <= w; x++) put(x, y, skin)
  }
  architects[index]({ put, row, pair })
  const tier = Math.max(0,stage-5)
  const mods = modifiers(stage)
  const volatile = stage===5 || mods.includes('VOLATILE')
  if (index===3) {
    if (volatile) { pair(12,16,'core'); pair(6,27,'plasma') }
  }
  if (index===4) {
    put(0,23,'core')
    pair(3,6,'vault')
    if (volatile) {
      pair(6,8,'plasma')
      pair(9,16,'core')
      pair(4,25,'plasma')
      put(0,12,'core')
    }
  }
  const scale = [1,2.6,5.2,9.5,16][Math.min(4,stage-1)]*(1+.022*tier+.12*Math.log1p(tier))
  const layer = [1,16,30,38,68][Math.min(4,stage-1)]
  const strength = scale*layer*(1-breach/100)
  const blocks = []
  let half = 0, height = 0
  for (const {x,y,skin} of tiles.values()) {
    let kind = armor.has(skin) ? 'steel' : skin === 'core' || skin === 'plasma' ? 'core'
      : skin === 'vault' ? 'vault' : 'brick'
    if (stage===1 && kind==='brick' && y>=3 && !eaves.has(y) && !trim.has(skin)) kind = 'masonry'
    const fragile = ['eye','ivory','edge','glass','window','pink','gold','red','teal'].includes(skin)
    const hp = stage===1 ? pagodaHP[kind] :
      strength*(fragile ? .25 : {brick:1,steel:stage>=4 ? 1.95 : 1.55,core:.48,vault:.75}[kind])
    blocks.push({x,y:y+.5,skin,color:palette[skin],kind,value:rewards[kind],hp,maxHp:hp,flash:0})
    half = Math.max(half,Math.abs(x))
    height = Math.max(height,y+1)
  }
  const model = {stage,name:stageTitle(stage),width:half*2+1,height,blocks,scale,strength,tier,mods,breach}
  defenses(model,index)
  // Ordinary and special tile drops rise with boss durability. Bot bounties stay fixed.
  const premium = 1 + .125*Math.max(0,Math.min(5,stage)-2) + Math.floor(Math.sqrt(tier))/16
  for (const b of blocks) b.value *= premium
  return model
}

export const shielded = b => b.shields?.some(relay => relay.hp>0) ?? false

function defenses(model,index) {
  const {stage,blocks,strength,mods} = model
  const rows = Array.from({length:model.height},()=>[])
  for (const b of blocks) rows[Math.floor(b.y)].push(b)
  model.relays = []
  model.fuses = []
  model.shell = []
  if (stage===1) return
  const special = b => b.kind==='core' || b.kind==='vault' || b.skin==='eye'
  function reinforce(b,kind,skin,value,weight) {
    const hp = strength*weight
    Object.assign(b,{kind,skin,color:palette[skin],value,hp,maxHp:hp})
  }
  if (stage===4 || stage===5 || mods.includes('VOLATILE')) {
    for (const y of index===3 ? [15,24] : [9,21]) {
      const line = rows[y].filter(b=>!special(b)).sort((a,b)=>a.x-b.x)
      for (const b of line) reinforce(b,'fuse','pink',2,.52)
      model.fuses.push(line)
    }
  }
  if (stage===2 || stage===5 || mods.includes('ARMORED')) {
    for (const row of rows) {
      if (row.length<7) continue
      const edge = Math.max(...row.map(b=>Math.abs(b.x)))
      for (const b of row) {
        if (Math.abs(b.x)!==edge || b.kind==='fuse' || special(b)) continue
        reinforce(b,'steel','plate',4,1.85)
        b.armor = true
        model.shell.push(b)
      }
    }
    for (const b of blocks.filter(b=>b.kind==='core' || b.kind==='vault')) {
      if (b.x===0) continue
      const plates = model.shell.filter(p=>Math.sign(p.x)===Math.sign(b.x))
      b.guard = plates.reduce((best,p)=>!best || Math.abs(b.y-p.y)<Math.abs(b.y-best.y) ? p : best,null)
    }
  }
  // A reactor jacket on the Kaiju also teaches the player to Burst armor.
  if (index===3) {
    for (const b of blocks.filter(b=>b.kind==='core' && b.y===20.5)) {
      const p = rows[19].find(p=>p.x===b.x)
      reinforce(p,'steel','plate',3,1.55)
      p.armor = true
      b.guard = p
      model.shell.push(p)
    }
  }
  if (stage===3 || stage===5 || (stage>5 && mods.includes('ARMORED'))) {
    const sites = index===2 ? [[3,10],[10,16],[6,20]] :
      index===3 ? [[4,7],[6,17],[6,28]] : [[4,7],[4,15],[3,24]]
    for (const [x,y] of sites) for (const sign of [-1,1]) {
      const b = rows[y].find(b=>b.x===sign*x)
      if (!b || b.armor || b.kind==='fuse' || special(b)) continue
      reinforce(b,'relay','glass',5,.45)
      model.relays.push(b)
    }
    for (const b of blocks) {
      if (b.kind==='relay') continue
      b.shields = model.relays.filter(r=>(r.x-b.x)**2+(r.y-b.y)**2<=4.5**2)
    }
  }
  if (stage===5) {
    for (const b of blocks) {
      if (b.kind==='core' || b.kind==='fuse') b.sealed = true
    }
  }
}
