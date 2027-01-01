function fixSrt(srt) {
  return srt.replace(/(\d\d:\d\d:\d\d)[,.](\d+)/g, (_, $1, $2) => {
    let ms = $2.slice(0, 3)
    if ($2.length === 1) {
      ms = `${$2}00`
    }
    if ($2.length === 2) {
      ms = `${$2}0`
    }
    return `${$1},${ms}`
  })
}

export function srtToVtt(srtText) {
  return 'WEBVTT \r\n\r\n'.concat(
    fixSrt(srtText)
      .replace(/\{\\([ibu])\}/g, '</$1>')
      .replace(/\{\\([ibu])1\}/g, '<$1>')
      .replace(/\{([ibu])\}/g, '<$1>')
      .replace(/\{\/([ibu])\}/g, '</$1>')
      .replace(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2')
      .replace(/\{[\s\S]*?\}/g, '')
      .concat('\r\n\r\n'),
  )
}

export function vttToBlob(vttText) {
  return URL.createObjectURL(
    new Blob([vttText], {
      type: 'text/vtt',
    }),
  )
}

export function assToVtt(ass) {
  const reAss = new RegExp(
    'Dialogue:\\s*(?:Marked=)?-?\\d+\\s*,'
    + '\\s*(\\d+:\\d+:\\d+.\\d{1,3}),'
    + '\\s*(\\d+:\\d+:\\d+.\\d{1,3}),'
    + '([^,]*),'
    + '([^,]*),'
    + '(?:[^,]*,){4}'
    + '([\\s\\S]*)$',
    'i',
  )

  function fixTime(time = '') {
    return time
      .split(/[:.]/)
      .map((item, index, arr) => {
        if (index === arr.length - 1) {
          if (item.length === 1) {
            return `.${item}00`
          }

          if (item.length === 2) {
            return `.${item}0`
          }
        }
        else if (item.length === 1) {
          return (index === 0 ? '0' : ':0') + item
        }

        return index === 0 ? item : index === arr.length - 1 ? `.${item}` : `:${item}`
      })
      .join('')
  }

  function removeTags(text) {
    let drawing = false
    return text.replace(/\{([^}]*)\}|[^{]+/g, (part, tags) => {
      if (tags === undefined)
        return drawing ? '' : part
      // {\p1} starts a vector drawing, {\p0} ends it
      const modes = tags.match(/\\p\d/g)
      if (modes)
        drawing = modes.pop() !== '\\p0'
      return ''
    })
  }

  return (
    `WEBVTT`
    + `\n`
    + `\n${
      ass
        .split(/\r?\n/)
        .map((line) => {
          const m = line.match(reAss)
          if (!m)
            return null
          return {
            start: fixTime(m[1].trim()),
            end: fixTime(m[2].trim()),
            text: removeTags(m[5])
              .replace(/\\[nh]/g, ' ')
              .replace(/(\\N)/g, '\n')
              .split(/\r?\n/)
              .map(item => item.trim())
              // An empty line would end the cue
              .filter(Boolean)
              .join('\n'),
          }
        })
        .filter(line => line)
        .map((line, index) => {
          if (line) {
            return `${index + 1}\n` + `${line.start} --> ${line.end}` + `\n` + `${line.text}`
          }
          return ''
        })
        .filter(line => line.trim())
        .join('\n\n')}`
  )
}
