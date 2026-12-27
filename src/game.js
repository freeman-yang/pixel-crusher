import { Encounter } from './encounters.js'
import { offer, choose } from './surge.js'
import { monument, shielded } from './structures.js'
import { stats } from './upgrades.js'
import { Particles } from './particles.js'

const targetable = b => b.hp>0 && !b.sealed
const dist2 = (a,b) => (a.x-b.x)**2 + (a.y-b.y)**2
export const sawPeriod = .035
export const feverSeconds = 5
export const feverBlocks = 38

// A spark jumps to a distinct live neighbor. The blade itself never sorts
// or limits its contacts.
function neighbors(blocks,from,count) {
  return blocks.filter(b=>targetable(b) && dist2(b,from)<=4.5**2)
    .sort((a,b)=>dist2(a,from)-dist2(b,from)).slice(0,count)
}

export class Game {
  constructor(save,sound,random=Math.random) {
    this.random = random
    this.model = monument(save.stage,save.breach[save.stage] || 0)
    this.encounter = new Encounter(this.model)
    this.stagger = 0
    this.feverSpan = feverSeconds
    this.perks = []
    this.surge = null
    this.siphon = null
    this.stats = stats(save)
    this.fx = new Particles()
    this.sound = sound
    this.orb = {x:-this.model.width*.46,y:this.model.height*.55}
    this.resetMotion()
    this.time = this.stats.duration
    this.elapsed = this.droneTick = this.comboTime = 0
    this.carved = this.fever = this.bestCombo = 0
    this.charge = 1
    this.totalBreaks = 0
    this.destroyed = this.combo = this.collected = this.earned = this.bonus = 0
    this.nextHole = 2.4
    this.hole = null
    this.drones = Array.from({length:this.stats.drones},()=>({x:0,y:0}))
    this.events = []
    this.bombs = []
    this.ignited = new Set()
    this.positionDrones()
  }
  get left() { return this.model.blocks.length-this.destroyed }
  get cleared() { return this.left === 0 }
  get over() { return this.cleared || this.time<=0 }
  get percent() { return Math.floor(100*this.destroyed/this.model.blocks.length) }
  get score() { return Math.round(this.earned*this.stats.multiplier) + this.bonus }
  get visibleScore() { return Math.round(this.collected*this.stats.multiplier) + this.bonus }
  get golden() { return this.fever>0 }
  get heat() { return this.carved/feverBlocks }
  get sawRadius() { return this.stats.sawRadius*(this.golden ? 1.45 : 1) }
  get sawPower() { return this.stats.power*(this.golden ? 1.8 : 1) }

  choose(index) { return choose(this,index) }
  resetMotion() {
    this.origin = {...this.orb}
    this.path = []
    this.fx.path.length = 0
    this.speed = 0
    this.direction = {x:1,y:0}
  }
  moveTo(point) {
    if (this.surge) return
    if (this.stagger>0) {
      this.afterStagger = point
      return
    }
    // Keep corners even when more than one pointer event arrives per frame.
    Object.assign(this.orb,point)
    this.path.push(point)
  }

  nearest(from,radius,preferHurt=false) {
    let found, best = Infinity
    for (const b of this.model.blocks) {
      if (!targetable(b)) continue
      const d = dist2(b,from)
      if (d > radius*radius) continue
      const weight = d - (preferHurt && b.hp < b.maxHp ? 6 : 0)
      if (weight < best) { best = weight; found = b }
    }
    return found
  }

  cut(dt) {
    this.fever = Math.max(0,this.fever-dt)
    if (this.fever<1e-8) this.fever = 0
    const before = this.destroyed
    let hits = 0, start = this.elapsed-dt
    const steps = this.path.length || 1
    for (let i=0;i<steps;i++) {
      const to = this.path[i] || this.orb
      hits += this.carve(this.origin,to,start,dt/steps)
      Object.assign(this.origin,to)
      start += dt/steps
    }
    this.path.length = 0
    if (!hits) return
    const breaks = this.destroyed-before
    if (breaks) {
      this.fx.impact(Math.min(.68,.16+breaks*.065))
      this.sound.play('carve',this.combo,this.golden,breaks)
    } else this.sound.play('grind',this.combo,this.golden,hits)
    if (this.golden) return
    this.carved += breaks
    if (this.carved>=feverBlocks) this.ignite(feverSeconds)
  }
  ignite(seconds) {
    this.feverSpan = seconds
    this.fever = seconds
    this.carved = 0
    this.fx.wave(this.orb.x,this.orb.y,this.sawRadius*1.7,'#ffc328',.55)
    this.fx.text(this.orb.x,this.orb.y,'OVERDRIVE!','#ffde4b',true)
    this.fx.impact(.62)
    this.sound.play('fever')
  }

  // The time a tile center spends inside the capsule is the chord of a
  // circle around that tile, clipped to this frame's segment. A fast crossing
  // always gets a first bite. Each tile has its own 35 ms clock while in range.
  carve(from,to,start,dt) {
    const dx = to.x-from.x, dy = to.y-from.y
    const length2 = dx*dx+dy*dy, r = this.sawRadius
    const length = Math.sqrt(length2)
    this.speed = Math.min(80,length/Math.max(dt,.001))
    if (length) {
      this.direction = {x:dx/length,y:dy/length}
      this.fx.trail(from,to)
    }
    this.encounter.slice(this,from,to,r)
    let hits = 0
    for (const b of this.model.blocks) {
      if (!targetable(b)) continue
      const x = b.x-from.x, y = b.y-from.y
      if (x<Math.min(dx,0)-r || x>Math.max(dx,0)+r ||
          y<Math.min(dy,0)-r || y>Math.max(dy,0)+r) continue
      let enter = start, exit = start+dt
      if (length2) {
        const cross = x*dy-y*dx
        const chord2 = r*r*length2-cross*cross
        if (chord2<0) continue
        const dot = x*dx+y*dy, half = Math.sqrt(chord2)
        if (dot+half<0 || dot-half>length2) continue
        enter += Math.max(0,(dot-half)/length2)*dt
        exit = start+Math.min(1,(dot+half)/length2)*dt
      } else if (x*x+y*y>r*r) continue
      let bite = Math.max(enter,b.nextBite ?? 0)
      if (bite>exit+1e-9) continue
      if (length) this.fx.spray(b,this.direction,this.golden ? '#ffba34' : '#37ebff',this.speed)
      while (bite<=exit+1e-9 && b.hp>0) {
        this.hit(b,this.sawPower,null,'cut')
        bite += sawPeriod
        hits++
      }
      b.nextBite = bite
    }
    return hits
  }

  burst(free=false) {
    if (this.over || this.surge || (!free && (this.charge<1 || this.stagger>0))) return false
    const {blastRadius,blastPower,bombs} = this.stats
    const close = this.nearest(this.orb,blastRadius)
    if (!close && !free) {
      this.fx.text(this.orb.x,this.orb.y,'Move closer')
      return false
    }
    if (!free) this.charge = 0
    const {x,y} = close ? this.orb : this.nearest(this.orb,Infinity) || this.orb
    const origin = {x,y}
    this.explode(origin,blastRadius,blastPower,'#48faff',1.45+(blastRadius-3.4)*.6,'burst')
    this.sound.play('burst')
    for (let i=0;i<bombs;i++) {
      const a = i*2*Math.PI/bombs+Math.atan2(this.direction.y,this.direction.x)
      const x = origin.x+Math.cos(a)*(blastRadius+1.3)
      const y = origin.y+Math.sin(a)*(blastRadius+1.3)
      const target = this.nearest({x,y},3.5) || {x,y}
      const span = .25+i*.055
      this.bombs.push({origin,x:origin.x,y:origin.y,tx:target.x,ty:target.y,life:span,span})
    }
    return true
  }

  bounce(dt) {
    for (let i=this.bombs.length-1;i>=0;i--) {
      const b = this.bombs[i]
      b.life -= dt
      const f = Math.min(1,1-b.life/b.span)
      b.x = b.origin.x+(b.tx-b.origin.x)*f
      b.y = b.origin.y+(b.ty-b.origin.y)*f - Math.abs(Math.sin(f*Math.PI*2))*(2.6-1.5*f)
      if (b.life>1e-8) continue
      this.bombs.splice(i,1)
      this.explode({x:b.tx,y:b.ty},1.85+this.stats.bombs*.09,this.stats.blastPower,'#ff7691',.9,'burst')
      this.sound.play('bomb')
    }
  }

  explode(center,radius,damage,color,focus=0,source='blast') {
    const {fx} = this
    fx.impact(.92)
    fx.sparks(center.x,center.y,color,30,16)
    fx.wave(center.x,center.y,radius*1.25,color)
    for (const b of this.model.blocks) {
      if (b.hp<=0) continue
      const d = dist2(b,center)
      if (d<=radius*radius) this.hit(b,d<focus*focus ? damage*1.5 : damage,center,source)
    }
  }

  hit(b,damage,blast=null,source='cut') {
    if (!targetable(b)) return
    const {fx,stats} = this
    if (b.guard?.hp>0) {
      fx.beam(b,b.guard,'#99bdff',.105)
      b = b.guard
    }
    damage *= stats.relic
    if (stats.critChance>0 && source!=='fuse') {
      const roll = this.random()
      if (roll<stats.critChance) {
        const mega = roll<stats.megaChance
        damage *= mega ? 5 : stats.critDamage
        const color = mega ? '#ff2652' : '#ffdc4f'
        fx.sparks(b.x,b.y,color,mega ? 10 : 4,16)
        fx.impact(mega ? .86 : .42)
        if (this.elapsed>=(this.nextCrit || 0) || mega) {
          fx.text(b.x,b.y,mega ? 'MEGA!' : 'CRIT!',color,true,'crit')
          this.sound.play(mega ? 'mega' : 'crit')
          this.nextCrit = this.elapsed+.32
        }
      }
    }
    if (b.kind==='masonry' && source==='burst') damage *= 1.7
    if (b.armor && source==='burst') damage *= 3
    if (shielded(b)) damage *= .5
    const fresh = b.hp===b.maxHp
    b.hp = Math.max(0,b.hp-damage)
    b.flash = .042
    if (b.kind==='steel' || b.kind==='masonry') {
      if (b.kind==='steel') this.sound.play('metal')
      fx.sparks(b.x,b.y,'#cbdfff',b.kind==='steel' ? 4 : 2,12)
    }
    if (b.hp>0) {
      // Peel a chunk off a tough face on first contact. The darkened
      // remainder keeps its HP bar and still needs to be ground through.
      if (fresh && source==='cut') fx.rubble(b,this.speed ? this.direction : null,1)
      fx.sparks(b.x,b.y,b.color,2)
      if (!blast && this.elapsed >= (this.nextText || 0)) {
        fx.text(b.x,b.y,'-'+Number(damage.toFixed(1)))
        this.nextText = this.elapsed+.32
      }
      return
    }
    const vault = b.kind==='vault'
    this.destroyed++
    this.totalBreaks++ // A repaired brick can be broken again.
    if (this.siphon!==null && ++this.siphon===15) {
      this.siphon = 0
      this.time += .6
      fx.text(b.x,b.y,'+0.6s','#62ffc1',false,'time')
    }
    this.combo += vault ? 6 : 1
    this.bestCombo = Math.max(this.bestCombo,this.combo)
    this.comboTime = 1.55
    // Price the shard at destruction. Collection after fever expires cannot alter it.
    const payout = b.value*(this.golden ? 2 : 1)
    this.earned += payout
    const previousCharge = this.charge
    const gain = this.stats.recharge*(source==='burst' ? .22 : 1)/45
    // A giant blast and its bombs cannot fund an entire follow-up blast.
    const ceiling = source==='burst' ? Math.max(previousCharge,.5) : 1
    this.charge = Math.min(ceiling,this.charge+gain+1e-10)
    if (this.charge===1 && previousCharge<1) {
      fx.wave(this.orb.x,this.orb.y,this.sawRadius,'#33fffc',.32)
      this.sound.play('ready')
    }
    if (source!=='cut') this.sound.play('pop',this.combo,this.golden)
    fx.flash(b.x,b.y)
    if (vault || source!=='cut') fx.impact(vault ? .55 : .23)
    if (source==='well') fx.siphon(b,blast)
    else fx.rubble(b,source==='cut' && this.speed ? this.direction : null)
    fx.sparks(b.x,b.y,b.color,vault ? 24 : 4)
    fx.eject(b.x,b.y,vault ? 12 : 3,payout,vault || this.golden ? '#ffd336' : '#45edff',blast)
    if (!blast) fx.wave(b.x,b.y,.95,b.color,.15)
    if (vault) fx.text(b.x,b.y,'VAULT +'+Math.round(payout*this.stats.multiplier),'#ffda50',true)
    else if (this.combo%20===0) fx.text(b.x,b.y,'×'+this.combo+' COMBO','#ffcf56',true,'combo')
    if (b.kind==='core') this.events.push({type:'core',from:b,delay:.075})
    if (b.kind==='relay') {
      fx.text(b.x,b.y,'SHIELD DOWN','#67ffff',true)
      fx.wave(b.x,b.y,4.5,'#52ffff')
      this.sound.play('ready')
    }
    if (b.kind==='fuse' && !this.ignited.has(b.y)) {
      this.ignited.add(b.y)
      const line = this.model.fuses.find(line=>line[0].y===b.y)
      for (const cell of line) if (cell.hp>0) {
        this.events.push({type:'fuse',from:cell,delay:.032*Math.abs(cell.x-b.x)})
      }
    }
    if (source==='cut' && this.stats.chain) this.events.push({type:'bolt',from:b,delay:.05})
  }

  resolveEvents(dt) {
    // Never recurse through a whole structure in one frame.
    const pending = this.events
    if (!pending.length) return
    this.events = []
    for (const event of pending) {
      const {from} = event
      event.delay -= dt
      if (event.delay>1e-8) { this.events.push(event); continue }
      if (event.type==='core') {
        this.sound.play('core')
        this.fx.text(from.x,from.y,'CHAIN!','#ff78ac',true,'core')
        this.explode(from,3.1,this.model.stage===1 ? 8.5 : this.model.strength*1.1,from.color,1.5)
      } else if (event.type==='fuse') {
        this.fx.wave(from.x,from.y,1.7,'#ff4795',.22)
        this.hit(from,from.maxHp*2,from,'fuse')
        this.sound.play('fuse')
        for (const b of this.model.blocks) {
          if (b.hp>0 && b.x===from.x && Math.abs(b.y-from.y)===1) this.hit(b,this.model.strength*.54,from,'fuse')
        }
      } else {
        const group = event.count
          ? this.model.blocks.filter(targetable).sort((a,b)=>dist2(a,from)-dist2(b,from)).slice(0,event.count)
          : neighbors(this.model.blocks,from,this.stats.chain)
        for (const b of group) {
          this.fx.beam(from,b,'#ff61df',.14,true)
          this.hit(b,(6+this.stats.power)*this.stats.boltMultiplier,from,'bolt')
        }
      }
    }
  }

  positionDrones() {
    this.drones.forEach((d,i) => {
      const a = this.elapsed*2.7+i*2*Math.PI/this.drones.length
      d.x = this.orb.x + Math.cos(a)*(this.sawRadius+1.8)
      d.y = this.orb.y + Math.sin(a)*(this.sawRadius+1.8)
    })
  }
  abilities(dt) {
    const {stats,orb,fx} = this
    this.positionDrones()
    if (stats.drones && (this.droneTick-=dt)<=0) {
      this.droneTick += .142
      for (const d of this.drones) {
        const target = this.nearest(d,Infinity,true)
        if (target) {
          fx.beam(d,target,'#ff4980',.102)
          this.hit(target,1+stats.power*.57,null,'drone')
        }
      }
    }
    if (!stats.gravity) return
    if (!this.hole && this.elapsed>=this.nextHole) {
      const anchor = this.nearest(orb,6)
      if (!anchor) return
      this.hole = {x:anchor.x,y:anchor.y,life:1.24,tick:0}
      this.sound.play('gravity')
      this.nextHole = this.elapsed+stats.wellRate
    }
    if (this.hole) {
      const h = this.hole
      if ((h.tick-=dt)<=0) {
        h.tick += .16
        for (const b of this.model.blocks) {
          if (b.hp>0 && dist2(h,b)<stats.wellRadius**2) this.hit(b,1+stats.gravity*.8+stats.power*.45,h,'well')
        }
      }
      if ((h.life-=dt)<=0) {
        this.explode(h,stats.wellRadius+1,6+stats.gravity*3+stats.power,'#ff75ff')
        this.sound.play('core')
        this.hole = null
      }
    }
  }

  finish() {
    this.hole = null
    this.events.length = this.bombs.length = this.drones.length = 0
    if (!this.cleared) {
      this.sound.play('timeout')
      return
    }
    this.bonus = Math.round((80+this.model.stage*40)*this.stats.relic)
    this.sound.play('win')
    this.fx.impact(1.3)
    for (let i=0; i<9; i++) {
      const x = (i%3-1)*9, y = (Math.floor(i/3)+.5)*this.model.height/3
      const color = ['#ff6483','#ffdf60','#38fffb'][i%3]
      this.fx.sparks(x,y,color,38,21)
      this.fx.eject(x,y,6,0,color)
      this.fx.wave(x,y,6,color,.8)
    }
  }

  tick(dt) {
    if (this.surge) return
    if (!this.over) {
      dt = Math.min(this.time,dt)
      this.time -= dt
      if (this.time<1e-8) this.time = 0
      this.elapsed += dt
      if ((this.comboTime-=dt)<=0) this.combo = 0
      for (const b of this.model.blocks) if (b.flash>0) b.flash -= dt
      if (this.stagger>0) {
        this.stagger = Math.max(0,this.stagger-dt)
        if (this.stagger<1e-8) {
          this.stagger = 0
          if (this.afterStagger) Object.assign(this.orb,this.afterStagger)
          this.afterStagger = null
          this.resetMotion()
        }
      }
      this.encounter.update(this,dt)
      this.resolveEvents(dt)
      this.bounce(dt)
      this.abilities(dt)
      if (this.stagger>0) {
        this.fever = Math.max(0,this.fever-dt)
        this.resetMotion()
      } else this.cut(dt)
      this.encounter.transition(this)
      offer(this)
    }
    if (this.over && !this.finished) {
      this.finished = true
      this.finish()
    }
    this.fx.update(dt,this.orb,this.hole,this.stats.magnet,value => {
      this.collected += value
      this.sound.play('collect',this.combo,this.golden)
    })
  }
}
