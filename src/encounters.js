const tau = 2*Math.PI
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
const repairable = b => (b.kind==='brick' || b.kind==='steel') && !b.armor && b.hp<b.maxHp
export const phaseNames = ['','Fortified','Enraged','Core meltdown']

// Enemy bots and swarms are independent of the monument's completion count.
export class Encounter {
  constructor(model) {
    this.model = model
    this.phase = model.stage===5 ? 1 : 0
    this.bots = []
    this.rings = []
    this.nextRepair = 2.6
    this.nextSwarm = 1.55
    this.nextRing = 3.9
    this.serial = 0
  }

  transition(g) {
    if (!this.phase || g.cleared) return
    const fraction = g.left/this.model.blocks.length
    const next = fraction<=.33 ? 3 : fraction<=.66 ? 2 : 1
    if (next<=this.phase) return
    this.phase = next
    if (next===2) {
      this.nextSwarm = this.nextRepair = g.elapsed
      this.nextRing = g.elapsed+.85
    } else {
      // Release every interlock at once. Phase 3 cannot retreat on a repair.
      for (const b of this.model.blocks) {
        b.sealed = false
        if (b.kind==='core') b.guard = null
        if (b.kind==='core' || b.kind==='fuse') {
          b.shields = []
          b.hp = Math.min(b.hp,g.stats.power*2)
          g.fx.flash(b.x,b.y)
        }
      }
      this.bots = this.bots.filter(b=>b.kind!=='repair')
    }
    g.fx.wave(0,this.model.height/2,18,next===2 ? '#ff4773' : '#ffae3e',.7)
    g.fx.text(0,9,phaseNames[next].toUpperCase(),'#ffe694',true)
    g.sound.play('phase')
  }

  warn(g) {
    const {x,y} = g.orb
    this.rings.push({x,y,r:4.2,life:1.35})
    g.sound.play('warning')
  }

  spawnRepair() {
    const candidates = this.model.blocks.filter(repairable)
    if (!candidates.length) return
    const target = candidates[(this.serial++*37)%candidates.length]
    this.bots.push({kind:'repair',x:0,y:this.model.height*.46,target,age:0,pulse:1.45,repairs:0})
  }

  spawnSwarm() {
    const n = Math.min(6,3+Math.floor(this.model.tier/3))
    for (let i=0;i<n;i++) this.bots.push({kind:'minion',angle:tau*i/n,age:0,x:0,y:0})
  }

  repair(g,bot) {
    const target = this.model.blocks.filter(repairable).sort((a,b)=>distance(a,bot)-distance(b,bot))[0]
    if (!target) return
    if (!target.hp) g.destroyed--
    target.hp = Math.min(target.maxHp,target.hp+target.maxHp*.65)
    target.flash = .12
    bot.target = target
    bot.repairs++
    g.fx.beam(bot,target,'#58ffab',.24)
    g.fx.wave(target.x,target.y,1.45,'#5cff9a',.28)
    g.fx.text(target.x,target.y,'REPAIR','#7eff95',false,'repair')
  }

  slice(g,from,to,r) {
    const dx = to.x-from.x, dy = to.y-from.y, len = dx*dx+dy*dy
    for (let i=this.bots.length-1;i>=0;i--) {
      const bot = this.bots[i]
      const t = len ? Math.max(0,Math.min(1,((bot.x-from.x)*dx+(bot.y-from.y)*dy)/len)) : 0
      if (Math.hypot(bot.x-from.x-t*dx,bot.y-from.y-t*dy)>r+.7) continue
      this.bots.splice(i,1)
      const repair = bot.kind==='repair'
      const color = repair ? '#6eff99' : '#ff70c1'
      const value = (repair ? 15 : 9)*(g.golden ? 2 : 1)
      g.earned += value
      g.combo += repair ? 3 : 5
      g.bestCombo = Math.max(g.bestCombo,g.combo)
      g.comboTime = 1.55
      g.fx.eject(bot.x,bot.y,8,value,color)
      g.fx.sparks(bot.x,bot.y,color,20,14)
      g.fx.text(bot.x,bot.y,'+'+Math.round(value*g.stats.multiplier),color,true)
      g.fx.impact(.42)
      g.sound.play('bot')
      if (!repair) g.events.push({type:'bolt',from:bot,delay:.03,count:3+g.stats.chain})
    }
  }

  update(g,dt) {
    const {stage,mods,width,height,tier} = this.model
    if (stage===1 || g.cleared) return
    this.transition(g)
    const fast = Math.min(1.6,1+tier*.025)
    if ((stage===2 || this.phase===2 || mods.includes('REGEN')) && g.elapsed>=this.nextRepair) {
      this.spawnRepair()
      this.nextRepair = g.elapsed+4.4/fast
    }
    if ((stage===4 || this.phase>=2 || mods.includes('SWARM')) && g.elapsed>=this.nextSwarm) {
      this.spawnSwarm()
      this.nextSwarm = g.elapsed+6.8/fast
    }
    for (const b of this.bots) {
      b.age += dt
      if (b.kind==='minion') {
        const a = b.angle+b.age*1.38
        const radius = .43+.09*Math.sin(b.age*3)
        b.x = Math.cos(a)*width*radius
        b.y = (.5+Math.sin(a)*radius*.89)*height
      } else {
        const f = 1-Math.exp(-dt*3.5)
        b.x += (b.target.x+1.8*Math.cos(3*b.age)-b.x)*f
        b.y += (b.target.y+1.8*Math.sin(3*b.age)-b.y)*f
        if ((b.pulse-=dt)<=0) {
          b.pulse += .85
          this.repair(g,b)
        }
      }
    }
    this.bots = this.bots.filter(b=>b.age<6 && !(b.repairs>=5))
    for (const ring of this.rings) {
      ring.life -= dt
      if (ring.life>1e-8) continue
      const caught = distance(g.orb,ring)<=ring.r
      g.fx.wave(ring.x,ring.y,ring.r,'#ff244e',.32)
      g.fx.sparks(ring.x,ring.y,'#ff4161',24,12)
      if (caught) {
        g.stagger = .45
        g.time = Math.max(0,g.time-1.2)
        g.combo = g.comboTime = 0
        g.fx.text(ring.x,ring.y,'-1.2s','#ff464e',true)
        g.fx.impact(1.1)
        g.sound.play('hurt')
      } else {
        g.fx.text(ring.x,ring.y,'DODGE','#5effcc')
        g.sound.play('ready')
      }
    }
    this.rings = this.rings.filter(r=>r.life>1e-8)
    if ((stage===3 || stage===4 || this.phase>=2 || tier) && g.elapsed>=this.nextRing) {
      this.warn(g)
      this.nextRing = g.elapsed+(stage===3 ? 5.6 : 4.35)/fast
    }
  }
}
