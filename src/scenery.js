// A deterministic, low-resolution skyline. Only repainted on resize or stage change.
function rng(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0
    return (seed >>> 0) / 4294967296
  }
}

export function scenery(canvas, view, stage) {
  const {w, h, dpr, base, unit} = view
  const c = canvas.getContext('2d')
  const rand = rng(1729 + stage)
  const p = Math.max(2, Math.round(Math.min(w / 350, h / 215)))
  const horizon = base - unit * 1.2
  const sky = c.createLinearGradient(0, 0, 0, horizon)
  for (const [at, color] of [[0,'#0b0f19'],[.3,'#10142b'],[.59,'#211d48'],[.81,'#4d2964'],[1,'#9a467e']]) {
    sky.addColorStop(at, color)
  }
  c.setTransform(dpr,0,0,dpr,0,0)
  c.fillStyle = sky
  c.fillRect(0,0,w,h)
  const rect = (x,y,a,b,color) => {
    c.fillStyle = color
    c.fillRect(Math.round(x), Math.round(y), Math.ceil(a), Math.ceil(b))
  }
  function halo(x,y,r,color) {
    const grad = c.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,color)
    grad.addColorStop(1,'#00000000')
    rect(x-r,y-r,r*2,r*2,grad)
  }
  halo(w/2, horizon*.63, horizon*.65,'#2259855c')
  const grid = Math.max(27, Math.round(h / 17))
  for (let x = w / 2 % grid; x < w; x += grid) rect(x,0,1,horizon,'#7e8fe013')
  for (let y = horizon; y > 0; y -= grid) rect(0,y,w,1,'#7e8fe013')
  for (let i = 0; i < w*horizon / 2900; i++) {
    const x = rand()*w, y = rand()*horizon, size = rand() > .83 ? 2 : 1
    rect(x,y,size,size,rand() > .6 ? '#86b5ffe0' : '#aca8ff88')
    if (i % 15 === 0) {
      rect(x-2,y,6,1,'#e3bfff')
      rect(x,y-3,1,7,'#e3bfff')
      halo(x,y,11,'#cc94ff5a')
    }
  }
  // Striped pixel sun and horizontal cloud banks.
  const portrait = w < h
  const sunX = w * (portrait ? .844 : .786)
  const sunY = horizon * (portrait ? .371 : .484)
  const R = Math.max(6, Math.floor(Math.min(w*.063, horizon*.117)/p))
  halo(sunX,sunY,R*p*2.55,'#ff518b6e')
  const sun = c.createLinearGradient(0,sunY-R*p,0,sunY+R*p)
  sun.addColorStop(0,'#ffb172')
  sun.addColorStop(.44,'#ff6b83')
  sun.addColorStop(1,'#e2379e')
  for (let y = -R; y < R; y++) {
    const r = Math.round(Math.sqrt(R*R - (y+.5)**2))
    if (y > -R*.2 && (y+R)%Math.max(3,Math.floor(R/4))===0) continue
    rect(sunX-r*p,sunY+y*p,r*2*p,p,sun)
  }
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(rand()*w/p), y = Math.floor((.32+rand()*.45)*horizon/p)
    const over = x*p > w*.67 && Math.abs(y*p - sunY) < R*p
    if (over && y*p < sunY + .3*R*p) continue
    const size = 3 + Math.floor(rand()*9)
    for (let j = 0; j < 7; j++) {
      const length = Math.floor(rand()*size*3 + 3), offset = Math.floor(rand()*size*3)
      rect((x+offset)*p,(y-Math.floor(j/2))*p,length*p,p*(1+Math.floor(rand()*2)),over?'#54245498':'#9355c426')
    }
  }
  for (const [x,y] of [[.15,.42],[.63,.28],[.905,.37]]) {
    for (let j = 0; j < 17; j++) {
      c.globalAlpha = (1-j/17)**2 * .8
      rect(w*x+j*p,horizon*y-Math.floor(j*.45)*p,p,p,'#9eafff')
    }
  }
  c.globalAlpha = 1
  // Low serrated ranges with a second, closer ridgeline.
  for (let layer = 0; layer < 2; layer++) {
    let offset = 0
    for (let x = 0; x < w; x+=p) {
      offset = offset*.94 + (rand()-.5)*p*1.8
      const t = x/w
      const peak = .17*Math.abs(2*t-1) + .037*Math.sin(37*t+layer) + .03*Math.sin(74*t)
      const y = Math.floor((horizon*(.81+layer*.06-peak) + offset)/p)*p
      rect(x,y,p,horizon-y,layer ? '#25204b':'#422860')
      if (!layer) rect(x,y,p,p*2,'#66387b')
    }
  }
  // Windows sit on a pixel grid. The towers frame the target, leaving the middle quiet.
  for (let layer = 0; layer < 3; layer++) {
    const color = ['#262150','#171735','#0d1025'][layer]
    for (let x = -2; x < w;) {
      const span = 3 + Math.floor(rand()*(5+layer*3))
      const edge = Math.abs(x/w - .5) * 2
      const size = Math.floor(horizon * (.025+(.05 + rand()*.24) * edge) / p)
      const y = Math.floor(horizon/p)-size
      rect(x,y*p,span*p,size*p+p,color)
      if (rand() < .5) rect(x+p,(y-2)*p,(span-2)*p,2*p,color)
      if (rand() < .25) {
        const a = 2+Math.floor(rand()*10)
        rect(x+p*2,(y-a)*p,p,a*p,color)
        rect(x+p*2,(y-a)*p,p,p,'#ff568d')
        halo(x+p*2,(y-a)*p,3*p,'#fa348b88')
      }
      const light = ['#ed5a9c','#24cde8','#8071ff','#fc9364'][Math.floor(rand()*4)]
      if (rand() < .18) rect(x+p*2,(y+2)*p,p,Math.floor(size*.56)*p,light)
      for (let j = 2; j < size; j+=2) for (let k = 1; k < span - 1; k+=2) {
        if (rand() < .26) rect(x+k*p,(y+j)*p,p,p,light+(layer===2?'99':'66'))
      }
      x += p*(span+Math.floor(rand()*2))
    }
  }
  const floor = c.createLinearGradient(0,horizon,0,h)
  floor.addColorStop(0,'#241d47')
  floor.addColorStop(.32,'#141531')
  floor.addColorStop(1,'#080c19')
  rect(0,horizon,w,h-horizon,floor)
  halo(w/2,base,unit*19,'#1f9ff630')
  c.strokeStyle = '#7963de48'
  c.lineWidth = 1
  c.beginPath()
  for (let i = -40; i <= 40; i++) {
    c.moveTo(w/2 + i*grid*.46,horizon)
    c.lineTo(w/2 + i*grid*2.9,h)
  }
  for (let i = 0; i < 13; i++) {
    const y = horizon + (h - horizon) * (i/12)**2.5
    c.moveTo(0,y)
    c.lineTo(w,y)
  }
  c.stroke()
  const shade = c.createLinearGradient(0,horizon,0,h)
  shade.addColorStop(0,'#090b1c33')
  shade.addColorStop(1,'#080c19e8')
  rect(0,horizon,w,h-horizon,shade)
  // Floating foundation with a cyan underlight.
  const mid = w/2, half = view.plinth
  halo(mid,base,half,'#3dc2fc26')
  for (let i = 0; i < 5; i++) {
    const width = half - Math.abs(1-i)*unit*.85
    rect(mid-width,base+i*p,width*2,p,['#658bcd','#243463','#171c42','#122043','#1578a7'][i])
    if (i === 2) for (let j = -4; j <= 4; j++) rect(mid+j*.2*width-unit*.55,base+2*p,unit*1.1,p,'#27cfea')
  }
  rect(mid-half,base,half*2,2,'#65f6ff')
  rect(mid-half*.68,base+5*p,half*1.36,2,'#28dfff')
}
