// Original seven-row arcade face. Each byte is a row of ink, left to right.
const glyphs = {
  A:'3e63637f636363', B:'7e63637e63637e', C:'3f60606060603f', D:'7c66636363667c',
  E:'7f60607e60607f', F:'7f60607e606060', G:'3f60606763633f', H:'6363637f636363',
  I:'1f06060606061f', J:'0f03030303633e', K:'63666c786c6663', L:'6060606060607f',
  M:'63777f6b636363', N:'63737b6f676363', O:'3e63636363633e', P:'7e63637e606060',
  Q:'3e6363636b663d', R:'7e63637e6c6663', S:'3f60603e03037e', T:'7e181818181818',
  U:'6363636363633e', V:'6363636363361c', W:'6363636b7f7763', X:'6363361c366363',
  Y:'6363361c0c0c0c', Z:'7f03060c18307f',
  0:'3e63636763633e', 1:'0c1c3c0c0c0c3f', 2:'3e63030e38607f', 3:'7e03031e03037e',
  4:'060e1e36667f06', 5:'7f60607e03037e', 6:'3e60607e63633e', 7:'7f6303060c1818',
  8:'3e63633e63633e', 9:'3e63633f03033e', '.':'00000000000303', '%':'6163060c183163',
  '×':'0000331e0c1e33','+':'000c0c3f0c0c00','-':'0000003f000000', '!':'03030303030003'
}
const widths = { ' ': 4, '.': 2, '!': 2, '×': 6, '+': 6, '-': 6, I: 5 }
export function lettering(element, text) {
  const str = String(text).toUpperCase()
  if (element.dataset.ink === str) return
  let offset = 0, path = ''
  for (const ch of str) {
    const width = widths[ch] || 7
    const bytes = glyphs[ch]
    if (bytes) for (let y = 0; y < 7; y++) {
      const bits = parseInt(bytes.slice(2 * y, 2 * y + 2), 16)
      for (let x = 0; x < width; x++) {
        if (!(bits & (1 << x))) continue
        let length = 1
        while (bits & (1 << (x + length))) length++
        path += 'M' + (offset + width - x - length) + ' ' + y + 'h' + length + 'v1h-' + length + 'z'
        x += length - 1
      }
    }
    offset += width + 1
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 ' + (offset - 1) + ' 7')
  svg.setAttribute('fill', 'currentColor')
  svg.setAttribute('aria-hidden', 'true')
  const ink = document.createElementNS(svg.namespaceURI, 'path')
  ink.setAttribute('d', path)
  svg.append(ink)
  element.replaceChildren(svg)
  element.setAttribute('aria-label', str)
  element.dataset.ink = str
}
