import { CONFIG } from './config.js'
import { stageTitle } from './structures.js'
import { track } from './telemetry.js'

export function shareText(report,stars=0) {
  const {stage,pct,seconds,combo,earned} = report
  const name = 'Stage '+String(stage).padStart(2,'0')+' '+stageTitle(stage)
  const result = pct===100 ? '100% CLEARED in '+seconds.toFixed(1)+'s!' : pct+'% Demolished'
  return [
    '💥 PIXEL CRUSHER — '+name+': '+result,
    '⚡ Max Combo: ×'+combo+' | 💎 +'+earned+' Shards'+(stars ? ' | ★'+stars+' Ascended' : ''),
    'Play free: '+CONFIG.liveUrl
  ].join('\n')
}

export function feedbackUrl(save,width=window.innerWidth,height=window.innerHeight) {
  const url = new URL(CONFIG.feedbackUrl)
  url.searchParams.set('title','[Feedback] PIXEL CRUSHER')
  url.searchParams.set('body',[
    'What happened, or what would you change?', '', '',
    'Steps to reproduce (for bugs)', '', '',
    'Game details', 'Stage: '+save.stage+' · '+stageTitle(save.stage),
    'Runs: '+save.runs, 'Stars: '+save.stars,
    'Best: '+(save.bestPercent[save.stage] || 0)+'%', 'Viewport: '+width+'×'+height
  ].join('\n'))
  return url.href
}

export async function shareResult(text,nav=navigator) {
  track('share_click')
  const mobile = nav.maxTouchPoints>0 || globalThis.matchMedia?.('(pointer: coarse)').matches
  if (nav.share && (mobile || !nav.clipboard?.writeText)) {
    try {
      await nav.share({text})
      return 'shared'
    } catch (error) {
      // Cancelling the share sheet should never replace the clipboard.
      if (error?.name==='AbortError') return 'cancelled'
    }
  }
  try {
    await nav.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'manual'
  }
}
