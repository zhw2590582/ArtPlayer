import screenfull from '../libs/screenfull'
import { addClass, def, get, removeClass } from '../utils'

export default function fullscreenMix(art) {
  const {
    i18n,
    notice,
    template: { $video, $player },
  } = art

  const nativeScreenfull = (art) => {
    screenfull.on('change', () => {
      art.emit('fullscreen', screenfull.isFullscreen)

      if (screenfull.isFullscreen) {
        art.state = 'fullscreen'
        addClass($player, 'art-fullscreen')
      }
      else {
        removeClass($player, 'art-fullscreen')
      }

      art.emit('resize')
    })

    screenfull.on('error', (event) => {
      art.emit('fullscreenError', event)
    })

    def(art, 'fullscreen', {
      get() {
        return screenfull.isFullscreen
      },
      async set(value) {
        if (value) {
          // Leave the other states first: leaving fullscreenWeb moves the
          // player back into its container, which would exit the fullscreen
          // if it were done after the request.
          art.state = 'fullscreen'
          await screenfull.request($player)
        }
        else {
          await screenfull.exit()
        }
      },
    })
  }

  const webkitScreenfull = (art) => {
    art.on('document:webkitfullscreenchange', () => {
      art.emit('fullscreen', art.fullscreen)
      art.emit('resize')
    })

    def(art, 'fullscreen', {
      get() {
        return document.fullscreenElement === $video
      },
      set(value) {
        if (value) {
          art.state = 'fullscreen'
          $video.webkitEnterFullscreen()
        }
        else {
          $video.webkitExitFullscreen()
        }
      },
    })
  }

  art.once('video:loadedmetadata', () => {
    if (screenfull.isEnabled) {
      nativeScreenfull(art)
    }
    else if ($video.webkitSupportsFullscreen) {
      webkitScreenfull(art)
    }
    else {
      def(art, 'fullscreen', {
        get() {
          return false
        },
        set() {
          notice.show = i18n.get('Fullscreen Not Supported')
        },
      })
    }

    // Asynchronous setting
    def(art, 'fullscreen', get(art, 'fullscreen'))
  })
}
