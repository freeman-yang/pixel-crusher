// All sounds share a small noise buffer and one limiter. No context before input.
const pentatonic = [0, 2, 4, 7, 9]
function pitch(step,golden) {
  return (golden ? 330 : 220) * 2**(Math.floor(step/5)+pentatonic[step%5]/12)
}
export class Synth {
  constructor(muted) {
    this.muted = muted
    this.last = {}
  }

  unlock() {
    if (this.muted) return
    try {
      if (!this.ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) return
        const ctx = this.ctx = new Audio()
        this.master = ctx.createGain()
        this.master.gain.value = .52
        this.master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
        this.noise = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.38),ctx.sampleRate)
        const samples = this.noise.getChannelData(0)
        for (let i=0; i<samples.length; i++) samples[i] = Math.random()*2-1
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch { this.ctx = null }
  }

  setMuted(muted) {
    this.muted = muted
    if (!muted) this.unlock()
    if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : .52,this.ctx.currentTime,.01)
  }

  tone(type,freq,end,length,gain,delay=0) {
    const ctx = this.ctx, start = ctx.currentTime+delay
    const env = ctx.createGain()
    env.gain.setValueAtTime(.0001,start)
    env.gain.exponentialRampToValueAtTime(gain,start+.004)
    env.gain.exponentialRampToValueAtTime(.0001,start+length)
    env.connect(this.master)
    const noise = type === 'noise'
    const source = noise ? ctx.createBufferSource() : ctx.createOscillator()
    const node = noise ? ctx.createBiquadFilter() : source
    if (noise) {
      source.buffer = this.noise
      node.type = 'highpass'
      source.connect(node)
    } else source.type = type
    node.frequency.setValueAtTime(freq,start)
    node.frequency.exponentialRampToValueAtTime(end,start+length)
    node.connect(env)
    source.start(start)
    source.stop(start+length)
  }

  // Schedule each rip on the audio clock, including the gaps between
  // successive pops from a single video frame. Bound the queue to 90 ms.
  carve(combo,golden,hits) {
    const now = this.ctx.currentTime
    if (now-(this.last.carve ?? -1)>.055) {
      this.tone('triangle',220+Math.min(hits,8)*12,62,.105,.26)
      this.tone('noise',900,7800,.082,.135)
      this.tone('sine',golden ? 1880 : 1230,335,.064,.08)
      this.last.carve = now
    }
    if (!this.popAt || this.popAt<now-.22) this.step = Math.floor(Math.max(0,combo-hits)/5)%5
    this.popAt = Math.max(now,this.popAt || 0)
    for (let i=0;i<hits && this.popAt<now+.09;i++) {
      const delay = this.popAt-now
      const f = pitch(this.step,golden)
      this.tone('triangle',f*1.85,f,.072,.21,delay)
      this.tone('noise',2400,7100,.036,.098,delay)
      if (golden) this.tone('sine',f*1.5,f*2,.108,.066,delay+.006)
      this.step = (this.step+1)%12
      this.popAt += golden ? .014 : .018
    }
  }

  play(sound,combo=0,golden=false,hits=1) {
    if (!this.ctx || this.muted) return
    const now = this.ctx.currentTime
    if (sound==='carve') return this.carve(combo,golden,hits)
    const cooldown = sound==='collect' ? .083 : sound==='grind' || sound==='metal' ? .064 : .033
    if (now - (this.last[sound] ?? -1) < cooldown) return
    this.last[sound] = now
    const step = Math.floor(combo/3)%15
    const note = pitch(step,golden)
    switch(sound) {
      case 'warning':
        this.tone('triangle',390,680,.23,.21)
        this.tone('triangle',500,850,.19,.18,.16)
        break
      case 'hurt':
        this.tone('sawtooth',165,36,.38,.21)
        this.tone('noise',580,2500,.19,.17)
        break
      case 'phase':
        this.tone('sawtooth',58,103,.56,.18)
        this.tone('triangle',74,42,.61,.55,.12)
        break
      case 'mega':
      case 'crit':
        this.tone('sine',1100,1720,.13,.1)
        this.tone('triangle',680,820,.16,.13,.021)
        if (sound==='mega') this.tone('sine',224,52,.19,.4)
        break
      case 'bot':
      case 'surge':
        this.tone('triangle',495,660,.12,.15)
        this.tone('sine',740,990,.21,.16,.052)
        if (sound==='surge') this.tone('sine',990,1320,.38,.22,.11)
        break
      case 'grind':
        this.tone('sawtooth',golden ? 208 : 147,79,.081,.06)
        this.tone('noise',1250,4100,.072,.09)
        this.tone('triangle',540+Math.min(hits,8)*20,245,.042,.074,.025)
        break
      case 'fever':
        for (const [i,f] of [330,494,660,988,1320].entries()) {
          this.tone('triangle',f*.82,f,.36,.29,i*.065)
        }
        break
      case 'bomb':
        this.tone('sine',225,43,.24,.54)
        this.tone('noise',530,7200,.19,.23)
        break
      case 'fuse':
        this.tone('sawtooth',570,120,.078,.075)
        this.tone('noise',2800,8500,.075,.15)
        break
      case 'pop':
        this.tone('triangle',note*1.6,note,.1,.29)
        this.tone('noise',2700,7200,.07,.13)
        break
      case 'core':
      case 'burst':
        this.tone('sine',sound === 'core' ? 163 : 250,33,.43,.92)
        this.tone('triangle',91,37,.33,.45)
        this.tone('noise',460,5900,.35,.35)
        this.tone('noise',1100,6800,.15,.21,.08)
        break
      case 'metal':
        for (const f of [1160,1738,2870]) this.tone('sine',f,f*.98,.17,.084)
        break
      case 'collect':
        this.tone('sine',note*2,note*2,.12,.068)
        this.tone('sine',note*3,note*3,.14,.035,.017)
        break
      case 'gravity':
        this.tone('sawtooth',47,380,.82,.09)
        break
      case 'ready':
        this.tone('sine',660,880,.12,.15)
        this.tone('sine',1320,1320,.22,.13,.074)
        break
      case 'timeout':
        this.tone('triangle',420,380,.18,.27)
        this.tone('triangle',330,220,.28,.27,.14)
        break
      case 'win':
      case 'buy':
      case 'start':
        for (const [i,f] of [440,554,659,880,1108,1318].slice(0,sound==='win'?6:3).entries()) {
          this.tone('triangle',f,f,.34,.3,i*(sound==='win'?.09:.05))
        }
        break
    }
  }
}
