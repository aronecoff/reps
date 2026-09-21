// Generates every Reps logo asset from one parameterized SVG design.
// Re-run after editing the design: npm run icons
// Outputs:
//   public/icon.svg                 — canonical mark (favicon / source of truth)
//   public/mark.svg                 — the glyph alone, no field
//   public/pwa-192.png, pwa-512.png — manifest icons (rounded corners, alpha)
//   public/maskable-512.png         — manifest maskable (full-bleed, safe zone)
//   public/apple-touch-icon.png     — 180px, full-bleed opaque (iOS masks it)
//   desktop/Reps.iconset/*          — macOS Dock app, for iconutil
//   ../reps-ios/Reps/Assets.xcassets/AppIcon.appiconset/AppIcon.png
//                                   — 1024 full-bleed opaque (Xcode rejects alpha)
import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// ---- The design, one place ---------------------------------------------------
// A ring broken into five segments — a set, counted. Sage for the reps done,
// Paper for the one still owed. Five because Tally's mark is a group of five
// strokes: same counting idea, one turn apart, so the two apps read as siblings
// on the home screen. Deliberately segmented rather than a smooth arc, which
// would just be another activity ring.
const INK = '#0C0414'
const PAPER = '#F4EFE4'
const SAGE = '#8FA083'
const SEGMENTS = 5
const DONE = 4
const GAP = 0.085 // radians of dark between segments

const C = 300
const pt = (r, a) => [(C + r * Math.cos(a)).toFixed(2), (C + r * Math.sin(a)).toFixed(2)]

/** One uniform-thickness annular segment. */
function seg(a0, a1, rOut, rIn, fill) {
  const lg = a1 - a0 > Math.PI ? 1 : 0
  const [x1, y1] = pt(rOut, a0)
  const [x2, y2] = pt(rOut, a1)
  const [x3, y3] = pt(rIn, a1)
  const [x4, y4] = pt(rIn, a0)
  return `<path d="M${x1} ${y1}A${rOut} ${rOut} 0 ${lg} 1 ${x2} ${y2}L${x3} ${y3}A${rIn} ${rIn} 0 ${lg} 0 ${x4} ${y4}Z" fill="${fill}"/>`
}

function glyph(scale = 1) {
  const rOut = 200 * scale
  const rIn = 140 * scale
  const step = (Math.PI * 2) / SEGMENTS
  let out = ''
  for (let i = 0; i < SEGMENTS; i++) {
    const a = -Math.PI / 2 + i * step
    out += seg(a + GAP / 2, a + step - GAP / 2, rOut, rIn, i < DONE ? SAGE : PAPER)
  }
  return out
}

function svg({ rounded = true, scale = 1 } = {}) {
  const s = 600
  const rx = rounded ? 132 : 0
  return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <!-- A barely-there lift so the field is not a flat black hole on a home
         screen. Below the threshold where it reads as a gradient. -->
    <radialGradient id="lift" cx="0.5" cy="0.32" r="0.9">
      <stop offset="0" stop-color="${PAPER}" stop-opacity="0.055"/>
      <stop offset="1" stop-color="${PAPER}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${s}" height="${s}" rx="${rx}" fill="${INK}"/>
  <rect width="${s}" height="${s}" rx="${rx}" fill="url(#lift)"/>
  ${glyph(scale)}
</svg>
`
}

const rounded = svg({ rounded: true })
const fullBleed = svg({ rounded: false })
const maskable = svg({ rounded: false, scale: 0.82 })

const pub = join(root, 'public')
await writeFile(join(pub, 'icon.svg'), rounded)
await writeFile(
  join(pub, 'mark.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">${glyph()}</svg>\n`,
)

const render = (code, size) => sharp(Buffer.from(code), { density: 384 }).resize(size, size)

async function png(code, size, out, opaque = false) {
  const p = render(code, size)
  await (opaque ? p.removeAlpha() : p).png().toFile(out)
  console.log('  •', out.replace(root + '/', ''), `${size}x${size}`)
}

// Web / PWA icons
await png(rounded, 192, join(pub, 'pwa-192.png'))
await png(rounded, 512, join(pub, 'pwa-512.png'))
await png(maskable, 512, join(pub, 'maskable-512.png'))
await png(fullBleed, 180, join(pub, 'apple-touch-icon.png'), true)

// iOS app icon — full-bleed, no alpha (Xcode rejects transparency here)
await png(
  fullBleed,
  1024,
  join(root, '..', 'reps-ios', 'Reps', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon.png'),
  true,
)

// macOS .iconset — the sizes iconutil expects, incl. @2x retina variants
const iconset = join(root, 'desktop', 'Reps.iconset')
await mkdir(iconset, { recursive: true })
for (const s of [16, 32, 64, 128, 256, 512]) {
  await png(rounded, s, join(iconset, `icon_${s}x${s}.png`))
  await png(rounded, s * 2, join(iconset, `icon_${s}x${s}@2x.png`))
}

console.log('Icons generated. Run: iconutil -c icns desktop/Reps.iconset -o desktop/Reps.icns')
