import { shielded } from './structures.js'
import { scenery } from './scenery.js'

const surfaces = {
  ivory: ['#ffffff','#fff1c7','#be8473'],
  eye: ['#fffeae','#ff5b18','#d21041'],
  red: ['#ff6752','#ef334b','#8a1745'],
  wood: ['#f44445','#b92040','#5a123a'],
  trim: ['#ffce69','#ff5645','#991c42'],
  tile: ['#3175a3','#244784','#15295b'],
  teal: ['#59fff1','#13b9c6','#135677'],
  edge: ['#a5fff7','#21e9e2','#0c7994'],
  steel: ['#97a2db','#576591','#2c345b'],
  plate: ['#b8caff','#788ac4','#414d8c'],
  stone: ['#a493d9','#7863af','#443a80'],
  obsidian: ['#61699b','#343968','#212145'],
  dark: ['#552353','#321d45','#230f34'],
  purple: ['#c289ff','#9352df','#502b9e'],
  pink: ['#ff9bc1','#ff357c','#9c1554'],
  glass: ['#b7ffff','#37dbfa','#137dc6'],
  window: ['#ff7d32','#ffbc3a','#b32729'],
  lantern: ['#ffeb75','#ff4c23','#dc1243'],
  gold: ['#fff57e','#ffb924','#c96a14'],
  core: ['#fff5da','#ff2474','#8a123a'],
  plasma: ['#ffff9a','#ff881e','#b33913'],
  vault: ['#fff79b','#ffcb2c','#c56a0b']
}

function sprite(skin) {
  const image = document.createElement('canvas')
  image.width = image.height = 16
  const c = image.getContext('2d')
  const r = (x,y,w,h,color) => {
    c.fillStyle = color
    c.fillRect(x,y,w,h)
  }
  const [hi,face,lo] = surfaces[skin]
  r(0,0,16,16,'#130f2b')
  r(0,0,15,15,lo)
  r(0,0,13,12,face)
  r(0,0,15,2,hi)
  r(0,2,2,8,hi)
  switch (skin) {
    case 'eye':
      r(0,0,16,16,face)
      r(1,3,13,10,hi)
      r(3,5,10,6,'#ffffff')
      break
    case 'window':
      r(1,1,13,13,hi)
      r(2,3,11,9,face)
      r(3,3,9,4,'#ffed87')
      r(6,0,2,15,lo)
      r(0,7,15,2,lo)
      break
    case 'red':
      r(0,0,15,15,face)
      r(0,0,3,15,hi)
      r(11,0,4,15,lo)
      r(3,0,8,2,'#d52a40')
      break
    case 'tile':
    case 'teal':
    case 'edge':
      r(0,2,15,5,face)
      r(0,0,15,3,hi)
      r(0,9,15,2,lo)
      r(2,3,3,7,hi)
      r(5,5,2,6,lo)
      r(0,13,16,2,skin === 'edge' ? '#ff5153' : '#162450')
      break
    case 'vault':
      r(2,2,12,12,hi)
      r(3,3,10,10,lo)
      r(4,4,8,8,face)
      r(6,5,4,4,'#8a400c')
      r(7,8,2,3,'#8a400c')
      break
    case 'lantern':
      c.clearRect(0,0,16,16)
      r(7,0,2,16,'#ffab26')
      r(4,1,8,13,lo)
      r(2,3,12,9,face)
      r(5,3,6,9,'#ff9c21')
      r(6,3,4,8,hi)
      r(5,13,6,2,'#ffd339')
      break
    case 'steel':
    case 'plate':
    case 'obsidian':
      r(2,3,2,2,lo)
      r(10,9,2,2,lo)
      r(4,12,8,1,hi)
      break
    case 'core':
    case 'plasma':
      r(1,1,14,14,lo)
      r(3,3,10,10,face)
      r(5,5,6,6,hi)
      break
    case 'glass':
      r(4,2,8,3,'#8ffffc')
      r(1,10,12,2,lo)
      break
  }
  return image
}

const tau = 2*Math.PI
function ring(c,x,y,r,color,width,start = 0,end = tau) {
  c.beginPath()
  c.arc(x,y,r,start,end)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function disc(c,x,y,r,color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fill()
}
export function glow(c,x,y,r,color) {
  const g = c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle = g
  c.fillRect(x-r,y-r,2*r,2*r)
}

export function layout(w,h,top,bottom,model,dpr,compact=false) {
  const space = bottom - top
  const unit = Math.min((compact ? w*.49 : w)/(model.width+4),space/model.height, w*.052)
  const base = top + (space + unit*model.height)*.5
  const plinth = Math.min((model.width*.5 + 2)*unit,w*.478)
  return { w,h,dpr,unit,base,plinth,x:w*.5,y:base-unit*model.height }
}

export class Renderer {
  constructor(scene, field) {
    this.scene = scene
    this.field = field
    this.ctx = field.getContext('2d')
    this.sprites = Object.fromEntries(Object.keys(surfaces).map(k => [k,sprite(k)]))
  }

  resize(view, model) {
    this.view = view
    for (const canvas of [this.scene,this.field]) {
      canvas.width = Math.round(view.w*view.dpr)
      canvas.height = Math.round(view.h*view.dpr)
    }
    scenery(this.scene,view,model.stage)
    this.ctx.imageSmoothingEnabled = false
  }

  coords(x,y) {
    const v = this.view
    return {x:(x-v.x)/v.unit, y:(y-v.y)/v.unit}
  }

  draw(game,t,ready,shake) {
    const {dpr,unit,x,y,w,h} = this.view
    const c = this.ctx
    const u = unit * dpr
    const jolt = () => shake ? game.fx.shake*(Math.random()-.5) : 0
    c.resetTransform()
    c.clearRect(0,0,this.field.width,this.field.height)
    // Align tile edges to physical pixels to keep seams crisp at any zoom.
    const ox = Math.round(dpr*x + u*jolt()), oy = Math.round(dpr*y + u*jolt())
    for (const b of game.model.blocks) {
      if (b.hp <= 0) continue
      const left = ox + Math.round((b.x-.5)*u), right = ox + Math.round((b.x+.5)*u)
      const top = oy + Math.round((b.y-.5)*u), bottom = oy + Math.round((b.y+.5)*u)
      c.drawImage(this.sprites[b.sealed ? 'obsidian' : b.skin],left,top,right-left,bottom-top)
      if (b.hp < b.maxHp) {
        c.fillStyle = '#090a275c'
        c.fillRect(left,top,right-left,bottom-top)
        c.fillStyle = '#060818'
        c.fillRect(left,top,u,Math.max(2,.18*u))
        c.fillStyle = b.hp < b.maxHp*.5 ? '#ff8159' : '#71ffff'
        c.fillRect(left,top,u*b.hp/b.maxHp,Math.max(1,.12*u))
        c.fillStyle = '#200e31'
        c.fillRect(left+u*.45,top+u*.38,u*.12,u*.27)
        c.fillRect(left+u*.33,top+u*.6,u*.12,u*.2)
      }
      if (b.flash > 0) {
        c.globalAlpha = Math.min(.8,b.flash*16)
        c.fillStyle = '#ffffff'
        c.fillRect(left,top,right-left,bottom-top)
        c.globalAlpha = 1
      }
    }
    c.setTransform(u,0,0,u,ox,oy)
    this.defenses(c,game.model,t)
    c.globalCompositeOperation = 'lighter'
    for (const b of game.model.blocks) {
      if (b.hp <= 0) continue
      const pulse = Math.sin(t*4+b.y*.3)
      if (b.sealed) continue
      if (b.skin==='eye') {
        const phase = game.encounter.phase
        glow(c,b.x,b.y,2.1+.55*Math.sin(t*(3+phase*2)),phase>=2 ? '#ff0949fe' : '#ff3a03e0')
      } else if (b.kind === 'core') {
        glow(c,b.x,b.y,2.45+pulse*.45,b.color+'cd')
        c.save()
        c.translate(b.x,b.y)
        c.rotate(Math.PI/4)
        c.strokeStyle = '#fffadb'
        c.lineWidth = .12
        c.strokeRect(-.41,-.41,.82,.82)
        c.restore()
      } else if (b.kind === 'vault') {
        glow(c,b.x,b.y,1.5,b.color+'62')
        if (pulse > .6) {
          c.fillStyle = '#fffdd8'
          c.fillRect(b.x+.3,b.y-.6,.09,.44)
          c.fillRect(b.x+.13,b.y-.42,.44,.09)
        }
      } else if (b.skin === 'lantern' || b.skin === 'window' && b.x%2 === 0) {
        glow(c,b.x,b.y,1.65,'#ff651c47')
      } else if (b.skin === 'edge' && b.x%2===0) glow(c,b.x,b.y,1.9,'#00ddff42')
      if (game.left<=10) {
        const size = .71+.1*Math.cos(t*5)
        c.strokeStyle = '#ffe185'
        c.lineWidth = .085
        c.strokeRect(b.x-size,b.y-size,2*size,2*size)
      }
    }
    // Suspended flecks keep the idle scene alive.
    for (let i = 1; i < 43; i++) {
      const a = Math.sin(i*83+t*1.7)
      const px = (Math.sin(i*779)*.5*w)/unit + .45*a
      const py = game.model.height - ((i*91.4+t*(i%5+2)*.24) % (h*.65/unit))
      c.globalAlpha = .5 + .45*a
      c.fillStyle = i%2 ? '#58edff' : '#ff9468'
      c.fillRect(px,py,.18,.18)
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    if (game.hole) {
      const {x,y,life} = game.hole
      const r = 1.45*Math.min(1,life*8)
      glow(c,x,y,r*3,'#dd47ff')
      disc(c,x,y,r,'#09001a')
      ring(c,x,y,r,'#ffaeff',.17)
      for (let i=0;i<3;i++) ring(c,x,y,r+.32+i*.43,'#dfa7ff',.12,t*8+i*2,t*8+i*2+2)
    }
    for (const bomb of game.bombs) {
      glow(c,bomb.x,bomb.y,1.3,'#ff6c1e')
      disc(c,bomb.x,bomb.y,.5,'#ff4477')
      disc(c,bomb.x,bomb.y,.27,'#fff6aa')
      ring(c,bomb.x,bomb.y,.51,'#ffea73',.085)
    }
    game.fx.ribbon(c,game.golden ? '#ff9e00' : '#14bfff',game.sawRadius*1.23)
    game.fx.draw(c)
    for (const d of game.drones) {
      glow(c,d.x,d.y,1.6,'#ff386c')
      c.fillStyle = '#211735'
      c.fillRect(d.x-.65,d.y-.32,1.3,.64)
      c.fillStyle = '#ffa7dc'
      c.fillRect(d.x-.39,d.y-.44,.78,.36)
      c.fillStyle = '#ff4488'
      c.fillRect(d.x-.77,d.y-.15,.39,.47)
      c.fillRect(d.x+.38,d.y-.15,.39,.47)
      c.fillStyle = '#fff'
      c.fillRect(d.x-.18,d.y-.11,.36,.36)
    }
    if (!game.cleared) drawOrb(c,game.orb,t,game.sawRadius,game.stats.form,game.golden,
      game.golden ? game.fever/game.feverSpan : game.heat,ready)
    if (!game.over) drawEncounter(c,game,t)
    game.fx.drawLabels(c,unit)
    c.resetTransform()
  }


  defenses(c,model,t) {
    if (model.stage===1) return
    c.save()
    for (const b of model.blocks) {
      if (b.hp<=0) continue
      const {x,y} = b
      if (shielded(b)) {
        c.fillStyle = '#20deff55'
        c.fillRect(x-.5,y-.5,1,1)
      }
      if (b.armor) {
        c.fillStyle = '#ffbe5a'
        c.fillRect(x+(x>0 ? .22 : -.5),y-.5,.25,1)
        c.fillStyle = '#e3eeff'
        c.fillRect(x-.26,y-.12,.46,.24)
      }
      if (b.sealed) {
        c.fillStyle = '#151830'
        c.fillRect(x-.35,y-.31,.7,.62)
        c.fillStyle = '#ffb947'
        if (b.kind==='core') {
          c.fillRect(x-.24,y-.08,.48,.31)
          c.strokeStyle = '#ffb947'
          c.lineWidth = .08
          c.strokeRect(x-.12,y-.27,.24,.27)
        } else c.fillRect(x-.23,y-.05,.46,.1)
        continue
      }
      if (b.guard?.hp>0) {
        c.lineWidth = .13
        c.strokeStyle = '#ffba4c'
        c.strokeRect(x-.56,y-.56,1.12,1.12)
        c.fillStyle = '#394261'
        c.fillRect(x-.6,y-.25,1.18,.5)
        c.fillStyle = '#ffdf89'
        c.fillRect(x-.18,y-.18,.36,.36)
      }
      if (b.kind==='fuse') {
        c.fillStyle = '#660b55'
        c.fillRect(x-.5,y-.34,1,.68)
        c.fillStyle = '#ffacc8'
        c.fillRect(x-.5,y-.12,1,.24)
        const pulse = Math.cos(x*.9-t*8)
        c.fillStyle = pulse>.3 ? '#ffffff' : '#ff397c'
        c.fillRect(x-.17,y-.28,.34,.56)
        if (pulse>.5) glow(c,x,y,1.3,'#ff428d99')
      }
    }
    for (const b of model.relays) {
      if (b.hp<=0) continue
      ring(c,b.x,b.y,4.5,'#79ffff80',.075)
      ring(c,b.x,b.y,4.5,'#afffff',.09,t*2,t*2+1)
      glow(c,b.x,b.y,2,'#1eefff')
      c.save()
      c.translate(b.x,b.y)
      c.rotate(Math.PI/4)
      const size = .57+.06*Math.sin(t*6)
      c.fillStyle = '#024d84'
      c.fillRect(-size,-size,2*size,2*size)
      c.lineWidth = .14
      c.strokeStyle = '#aaffff'
      c.strokeRect(-size,-size,2*size,2*size)
      c.fillStyle = '#2bfffc'
      c.fillRect(-.27,-.27,.54,.54)
      c.restore()
    }
    c.restore()
  }
}

// One drawing for the field and the shop. The rim and each tooth tip
// trace the collision circle at r. Only the light bloom spills outside it.
export function drawOrb(c,orb,t,r,form,golden=false,meter=0,ready=false) {
  const edge = golden ? '#ffe85e' : form===3 ? '#ff9762' : '#52ffff'
  const accent = golden ? '#ff8100' : ['#049dff','#514bff','#a350ff','#ff2161'][form]
  const speed = ready ? 2.3 : golden ? 11 : 6+form*.55
  const teeth = 10+form*2
  const step = tau/teeth
  c.save()
  c.translate(orb.x,orb.y+(ready ? .23*Math.sin(t*1.9) : 0))
  glow(c,0,0,1.6*r,accent+(golden ? 'ff' : 'ac'))
  disc(c,0,0,r,'#0414367a')
  ring(c,0,0,r,edge,.064)
  ring(c,0,0,r*.8,accent,.18)
  c.save()
  c.rotate(t*speed)
  // Swept teeth with a dark gulley and bright leading edge.
  for (let i=0;i<teeth;i++) {
    c.rotate(step)
    c.beginPath()
    c.moveTo(.57*r,0)
    c.quadraticCurveTo(.86*r,-.42*step*r,r,0)
    c.lineTo(.71*r,.23*step*r)
    c.lineTo(.59*r,.5*step*r)
    c.closePath()
    c.fillStyle = i%2 ? edge : '#fffef2'
    c.fill()
    c.beginPath()
    c.moveTo(.75*r,.19*step*r)
    c.lineTo(r,0)
    c.lineTo(.76*r,.02*step*r)
    c.fillStyle = accent
    c.fill()
  }
  c.restore()
  ring(c,0,0,r*.61,'#07132e',.116)
  ring(c,0,0,r*.59,edge,.064)
  if (form===1 && !golden) {
    for (let i=0;i<3;i++) {
      const a = i*tau/3-t*5
      ring(c,0,0,r*.5,'#b6a6ff',.11,a,a+1.38)
    }
  }
  if (form>=2 || golden) {
    ring(c,0,0,r*.48,accent,.1)
    for (let i=0;i<4;i++) {
      const a = i*tau/4-t*4
      ring(c,0,0,r*.48,'#fffdf0',.088,a,a+.88)
      disc(c,r*.48*Math.cos(a),r*.48*Math.sin(a),.09,edge)
    }
  }
  if (form===3 || golden) {
    c.save()
    c.rotate(-t*2)
    for (let i=0;i<8;i++) {
      c.rotate(tau/8)
      const tip = (.59+.08*Math.cos(t*11+i*Math.PI))*r
      c.beginPath()
      c.moveTo(.2*r,-.09*r)
      c.lineTo(tip,0)
      c.lineTo(.2*r,.09*r)
      c.fillStyle = i%2 ? edge : '#fff3be'
      c.fill()
    }
    c.restore()
  }
  const hub = Math.min(r*.34,.82)
  glow(c,0,0,hub*2.5,accent)
  disc(c,0,0,hub*1.35,'#091435')
  ring(c,0,0,hub*1.28,accent,.07)
  disc(c,0,0,hub,edge)
  glow(c,0,0,hub*1.2,'#ffffff')
  disc(c,0,0,.58*hub,'#ffffff')
  if (meter) {
    const a = -tau/4, end = a+tau*meter
    ring(c,0,0,r+.19,'#271433',.2,a,end)
    ring(c,0,0,r+.19,golden ? '#fff8cc' : '#ffbd27',.116,a,end)
  }
  c.restore()
}

// Draw warnings over the debris so a dense swipe never hides a detonation.
const machines = {
  repair: ['.gg...gg.','gddgggddg','..gwwwg..','gggwgwggg','ggwwwwwgg','..gwgwg..','.adwwwda.','.a.....a.'],
  minion:['r.......r','pr.....rp','prrrrrrrp','.rdddddr.','.rdwdwdr.','..rpppr..','..w.w.w..']
}
const ink = {d:'#15122d',g:'#2df988',w:'#fffdeb',a:'#ffc03d',p:'#d543ff',r:'#ff396d'}
function drawEncounter(c,g,t) {
  for (const b of g.encounter.bots) {
    const repair = b.kind==='repair'
    const color = repair ? '#28ff8e' : '#ff3274'
    const frame = machines[b.kind], unit = .285
    c.save()
    c.translate(b.x,b.y)
    glow(c,0,0,2.3,color+'ac')
    disc(c,0,0,1.28,'#090e23e0')
    ring(c,0,0,1.33,color,.07)
    for (let i=0;i<3;i++) {
      c.fillStyle = i%2 ? color : '#ffd471'
      c.fillRect((i-1)*.52-.09,1.2,.18,.28+.21*Math.sin(21*t+i))
    }
    for (const [y,row] of frame.entries()) for (let x=0;x<row.length;x++) {
      if (row[x]==='.') continue
      c.fillStyle = ink[row[x]]
      c.fillRect((x-4.5)*unit,(y-frame.length*.5)*unit,unit+.02,unit+.02)
    }
    c.restore()
  }
  for (const {x,y,r,life} of g.encounter.rings) {
    const f = 1-life/1.35
    const color = life<.36 ? '#ffce69' : '#ff375e'
    disc(c,x,y,r,life<.36 ? '#ff173c76' : '#ff194235')
    ring(c,x,y,r,'#410d21',.33)
    ring(c,x,y,r,color,.15)
    ring(c,x,y,r*f,'#ff254e',.26)
    ring(c,x,y,r*f,'#ffc0a4',.08)
    for (let i=0;i<12;i++) {
      const a = i*tau/12+t
      ring(c,x,y,r+.28,color,.16,a,a+.24)
    }
    disc(c,x,y,.83,'#450815')
    c.fillStyle = '#fff4db'
    c.fillRect(x-.14,y-.51,.28,.66)
    c.fillRect(x-.14,y+.32,.28,.25)
  }
  if (g.stagger>0) {
    glow(c,g.orb.x,g.orb.y,g.sawRadius*1.8,'#ff1f47cf')
    ring(c,g.orb.x,g.orb.y,g.sawRadius,'#ff2347',.28)
  }
}
