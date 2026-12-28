import * as THREE from 'three'
import type { ArtSource, ProceduralArtId } from '../types/shelf'

// ============================================================================
// 100% Original Procedural 1024×1024 Graphic Artworks (Zero Copyright / Zero AI Faces)
// Cached as data URLs for UI thumbnails and HTMLCanvasElements for instant WebGL textures.
// ============================================================================

const canvasCache = new Map<ProceduralArtId, HTMLCanvasElement>()
const thumbCache = new Map<ProceduralArtId, string>()

function drawStar4(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2
    const r = i % 2 === 0 ? outerR : innerR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function drawStar8(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): void {
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const angle = (i * Math.PI) / 8 - Math.PI / 2
    const r = i % 2 === 0 ? outerR : innerR
    const x = cx + Math.cos(angle) * r
    const y = cy + Math.sin(angle) * r
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

// 1. Celestial Geometry Emblem (星辰几何徽章)
function paintCelestialEmblem(ctx: CanvasRenderingContext2D, S: number): void {
  const cx = S / 2
  const cy = S / 2

  // Deep lapis midnight enamel radial field
  const bg = ctx.createRadialGradient(cx, cy * 0.78, S * 0.05, cx, cy, S * 0.58)
  bg.addColorStop(0, '#27386b')
  bg.addColorStop(0.55, '#121b38')
  bg.addColorStop(1, '#090d1c')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, S, S)

  // Subtle sunburst geometric rays
  ctx.save()
  ctx.translate(cx, cy)
  for (let i = 0; i < 48; i++) {
    ctx.rotate((Math.PI * 2) / 48)
    ctx.fillStyle = i % 2 === 0 ? 'rgba(246, 212, 138, 0.055)' : 'rgba(130, 215, 255, 0.025)'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(-9, -S * 0.52)
    ctx.lineTo(9, -S * 0.52)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()

  // Outer brass astrolabe rings & degree ticks
  const goldGrad = ctx.createLinearGradient(0, 0, S, S)
  goldGrad.addColorStop(0, '#fff2c7')
  goldGrad.addColorStop(0.5, '#e8bc66')
  goldGrad.addColorStop(1, '#b98332')

  ctx.strokeStyle = goldGrad
  ctx.lineWidth = 4.5
  ctx.beginPath()
  ctx.arc(cx, cy, S * 0.42, 0, Math.PI * 2)
  ctx.stroke()

  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(248, 224, 166, 0.52)'
  ctx.beginPath()
  ctx.arc(cx, cy, S * 0.375, 0, Math.PI * 2)
  ctx.stroke()

  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const r0 = i % 6 === 0 ? S * 0.378 : S * 0.398
    const r1 = S * 0.417
    ctx.strokeStyle = i % 6 === 0 ? '#f6d88d' : 'rgba(246, 216, 141, 0.45)'
    ctx.lineWidth = i % 6 === 0 ? 3 : 1.4
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    ctx.stroke()
  }

  // Inscribed sacred geometry polygons (dual rotated squares + orbital ellipses)
  ctx.save()
  ctx.translate(cx, cy)
  for (let k = 0; k < 2; k++) {
    ctx.save()
    ctx.rotate((k * Math.PI) / 4)
    ctx.strokeStyle = k === 0 ? 'rgba(244, 210, 134, 0.72)' : 'rgba(130, 218, 255, 0.55)'
    ctx.lineWidth = 2.6
    const side = S * 0.44
    ctx.strokeRect(-side / 2, -side / 2, side, side)
    ctx.restore()
  }

  // Tilted planetary orbital ellipses
  for (let e = 0; e < 3; e++) {
    ctx.save()
    ctx.rotate(-0.45 + e * 0.95)
    ctx.strokeStyle = e === 1 ? 'rgba(136, 225, 255, 0.52)' : 'rgba(245, 214, 144, 0.42)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.ellipse(0, 0, S * 0.33, S * 0.13, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Luminous central compass rose star
  const starGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, S * 0.24)
  starGlow.addColorStop(0, 'rgba(255, 240, 198, 0.65)')
  starGlow.addColorStop(0.5, 'rgba(110, 206, 255, 0.16)')
  starGlow.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = starGlow
  ctx.beginPath()
  ctx.arc(0, 0, S * 0.24, 0, Math.PI * 2)
  ctx.fill()

  drawStar8(ctx, 0, 0, S * 0.22, S * 0.055)
  ctx.fillStyle = goldGrad
  ctx.fill()
  ctx.strokeStyle = '#fff9e6'
  ctx.lineWidth = 2
  ctx.stroke()

  // Inner enamel medallion core
  ctx.fillStyle = '#121b38'
  ctx.beginPath()
  ctx.arc(0, 0, S * 0.078, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#f8dea0'
  ctx.lineWidth = 3.5
  ctx.stroke()

  // Crisp inner crescent moon inside core
  ctx.fillStyle = '#fff4d4'
  ctx.beginPath()
  ctx.arc(0, 0, S * 0.045, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#121b38'
  ctx.beginPath()
  ctx.arc(S * 0.018, -S * 0.01, S * 0.036, 0, Math.PI * 2)
  ctx.fill()

  // Satellite dots on orbital intersections
  const nodes: Array<[number, number, number, string]> = [
    [0, -S * 0.31, 8, '#fff2c7'],
    [0, S * 0.31, 8, '#fff2c7'],
    [-S * 0.31, 0, 8, '#8be0ff'],
    [S * 0.31, 0, 8, '#8be0ff'],
    [S * 0.22, -S * 0.22, 5.5, '#ffadd2'],
    [-S * 0.22, S * 0.22, 5.5, '#ffadd2'],
  ]
  for (const [nx, ny, nr, col] of nodes) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(nx, ny, nr, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()

  // Minimal celestial coordinate typography
  ctx.fillStyle = 'rgba(248, 228, 178, 0.88)'
  ctx.textAlign = 'center'
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('SOLSTICE · 35°41′N', cx, S * 0.875)
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillStyle = 'rgba(154, 224, 255, 0.82)'
  ctx.fillText('ASTRAEA GEOMETRIA', cx, S * 0.145)
}

// 2. Lunar Phase Fluid Art (月相流体艺术)
function paintLunarFluid(ctx: CanvasRenderingContext2D, S: number): void {
  const bg = ctx.createLinearGradient(0, 0, S, S)
  bg.addColorStop(0, '#0a1229')
  bg.addColorStop(0.5, '#13254a')
  bg.addColorStop(1, '#091124')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, S, S)

  // Layered flowing alcohol-ink marble ribbons
  const ribbons: Array<{ yBase: number; amp: number; freq: number; phase: number; color: string; width: number }> = [
    { yBase: S * 0.22, amp: 85, freq: 2.1, phase: 0.4, color: 'rgba(67, 152, 232, 0.32)', width: 170 },
    { yBase: S * 0.36, amp: 110, freq: 1.7, phase: 1.5, color: 'rgba(134, 222, 255, 0.22)', width: 130 },
    { yBase: S * 0.56, amp: 95, freq: 2.4, phase: 2.8, color: 'rgba(155, 114, 240, 0.24)', width: 190 },
    { yBase: S * 0.72, amp: 75, freq: 2.0, phase: 4.1, color: 'rgba(72, 184, 224, 0.26)', width: 150 },
    { yBase: S * 0.85, amp: 60, freq: 2.8, phase: 0.9, color: 'rgba(244, 204, 124, 0.18)', width: 100 },
  ]

  for (const r of ribbons) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(0, r.yBase)
    for (let x = 0; x <= S; x += 12) {
      const t = (x / S) * Math.PI * 2 * r.freq + r.phase
      const y = r.yBase + Math.sin(t) * r.amp + Math.cos(t * 0.55) * (r.amp * 0.35)
      ctx.lineTo(x, y)
    }
    ctx.strokeStyle = r.color
    ctx.lineWidth = r.width
    ctx.lineCap = 'round'
    ctx.stroke()
    ctx.restore()
  }

  // Fine kintsugi liquid-gold contour veins
  for (let v = 0; v < 5; v++) {
    ctx.beginPath()
    const yOff = S * (0.18 + v * 0.16)
    for (let x = 0; x <= S; x += 8) {
      const t = (x / S) * Math.PI * 2 * (1.6 + v * 0.25) + v * 1.3
      const y = yOff + Math.sin(t) * (62 + v * 8) + Math.cos(t * 1.9) * 18
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.strokeStyle = v % 2 === 0 ? 'rgba(255, 224, 148, 0.65)' : 'rgba(198, 240, 255, 0.48)'
    ctx.lineWidth = v % 2 === 0 ? 3.2 : 1.8
    ctx.stroke()
  }

  // Center vertical luminous meridian line
  const cx = S / 2
  const lineGrad = ctx.createLinearGradient(cx, S * 0.08, cx, S * 0.92)
  lineGrad.addColorStop(0, 'rgba(255, 232, 174, 0)')
  lineGrad.addColorStop(0.5, 'rgba(255, 232, 174, 0.72)')
  lineGrad.addColorStop(1, 'rgba(255, 232, 174, 0)')
  ctx.strokeStyle = lineGrad
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(cx, S * 0.09)
  ctx.lineTo(cx, S * 0.91)
  ctx.stroke()

  // 5 Crisp Golden Lunar Phases vertically aligned
  const phases = [
    { y: S * 0.2, r: 44, shadowShift: 26 },
    { y: S * 0.35, r: 52, shadowShift: 14 },
    { y: S * 0.5, r: 68, shadowShift: 0 }, // Full Moon Hero
    { y: S * 0.65, r: 52, shadowShift: -14 },
    { y: S * 0.8, r: 44, shadowShift: -26 },
  ]

  for (const p of phases) {
    // Soft moon aura
    const aura = ctx.createRadialGradient(cx, p.y, p.r * 0.4, cx, p.y, p.r * 2.1)
    aura.addColorStop(0, 'rgba(255, 238, 196, 0.36)')
    aura.addColorStop(1, 'rgba(255, 238, 196, 0)')
    ctx.fillStyle = aura
    ctx.beginPath()
    ctx.arc(cx, p.y, p.r * 2.1, 0, Math.PI * 2)
    ctx.fill()

    // Moon disc
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, p.y, p.r, 0, Math.PI * 2)
    ctx.clip()

    const moonGrad = ctx.createRadialGradient(cx - p.r * 0.25, p.y - p.r * 0.25, 4, cx, p.y, p.r)
    moonGrad.addColorStop(0, '#fffdf5')
    moonGrad.addColorStop(0.65, '#f4d999')
    moonGrad.addColorStop(1, '#c89b51')
    ctx.fillStyle = moonGrad
    ctx.fillRect(cx - p.r, p.y - p.r, p.r * 2, p.r * 2)

    if (p.shadowShift !== 0) {
      ctx.fillStyle = '#0e1936'
      ctx.beginPath()
      ctx.arc(cx + p.shadowShift, p.y, p.r * 0.96, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()

    // Fine gold halo ring around full moon
    if (p.shadowShift === 0) {
      ctx.strokeStyle = 'rgba(255, 232, 174, 0.78)'
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(cx, p.y, p.r + 18, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  // Scattered deterministic 4-point star sparkles
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 193 + 87) % (S - 120)) + 60
    const sy = ((i * 317 + 123) % (S - 120)) + 60
    const r = i % 5 === 0 ? 11 : 4.5
    drawStar4(ctx, sx, sy, r, r * 0.26)
    ctx.fillStyle = i % 3 === 0 ? '#fff6dc' : 'rgba(155, 230, 255, 0.85)'
    ctx.fill()
  }

  // Subtle outer frame & editorial footer
  ctx.strokeStyle = 'rgba(246, 220, 158, 0.42)'
  ctx.lineWidth = 2.5
  ctx.strokeRect(42, 42, S - 84, S - 84)
  ctx.fillStyle = 'rgba(245, 232, 200, 0.85)'
  ctx.textAlign = 'center'
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('MARE TRANQUILLITATIS · PHASE IV', cx, S - 64)
}

// 3. Retro Cassette Illustration (复古磁带插画)
function paintRetroCassette(ctx: CanvasRenderingContext2D, S: number): void {
  // Warm Japanese city-pop sunset cream & terracotta studio backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, S)
  bg.addColorStop(0, '#f7efe0')
  bg.addColorStop(0.58, '#f0dfc8')
  bg.addColorStop(1, '#e6c8aa')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, S, S)

  // Subtle retro halftone / studio grid lines
  ctx.strokeStyle = 'rgba(110, 74, 52, 0.09)'
  ctx.lineWidth = 1.5
  for (let g = 64; g < S; g += 64) {
    ctx.beginPath()
    ctx.moveTo(g, 0)
    ctx.lineTo(g, S)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(0, g)
    ctx.lineTo(S, g)
    ctx.stroke()
  }

  // Graphic sunset horizon stripes behind cassette
  const stripeColors = ['#e05d4f', '#ed8b52', '#f1b65a', '#4ea7b2']
  stripeColors.forEach((col, idx) => {
    ctx.fillStyle = col
    ctx.fillRect(76, 118 + idx * 24, S - 152, 16)
  })

  // Crisp editorial typography header
  ctx.fillStyle = '#251d1a'
  ctx.font = '800 44px system-ui, -apple-system, sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText('SIDE A · C-60', 76, 96)
  ctx.textAlign = 'right'
  ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillStyle = '#6c4d3c'
  ctx.fillText('HI-BIAS TYPE II', S - 76, 94)

  // Cassette Shell Body (centered, chunky tactile 3:2 proportion)
  const cw = 820
  const ch = 520
  const cx = (S - cw) / 2
  const cy = 278

  ctx.save()
  ctx.shadowColor = 'rgba(42, 24, 16, 0.28)'
  ctx.shadowBlur = 42
  ctx.shadowOffsetY = 22

  // Smoked translucent amber-charcoal shell
  const shellGrad = ctx.createLinearGradient(cx, cy, cx, cy + ch)
  shellGrad.addColorStop(0, '#2c2529')
  shellGrad.addColorStop(0.5, '#1d181c')
  shellGrad.addColorStop(1, '#141115')
  ctx.fillStyle = shellGrad
  ctx.beginPath()
  ctx.roundRect(cx, cy, cw, ch, 32)
  ctx.fill()
  ctx.restore()

  // Shell rim highlight
  ctx.strokeStyle = 'rgba(255, 232, 200, 0.35)'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(cx + 3, cy + 3, cw - 6, ch - 6, 30)
  ctx.stroke()

  // Corner Phillips screws
  const screws: Array<[number, number]> = [
    [cx + 36, cy + 36],
    [cx + cw - 36, cy + 36],
    [cx + 36, cy + ch - 36],
    [cx + cw - 36, cy + ch - 36],
  ]
  for (const [sx, sy] of screws) {
    ctx.fillStyle = '#736a68'
    ctx.beginPath()
    ctx.arc(sx, sy, 12, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#1b1719'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(sx - 6, sy)
    ctx.lineTo(sx + 6, sy)
    ctx.moveTo(sx, sy - 6)
    ctx.lineTo(sx, sy + 6)
    ctx.stroke()
  }

  // Inner cream paper cassette sticker label
  const lx = cx + 56
  const ly = cy + 52
  const lw = cw - 112
  const lh = 326
  ctx.fillStyle = '#fbf4e7'
  ctx.beginPath()
  ctx.roundRect(lx, ly, lw, lh, 18)
  ctx.fill()

  // Bold Japanese analog stripes across label top
  ctx.fillStyle = '#de5b49'
  ctx.fillRect(lx, ly + 18, lw, 30)
  ctx.fillStyle = '#f2a44b'
  ctx.fillRect(lx, ly + 48, lw, 20)
  ctx.fillStyle = '#3b96a6'
  ctx.fillRect(lx, ly + 68, lw, 14)

  // Label index text
  ctx.fillStyle = '#241c1a'
  ctx.textAlign = 'left'
  ctx.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('A', lx + 26, ly + 118)
  ctx.font = '600 22px system-ui, -apple-system, sans-serif'
  ctx.fillText('MIDNIGHT ANALOG ARCHIVE // 1988', lx + 68, ly + 116)

  // Center magnetic tape viewing window
  const wx = cx + 160
  const wy = cy + 190
  const ww = cw - 320
  const wh = 148
  ctx.fillStyle = '#120f12'
  ctx.beginPath()
  ctx.roundRect(wx, wy, ww, wh, 74)
  ctx.fill()
  ctx.strokeStyle = '#d9cab6'
  ctx.lineWidth = 5
  ctx.stroke()

  // Magnetic tape reels (left & right spoked hubs)
  const drawReel = (rx: number, ry: number, tapeRadius: number) => {
    // Dark brown magnetic tape pack
    ctx.fillStyle = '#3d281e'
    ctx.beginPath()
    ctx.arc(rx, ry, tapeRadius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 205, 158, 0.2)'
    ctx.lineWidth = 2
    ctx.stroke()

    // White toothed reel hub
    ctx.fillStyle = '#f5efe4'
    ctx.beginPath()
    ctx.arc(rx, ry, 34, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = '#171316'
    ctx.beginPath()
    ctx.arc(rx, ry, 21, 0, Math.PI * 2)
    ctx.fill()

    // 6 Drive cogs
    ctx.fillStyle = '#f5efe4'
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * Math.PI * 2
      ctx.save()
      ctx.translate(rx + Math.cos(a) * 20, ry + Math.sin(a) * 20)
      ctx.rotate(a)
      ctx.fillRect(-4, -3, 8, 6)
      ctx.restore()
    }
  }
  drawReel(wx + 92, wy + wh / 2, 58)
  drawReel(wx + ww - 92, wy + wh / 2, 48)

  // Center graduated glass window markers
  ctx.fillStyle = '#242024'
  ctx.fillRect(wx + ww / 2 - 66, wy + 26, 132, wh - 52)
  ctx.strokeStyle = '#f1b65a'
  ctx.lineWidth = 2.5
  for (let m = -2; m <= 2; m++) {
    const mx = wx + ww / 2 + m * 22
    ctx.beginPath()
    ctx.moveTo(mx, wy + 44)
    ctx.lineTo(mx, wy + 68)
    ctx.stroke()
  }

  // Bottom trapezoid tape head dock
  ctx.fillStyle = '#262024'
  ctx.beginPath()
  ctx.moveTo(cx + 152, cy + ch)
  ctx.lineTo(cx + 190, cy + ch - 102)
  ctx.lineTo(cx + cw - 190, cy + ch - 102)
  ctx.lineTo(cx + cw - 152, cy + ch)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = 'rgba(255, 232, 200, 0.22)'
  ctx.lineWidth = 3
  ctx.stroke()

  // Capstan holes
  const holes = [cx + 250, cx + 336, cx + cw - 336, cx + cw - 250]
  for (const hx of holes) {
    ctx.fillStyle = '#0e0c0f'
    ctx.beginPath()
    ctx.arc(hx, cy + ch - 42, 16, 0, Math.PI * 2)
    ctx.fill()
  }

  // Bottom graphic equalizer & catalog strip
  const eqY = 856
  for (let i = 0; i < 28; i++) {
    const h = 14 + Math.round((Math.sin(i * 0.65) * 0.5 + 0.5) * 44)
    ctx.fillStyle = i % 3 === 0 ? '#de5b49' : i % 3 === 1 ? '#3b96a6' : '#2c2529'
    ctx.fillRect(76 + i * 31.5, eqY + (58 - h), 18, h)
  }

  ctx.fillStyle = '#3d2c24'
  ctx.textAlign = 'center'
  ctx.font = '600 20px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('STEREO COMPACT CASSETTE · EDITION 03', S / 2, 962)
}

// 4. Solar Prism Sundial (日晷棱镜纹章 — transparent cutout alpha for Acrylic Standee!)
function paintSolarSundial(ctx: CanvasRenderingContext2D, S: number): void {
  ctx.clearRect(0, 0, S, S)
  const cx = S / 2

  // Crisp arched architectural monolith silhouette with transparent surroundings
  ctx.save()
  ctx.beginPath()
  const w = S * 0.66
  const x0 = cx - w / 2
  const yBottom = S * 0.94
  const archY = S * 0.38
  ctx.moveTo(x0, yBottom)
  ctx.lineTo(x0, archY)
  ctx.arc(cx, archY, w / 2, Math.PI, 0, false)
  ctx.lineTo(x0 + w, yBottom)
  ctx.closePath()

  const archBg = ctx.createLinearGradient(cx, S * 0.05, cx, yBottom)
  archBg.addColorStop(0, '#1e2749')
  archBg.addColorStop(0.48, '#2b1e3d')
  archBg.addColorStop(1, '#121526')
  ctx.fillStyle = archBg
  ctx.fill()
  ctx.clip()

  // Warm golden sun horizon glow
  const sunY = S * 0.39
  const sunGlow = ctx.createRadialGradient(cx, sunY, 16, cx, sunY, S * 0.34)
  sunGlow.addColorStop(0, '#fff3cf')
  sunGlow.addColorStop(0.28, '#f6be68')
  sunGlow.addColorStop(0.62, 'rgba(235, 114, 114, 0.42)')
  sunGlow.addColorStop(1, 'rgba(30, 39, 73, 0)')
  ctx.fillStyle = sunGlow
  ctx.fillRect(0, 0, S, S)

  // Radiating sundial rays
  ctx.save()
  ctx.translate(cx, sunY)
  for (let i = 0; i < 24; i++) {
    ctx.rotate((Math.PI * 2) / 24)
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 232, 168, 0.55)' : 'rgba(138, 224, 255, 0.3)'
    ctx.lineWidth = i % 2 === 0 ? 3 : 1.5
    ctx.beginPath()
    ctx.moveTo(0, -110)
    ctx.lineTo(0, -340)
    ctx.stroke()
  }
  ctx.restore()

  // Solid gilded sun orb
  const orbGrad = ctx.createLinearGradient(cx, sunY - 96, cx, sunY + 96)
  orbGrad.addColorStop(0, '#fff9e6')
  orbGrad.addColorStop(0.55, '#f2c166')
  orbGrad.addColorStop(1, '#e17a5f')
  ctx.fillStyle = orbGrad
  ctx.beginPath()
  ctx.arc(cx, sunY, 96, 0, Math.PI * 2)
  ctx.fill()

  // Sculptural stepped Bauhaus prism steps at lower half
  const steps = [
    { y: S * 0.62, hw: w * 0.38, col: 'rgba(118, 214, 255, 0.22)' },
    { y: S * 0.7, hw: w * 0.31, col: 'rgba(246, 200, 114, 0.28)' },
    { y: S * 0.78, hw: w * 0.23, col: 'rgba(255, 152, 184, 0.28)' },
  ]
  for (const st of steps) {
    ctx.fillStyle = st.col
    ctx.fillRect(cx - st.hw, st.y, st.hw * 2, yBottom - st.y)
    ctx.strokeStyle = 'rgba(255, 235, 186, 0.72)'
    ctx.lineWidth = 2.5
    ctx.strokeRect(cx - st.hw, st.y, st.hw * 2, yBottom - st.y)
  }

  // Floating diamond crystal prism in foreground
  ctx.beginPath()
  ctx.moveTo(cx, S * 0.45)
  ctx.lineTo(cx + 92, S * 0.63)
  ctx.lineTo(cx, S * 0.81)
  ctx.lineTo(cx - 92, S * 0.63)
  ctx.closePath()
  const prismGrad = ctx.createLinearGradient(cx - 92, S * 0.45, cx + 92, S * 0.81)
  prismGrad.addColorStop(0, 'rgba(255, 255, 255, 0.88)')
  prismGrad.addColorStop(0.45, 'rgba(130, 224, 255, 0.65)')
  prismGrad.addColorStop(1, 'rgba(255, 174, 212, 0.75)')
  ctx.fillStyle = prismGrad
  ctx.fill()
  ctx.strokeStyle = '#fff5d8'
  ctx.lineWidth = 4
  ctx.stroke()

  // Inner prism facet lines
  ctx.beginPath()
  ctx.moveTo(cx, S * 0.45)
  ctx.lineTo(cx, S * 0.81)
  ctx.moveTo(cx - 92, S * 0.63)
  ctx.lineTo(cx + 92, S * 0.63)
  ctx.strokeStyle = 'rgba(255,255,255,0.65)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#f8e6bd'
  ctx.textAlign = 'center'
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('SOLARIS · PRISM', cx, S * 0.89)
  ctx.restore()

  // Crisp metallic gold outer arch border (outside clip so edges gleam)
  ctx.strokeStyle = '#f4d182'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(x0, yBottom)
  ctx.lineTo(x0, archY)
  ctx.arc(cx, archY, w / 2, Math.PI, 0, false)
  ctx.lineTo(x0 + w, yBottom)
  ctx.closePath()
  ctx.stroke()
}

// 5. Botanical Glass Crest (琉璃银杏标本 — transparent cutout alpha for Acrylic Standee!)
function paintBotanicalGlass(ctx: CanvasRenderingContext2D, S: number): void {
  ctx.clearRect(0, 0, S, S)
  const cx = S / 2

  // Sculptural stained-glass botanical medallion with clean transparent edges
  const frameR = S * 0.34
  const frameCy = S * 0.45

  // Vertical gilded botanical stem & base pedestal bar
  ctx.strokeStyle = '#e7c67b'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(cx, S * 0.14)
  ctx.lineTo(cx, S * 0.91)
  ctx.stroke()

  // Main emerald-teal stained glass circle
  const glassGrad = ctx.createRadialGradient(cx - 40, frameCy - 60, 20, cx, frameCy, frameR)
  glassGrad.addColorStop(0, '#2a6f6b')
  glassGrad.addColorStop(0.55, '#133d45')
  glassGrad.addColorStop(1, '#0b1e29')
  ctx.fillStyle = glassGrad
  ctx.beginPath()
  ctx.arc(cx, frameCy, frameR, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.beginPath()
  ctx.arc(cx, frameCy, frameR, 0, Math.PI * 2)
  ctx.clip()

  // Stained-glass geometric lead-line facets
  ctx.strokeStyle = 'rgba(232, 205, 138, 0.35)'
  ctx.lineWidth = 2.5
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath()
    ctx.moveTo(cx + i * 95, frameCy - frameR)
    ctx.lineTo(cx + i * 95 - 120, frameCy + frameR)
    ctx.stroke()
  }

  // Layered stylized Ginkgo fan leaves (luminous gold & jade)
  const drawGinkgoLeaf = (
    lx: number,
    ly: number,
    scale: number,
    rot: number,
    c0: string,
    c1: string
  ) => {
    ctx.save()
    ctx.translate(lx, ly)
    ctx.rotate(rot)
    ctx.scale(scale, scale)

    const g = ctx.createLinearGradient(0, 0, 0, -210)
    g.addColorStop(0, c0)
    g.addColorStop(1, c1)
    ctx.fillStyle = g

    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.bezierCurveTo(-125, -45, -160, -165, -26, -198)
    ctx.lineTo(0, -148)
    ctx.lineTo(26, -198)
    ctx.bezierCurveTo(160, -165, 125, -45, 0, 0)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#fff5d4'
    ctx.lineWidth = 3.5
    ctx.stroke()

    // Fan veins
    ctx.strokeStyle = 'rgba(255, 248, 224, 0.42)'
    ctx.lineWidth = 2
    for (let v = -4; v <= 4; v++) {
      ctx.beginPath()
      ctx.moveTo(0, -10)
      ctx.lineTo(v * 24, -162 + Math.abs(v) * 6)
      ctx.stroke()
    }
    ctx.restore()
  }

  drawGinkgoLeaf(cx - 24, frameCy + 165, 1.08, -0.42, '#2d9d88', '#8af2d1')
  drawGinkgoLeaf(cx + 34, frameCy + 150, 1.02, 0.44, '#347fa6', '#8fe2ff')
  drawGinkgoLeaf(cx, frameCy + 125, 1.24, 0.02, '#d89f43', '#fff0b2')

  // Delicate floating starlight pollen
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2
    const rad = frameR * (0.48 + (i % 3) * 0.16)
    drawStar4(ctx, cx + Math.cos(a) * rad, frameCy + Math.sin(a) * rad, 8, 2.2)
    ctx.fillStyle = '#fff7db'
    ctx.fill()
  }
  ctx.restore()

  // Outer brass ring + lower botanical specimen label plate
  ctx.strokeStyle = '#f0cf80'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.arc(cx, frameCy, frameR, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#12252e'
  ctx.beginPath()
  ctx.roundRect(cx - 190, S * 0.81, 380, 74, 37)
  ctx.fill()
  ctx.strokeStyle = '#f0cf80'
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.fillStyle = '#f7e9c4'
  ctx.textAlign = 'center'
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('GINKGO · VITRUM 05', cx, S * 0.858)
}

// 6. Nocturne Vinyl Ticket (夜航黑胶票根)
function paintNocturneVinyl(ctx: CanvasRenderingContext2D, S: number): void {
  const cx = S / 2
  const cy = S / 2

  const bg = ctx.createLinearGradient(0, 0, S, S)
  bg.addColorStop(0, '#14111c')
  bg.addColorStop(0.55, '#221730')
  bg.addColorStop(1, '#100c17')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, S, S)

  // Soft neon-rose and indigo studio haze
  const h1 = ctx.createRadialGradient(S * 0.25, S * 0.25, 20, S * 0.25, S * 0.25, S * 0.5)
  h1.addColorStop(0, 'rgba(255, 118, 174, 0.34)')
  h1.addColorStop(1, 'rgba(255, 118, 174, 0)')
  ctx.fillStyle = h1
  ctx.fillRect(0, 0, S, S)

  const h2 = ctx.createRadialGradient(S * 0.78, S * 0.76, 20, S * 0.78, S * 0.76, S * 0.48)
  h2.addColorStop(0, 'rgba(116, 205, 255, 0.28)')
  h2.addColorStop(1, 'rgba(116, 205, 255, 0)')
  ctx.fillStyle = h2
  ctx.fillRect(0, 0, S, S)

  // Concentric vinyl record disc
  const vr = S * 0.39
  ctx.fillStyle = '#0d0c12'
  ctx.beginPath()
  ctx.arc(cx, cy, vr, 0, Math.PI * 2)
  ctx.fill()

  // Iridescent micro-grooves
  for (let r = S * 0.16; r < vr - 10; r += 8) {
    ctx.strokeStyle =
      Math.floor(r) % 16 === 0 ? 'rgba(255, 174, 212, 0.22)' : 'rgba(164, 224, 255, 0.14)'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Diagonal specular sheen arcs on vinyl
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(-0.6)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)'
  ctx.lineWidth = 54
  ctx.beginPath()
  ctx.arc(0, 0, vr * 0.72, -0.35, 0.35)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, 0, vr * 0.72, Math.PI - 0.35, Math.PI + 0.35)
  ctx.stroke()
  ctx.restore()

  // Center holographic coral-rose record label
  const labelGrad = ctx.createLinearGradient(cx - 140, cy - 140, cx + 140, cy + 140)
  labelGrad.addColorStop(0, '#ff88b8')
  labelGrad.addColorStop(0.5, '#b88cff')
  labelGrad.addColorStop(1, '#68d5ff')
  ctx.fillStyle = labelGrad
  ctx.beginPath()
  ctx.arc(cx, cy, S * 0.145, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#fff5fa'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(cx, cy, S * 0.125, 0, Math.PI * 2)
  ctx.stroke()

  // Spindle hole
  ctx.fillStyle = '#120f1a'
  ctx.beginPath()
  ctx.arc(cx, cy, 20, 0, Math.PI * 2)
  ctx.fill()

  // Minimal corner ticket marks & typography
  ctx.strokeStyle = 'rgba(255, 214, 232, 0.55)'
  ctx.lineWidth = 3
  ctx.strokeRect(48, 48, S - 96, S - 96)

  ctx.fillStyle = '#fff2f7'
  ctx.textAlign = 'left'
  ctx.font = '700 26px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('NOCTURNE 33⅓ RPM', 76, 98)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#9be0ff'
  ctx.fillText('SIDE B / 06', S - 76, S - 74)
}

export function getProceduralArtCanvas(presetId: ProceduralArtId): HTMLCanvasElement {
  const existing = canvasCache.get(presetId)
  if (existing) return existing

  const canvas = document.createElement('canvas')
  const S = 1024
  canvas.width = S
  canvas.height = S
  const ctx = canvas.getContext('2d')

  if (ctx) {
    switch (presetId) {
      case 'celestial-emblem':
        paintCelestialEmblem(ctx, S)
        break
      case 'lunar-fluid':
        paintLunarFluid(ctx, S)
        break
      case 'retro-cassette':
        paintRetroCassette(ctx, S)
        break
      case 'solar-sundial':
        paintSolarSundial(ctx, S)
        break
      case 'botanical-glass':
        paintBotanicalGlass(ctx, S)
        break
      case 'nocturne-vinyl':
        paintNocturneVinyl(ctx, S)
        break
    }
  }

  canvasCache.set(presetId, canvas)
  return canvas
}

export function getProceduralArtThumbnail(presetId: ProceduralArtId): string {
  const cached = thumbCache.get(presetId)
  if (cached) return cached

  const full = getProceduralArtCanvas(presetId)
  const small = document.createElement('canvas')
  small.width = 256
  small.height = 256
  const ctx = small.getContext('2d')
  if (ctx) {
    ctx.drawImage(full, 0, 0, 256, 256)
  }
  const url = small.toDataURL('image/png')
  thumbCache.set(presetId, url)
  return url
}

export function getArtThumbnailUrl(art: ArtSource): string {
  if (art.kind === 'upload') return art.dataUrl
  return getProceduralArtThumbnail(art.presetId)
}

// ============================================================================
// Three.js Texture Loader / Generator for both Preset & User-Uploaded Art
// ============================================================================
export function createArtTexture(
  art: ArtSource,
  maxAnisotropy: number,
  onReady?: () => void
): THREE.Texture {
  if (art.kind === 'preset') {
    const srcCanvas = getProceduralArtCanvas(art.presetId)
    const tex = new THREE.CanvasTexture(srcCanvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = maxAnisotropy
    tex.needsUpdate = true
    return tex
  }

  // User uploaded dataUrl — render onto a clean GPU canvas texture synchronously-safe
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#141824'
    ctx.fillRect(0, 0, 1024, 1024)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = maxAnisotropy

  const img = new Image()
  img.crossOrigin = 'anonymous'
  img.onload = () => {
    const iw = img.naturalWidth || 1024
    const ih = img.naturalHeight || 1024
    // Preserve native aspect ratio up to 1024px max dimension
    const scale = Math.min(1, 1024 / Math.max(iw, ih))
    const tw = Math.max(64, Math.round(iw * scale))
    const th = Math.max(64, Math.round(ih * scale))
    canvas.width = tw
    canvas.height = th
    const c = canvas.getContext('2d')
    if (c) {
      c.clearRect(0, 0, tw, th)
      c.drawImage(img, 0, 0, tw, th)
    }
    tex.needsUpdate = true
    onReady?.()
  }
  img.src = art.dataUrl
  return tex
}

/**
 * Resize and compress a user-dropped image file cleanly in-browser
 * (preserves PNG alpha for transparent standee cutouts, compresses opaque photos to crisp WebP/JPEG)
 * and extracts a harmonious dominant accent hex color!
 */
export async function processUploadedImageFile(file: File): Promise<{
  dataUrl: string
  aspectRatio: number
  accentColor: string
  fileName: string
}> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Failed to decode image'))
      el.src = objectUrl
    })

    const iw = Math.max(1, img.naturalWidth)
    const ih = Math.max(1, img.naturalHeight)
    const maxDim = 960
    const scale = Math.min(1, maxDim / Math.max(iw, ih))
    const tw = Math.max(64, Math.round(iw * scale))
    const th = Math.max(64, Math.round(ih * scale))

    const canvas = document.createElement('canvas')
    canvas.width = tw
    canvas.height = th
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas 2D unavailable')
    }

    ctx.clearRect(0, 0, tw, th)
    ctx.drawImage(img, 0, 0, tw, th)

    // Sample pixels to check transparency + extract vibrant accent color
    const sample = ctx.getImageData(0, 0, tw, th).data
    let hasTransparency = false
    let rSum = 0
    let gSum = 0
    let bSum = 0
    let weightSum = 0

    const stride = Math.max(1, Math.floor((tw * th) / 2400)) * 4
    for (let i = 0; i < sample.length; i += stride) {
      const a = sample[i + 3]
      if (a < 245) hasTransparency = true
      if (a < 120) continue
      const r = sample[i]
      const g = sample[i + 1]
      const b = sample[i + 2]
      const maxC = Math.max(r, g, b)
      const minC = Math.min(r, g, b)
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0
      const weight = 0.25 + sat * 2.2
      rSum += r * weight
      gSum += g * weight
      bSum += b * weight
      weightSum += weight
    }

    let accentColor = '#f0c874'
    if (weightSum > 0) {
      // Lift lightness gently so accent pops on dark vitrine
      const r = Math.min(255, Math.round(rSum / weightSum + 28))
      const g = Math.min(255, Math.round(gSum / weightSum + 28))
      const b = Math.min(255, Math.round(bSum / weightSum + 28))
      accentColor =
        '#' +
        [r, g, b]
          .map((v) => v.toString(16).padStart(2, '0'))
          .join('')
    }

    const mime = hasTransparency ? 'image/png' : 'image/webp'
    const dataUrl = canvas.toDataURL(mime, hasTransparency ? undefined : 0.88)

    return {
      dataUrl,
      aspectRatio: iw / ih,
      accentColor,
      fileName: file.name.replace(/\.[^.]+$/, '').slice(0, 36) || 'Custom Art',
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
