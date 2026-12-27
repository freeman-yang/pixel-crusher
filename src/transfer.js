import { exportCode, importCode } from './save.js'
import { stageTitle } from './structures.js'

const $ = id => document.getElementById(id)

export function showRecords(save) {
  const list = $('recordList')
  list.replaceChildren()
  const stages = Object.keys(save.bestPercent)
  if (!stages.length) list.textContent = 'Complete a run to set your first record.'
  for (const stage of stages) {
    const row = document.createElement('div')
    const time = save.bestTime[stage]
    row.textContent = stage+' · '+stageTitle(+stage)+' · '+save.bestPercent[stage]+'%'+(time ? ' · '+time.toFixed(2)+'s' : '')
    list.append(row)
  }
}

export function setupTransfer(read,replace) {
  const dialog = $('transfer'), code = $('code'), action = $('apply'), feedback = $('feedback')
  let exporting, pending
  function open(mode) {
    exporting = mode==='export'
    pending = null
    feedback.textContent = ''
    code.readOnly = exporting
    code.value = exporting ? exportCode(read()) : ''
    $('transferTitle').textContent = exporting ? 'Export Save Code' : 'Import Save Code'
    $('transferHint').textContent = exporting
      ? 'Copy your saved progress. The current attempt is not included.'
      : 'Paste a code to preview it before replacing your local progress.'
    action.textContent = exporting ? 'Copy code' : 'Preview'
    dialog.showModal()
    code.focus()
    if (exporting) code.select()
  }
  $('export').onclick = () => open('export')
  $('import').onclick = () => open('import')
  $('closeTransfer').onclick = () => dialog.close()
  code.oninput = () => {
    pending = null
    feedback.textContent = ''
    action.textContent = 'Preview'
  }
  action.onclick = async () => {
    if (exporting) {
      code.focus()
      code.select()
      try {
        await navigator.clipboard.writeText(code.value)
        feedback.textContent = 'Code copied ✓'
      } catch {
        feedback.textContent = 'Code selected. Use your device’s Copy command.'
      }
    } else if (!pending) {
      try {
        pending = importCode(code.value)
        feedback.textContent = 'Stage '+pending.stage+' of '+pending.maxUnlockedStage+' unlocked · ★ '+pending.stars+' · '+pending.bank+' shards · '+pending.runs+
          ' runs. Replacing this save also ends any paused run.'
        action.textContent = 'Replace save'
      } catch (error) {
        feedback.textContent = error.message
      }
    } else {
      const backup = pending
      pending = null
      dialog.close()
      replace(backup)
    }
  }
}
