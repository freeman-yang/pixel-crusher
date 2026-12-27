const tau = 2 * Math.PI
const rand = (low,high) => low + Math.random() * (high-low)

// All particle positions and velocities are in tiles and tiles/second.
// Only the bright shards carry value. The short-lived chips are cosmetic.
export class Particles {
  path = []
  flashes = []
  shards = []
  chips = []
  rings = []
  rays = []
  labels = []
  shake = 0

  impact(force) {
    this.shake = Math.min(1.3,Math.max(this.shake,force))
  }
  flash(x,y) {
    this.flashes.push({x,y,life:.058})
  }
  wave(x,y,r,color,life=.43) {
    this.rings.push({x,y,r,color,life,span:life})
  }
  trail(from,to) {
    if (!this.path.length) this.path.push({...from,life:.16})
    this.path.push({...to,life:.19})
    if (this.path.length>36) this.path.shift()
  }
  beam(from,to,color,life=.075,bolt=false) {
    if (this.rays.length<240) this.rays.push({x:from.x,y:from.y,tx:to.x,ty:to.y,color,life,span:life,bolt})
  }
  spray(b,dir,color,speed) {
    for (let i=0;i<3 && this.chips.length<320;i++) {
      const v = rand(7,16)+Math.min(15,speed*.5), spread = rand(-9,9)
      this.chips.push({x:b.x,y:b.y,vx:dir.x*v-dir.y*spread,vy:dir.y*v+dir.x*spread,
        size:rand(.055,.145),life:rand(.09,.25),color:i%2 ? color : '#fffadf',streak:true})
    }
  }
  rubble(b,dir,count=2) {
    for (let i=0;i<count && this.chips.length<560;i++) {
      const speed = rand(11,19), side = (i===0 ? -1 : 1)*rand(6,13)
      const vx = dir ? dir.x*speed-dir.y*side : rand(-12,12)
      const vy = dir ? dir.y*speed+dir.x*side-4 : rand(-15,-6)
      this.chips.push({x:b.x,y:b.y,vx,vy,
        size:rand(.38,.79),life:rand(.28,.59),color:b.color,angle:rand(0,tau),spin:rand(-16,16)})
    }
  }
  siphon(b,hole) {
    const dx = b.x-hole.x, dy = b.y-hole.y
    const span = .29
    this.chips.push({x:b.x,y:b.y,vx:0,vy:0,sink:hole,r:Math.hypot(dx,dy),
      angle:Math.atan2(dy,dx),spin:9,color:b.color,size:.86,life:span,span})
  }
  text(x,y,text,color='#ffffff',big=false,group=null) {
    // A big pass can jump several combo thresholds on the same frame.
    if (group) this.labels = this.labels.filter(p=>p.group!==group)
    if (!big && this.labels.length>=2) return
    // Stack rewards above the impact, clear of the orb and adjacent labels.
    y -= big ? 2.1 : 1.5
    for (let line=0;line<3;line++) {
      if (!this.labels.some(p => Math.abs(x-p.x)<9 && Math.abs(y-p.y)<1.55)) break
      if (!big) return
      y -= 1.55
    }
    this.labels.push({x:x+rand(-.5,.5),y,text,color,big,group,life:big ? .82 : .44})
  }
  sparks(x,y,color,count,speed=9) {
    for (let i=0;i<count && this.chips.length<460;i++) {
      const angle = rand(0,tau), v = rand(.35,1.3)*speed
      this.chips.push({x,y,vx:Math.cos(angle)*v,vy:Math.sin(angle)*v-3,
        size:rand(.09,.38),life:rand(.13,.51),color:i%3 ? color : '#fffbd6'})
    }
  }
  eject(x,y,count,value,color='#54faff',blast=null) {
    const dx = x - (blast?.x ?? x), dy = y - (blast?.y ?? y)
    for (let i=0;i<count;i++) {
      const a = rand(0,tau), v = rand(6,14)
      this.shards.push({x,y,vx:Math.cos(a)*v+dx*3,vy:Math.sin(a)*v-6+dy*3,
        age:0,delay:rand(.14,.34),value:i===0 ? value : 0,color})
    }
  }
  update(dt,orb,hole,magnet,collect) {
    this.shake = Math.max(0,this.shake-4.5*dt)
    for (let i=this.shards.length-1; i>=0; i--) {
      const s = this.shards[i]
      s.age += dt
      const dest = hole || orb, dx = dest.x-s.x, dy = dest.y-s.y
      const d = Math.hypot(dx,dy)
      if (s.age < s.delay/magnet && !hole) {
        s.vy += 27*dt
        s.vx *= 1-1.8*dt
      } else {
        // A tangential component bends the return path into a spiral.
        const pull = (hole ? 19 : 10*magnet) * Math.min(1,dt*17)
        s.vx = s.vx*Math.exp(-dt*20) + (dx-dy*.31)*pull
        s.vy = s.vy*Math.exp(-dt*20) + (dy+dx*.31)*pull
        if (d < .8 || s.age > 1.55) {
          if (s.value) collect(s.value)
          this.shards.splice(i,1)
          continue
        }
      }
      s.x += s.vx*dt
      s.y += s.vy*dt
    }
    for (const group of [this.chips,this.rays,this.rings,this.labels,this.flashes,this.path]) {
      for (let i=group.length-1;i>=0;i--) {
        const p = group[i]
        p.life -= dt
        if (p.life<=0) { group.splice(i,1); continue }
        if (group === this.chips) {
          if (p.sink) {
            p.angle += dt*p.spin
            const r = p.r*p.life/p.span
            p.x = p.sink.x+r*Math.cos(p.angle)
            p.y = p.sink.y+r*Math.sin(p.angle)
            p.size = .86*p.life/p.span
            continue
          }
          if (hole) {
            p.vx += (hole.x-p.x)*dt*52
            p.vy += (hole.y-p.y)*dt*52
          }
          if (p.spin) p.angle += p.spin*dt
          p.vy += 30*dt
          p.x += p.vx*dt
          p.y += p.vy*dt
        } else if (group === this.labels) p.y -= dt*3.1
      }
    }
  }

  ribbon(c,color,width) {
    const path = this.path
    if (path.length<2) return
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'round'
    for (const [scale,opacity,ink] of [[2.3,.16,color],[1,.7,color],[.36,.92,'#fff']]) {
      c.strokeStyle = ink
      for (let i=1;i<path.length;i++) {
        const a = path[i-1], b = path[i]
        const f = (i/(path.length-1))**.7 * b.life/.19
        c.globalAlpha = opacity*f
        c.lineWidth = width*scale*f
        c.beginPath()
        c.moveTo(a.x,a.y)
        c.lineTo(b.x,b.y)
        c.stroke()
      }
    }
    c.restore()
  }

  draw(c) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.fillStyle = '#ffffff'
    for (const p of this.flashes) {
      c.globalAlpha = p.life*16
      c.fillRect(p.x-.5,p.y-.5,1,1)
    }
    c.lineCap = 'round'
    for (const b of this.rays) {
      const fade = b.life/b.span
      const dx = b.tx-b.x, dy = b.ty-b.y
      c.beginPath()
      c.moveTo(b.x,b.y)
      if (b.bolt) {
        c.lineTo(b.x+dx*.28-dy*.23,b.y+dy*.28+dx*.23)
        c.lineTo(b.x+dx*.55+dy*.15,b.y+dy*.55-dx*.15)
        c.lineTo(b.x+dx*.77-dy*.1,b.y+dy*.77+dx*.1)
      }
      c.lineTo(b.tx,b.ty)
      const width = (b.bolt ? .32 : .23)*Math.sqrt(fade)
      c.strokeStyle = b.color
      if (b.bolt) {
        c.globalAlpha = fade*.26
        c.lineWidth = width*2.75
        c.stroke()
      }
      c.globalAlpha = fade
      c.lineWidth = width
      c.stroke()
      c.lineWidth = width*.38
      c.strokeStyle = '#fff'
      c.stroke()
    }
    for (const p of this.chips) {
      c.globalAlpha = Math.min(1,p.life*4)
      c.fillStyle = p.color
      if (p.spin) {
        c.save()
        c.globalCompositeOperation = 'source-over'
        c.translate(p.x,p.y)
        c.rotate(p.angle)
        c.fillRect(-p.size/2,-p.size/2,p.size,p.size)
        c.fillStyle = '#ffffff99'
        c.fillRect(-p.size/2,-p.size/2,p.size,.08)
        c.fillStyle = '#00053688'
        c.fillRect(-p.size/2,p.size*.17,p.size,p.size*.33)
        c.restore()
      } else if (p.streak) {
        c.strokeStyle = p.color
        c.beginPath()
        c.moveTo(p.x,p.y)
        c.lineTo(p.x-p.vx*.038,p.y-p.vy*.038)
        c.lineWidth = p.size
        c.stroke()
      } else c.fillRect(p.x,p.y,p.size,p.size)
    }
    for (const p of this.shards) {
      c.fillStyle = p.color
      c.globalAlpha = .33
      c.fillRect(p.x-.32,p.y-.32,.64,.64)
      c.strokeStyle = p.color
      c.beginPath()
      c.moveTo(p.x,p.y)
      c.lineTo(p.x-p.vx*.027,p.y-p.vy*.027)
      c.lineWidth = .16
      c.stroke()
      c.globalAlpha = 1
      c.fillRect(p.x-.17,p.y-.17,.34,.34)
      c.fillStyle = '#fff'
      c.fillRect(p.x-.08,p.y-.08,.16,.16)
    }
    for (const r of this.rings) {
      const f = r.life/r.span
      c.globalAlpha = f
      c.beginPath()
      c.arc(r.x,r.y,r.r*(1-f*f),0,tau)
      c.lineWidth = .42*f
      c.strokeStyle = r.color
      c.stroke()
      c.globalAlpha = f*.22
      c.fillStyle = r.color
      c.fill()
    }
    c.restore()
  }

  drawLabels(c,unit) {
    c.save()
    c.textAlign = 'center'
    for (const p of this.labels) {
      c.globalAlpha = Math.min(1,p.life*4)
      c.save()
      c.translate(p.x,p.y)
      c.scale(1/unit,1/unit)
      c.font = '900 ' + Math.round(Math.max(12,unit)*(p.big ? 1.3 : .9)) + 'px monospace'
      c.lineWidth = 3
      c.strokeStyle = '#0e142c'
      c.strokeText(p.text,0,0)
      c.fillStyle = p.color
      c.fillText(p.text,0,0)
      c.restore()
    }
    c.restore()
  }
}
