# Web-exposed Screen Profiler
The Web-exposed Screen Profiler visualizes web-exposed screen information to show you what your screen and browser window looks like to a website.

![](https://media.publit.io/file/snokagit/exposed-screen.gif)


[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/W7W1FDHVR)

## Features
This page is a teaching demo. It reads screen and window sizes and shows what a site could guess from them. It does not read a user agent string.

- A diagram of your screen, available area, browser window, and viewport, with a live cursor marker.
- Extended display detection from the current display origin. Firefox reports it through `screen.left` and `screen.top`. Chromium reports it through `availLeft` and `availTop`.
- OS prediction from the pixels reserved for the taskbar, dock, or menu bar. Currently Windows 10, Windows 11, and macOS. Resizing or moving that bar usually breaks the match.
- A virtual machine guess from window size and the WebGL renderer.

Try resizing your window, moving it to a different screen, zooming in or out, opening dev tools, changing the size of your taskbar or menu bar, and turning the bookmark bar on and off. Take a screenshot of it with a bot or online screenshot tool and see if it gets detected as a VM.

## Limitations
Desktop windows only. Phones and tablets do not expose the same screen and available area properties, so these readings do not apply there.

OS matches need exact reserved pixel counts. A resized taskbar or a moved dock usually breaks the match. That miss still tells a fingerprinting script something, because the measured reserve, panel position, and display layout stay distinctive.

Display placement is an estimate when the browser exposes no usable display origin.

## Development

Vanilla TypeScript + Vite, Biome, Vitest, Playwright. See `ARCHITECTURE.md`.

```sh
npm ci
npm run dev        # dev server
npm run check      # Biome lint + format
npm run typecheck  # tsc --noEmit
npm run test       # unit tests
npm run build      # typecheck + production build to dist/
npm run preview    # serve dist/ on port 8901
npm run size       # gzip bundle budget (40 KB)
npm run test:e2e   # Playwright smoke on the built page
```

The built site also includes `firefox-debug.html`, a raw capture page for checking screen and window values across browsers.

## Additional Credits:
[Phosphor Icons](https://phosphoricons.com/) (MIT, inlined SVG, no webfont)
