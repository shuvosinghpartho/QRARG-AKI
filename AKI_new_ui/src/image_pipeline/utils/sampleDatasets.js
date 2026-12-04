/**
 * Built-in synthetic image dataset generator & pure-JS ZIP packager
 * so users can either try sample CNN datasets immediately or download a real .zip to test upload.
 */
import { analyzeImagePixels } from './zipReader.js'

function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function drawSampleImage(presetKey, className, idx, size = 128) {
  const rand = mulberry32((presetKey.length * 997) + (className.length * 131) + idx * 37)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  if (presetKey === 'chest_xray') {
    // Dark radiographic background
    const bg = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size * 0.7)
    bg.addColorStop(0, '#2a3441')
    bg.addColorStop(1, '#090c10')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, size, size)

    // Spine + ribs silhouette
    ctx.strokeStyle = 'rgba(210, 225, 240, 0.25)'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(size / 2, 14)
    ctx.lineTo(size / 2, size - 14)
    ctx.stroke()

    for (let r = 0; r < 5; r++) {
      const y = 26 + r * 17
      ctx.lineWidth = 2.5
      ctx.strokeStyle = 'rgba(200, 220, 238, 0.22)'
      ctx.beginPath()
      ctx.ellipse(size / 2, y, 42 + rand() * 4, 11, 0, Math.PI * 0.08, Math.PI * 0.92)
      ctx.stroke()
    }

    // Left and right lung fields
    const lungDark = 'rgba(15, 22, 30, 0.85)'
    ctx.fillStyle = lungDark
    ctx.beginPath()
    ctx.ellipse(size * 0.34, size * 0.52, 20, 34, -0.15, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(size * 0.66, size * 0.52, 20, 34, 0.15, 0, Math.PI * 2)
    ctx.fill()

    if (className === 'Pneumonia') {
      // Distinct cloudy consolidation infiltrate in lower/mid lung lobe
      const side = rand() > 0.4 ? 0.65 : 0.35
      const cx = size * side + (rand() - 0.5) * 8
      const cy = size * (0.55 + rand() * 0.15)
      const rad = 16 + rand() * 10
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad)
      g.addColorStop(0, 'rgba(235, 242, 250, 0.82)')
      g.addColorStop(0.6, 'rgba(195, 210, 225, 0.45)')
      g.addColorStop(1, 'rgba(195, 210, 225, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()
    } else if (className === 'Viral_Effusion') {
      // Bilateral pleural haze + blunted costophrenic angle
      for (const sx of [0.33, 0.67]) {
        const g = ctx.createLinearGradient(0, size * 0.58, 0, size * 0.88)
        g.addColorStop(0, 'rgba(180, 200, 220, 0.05)')
        g.addColorStop(1, 'rgba(230, 240, 255, 0.78)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(size * sx, size * 0.72, 22, 18, 0, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  } else if (presetKey === 'brain_mri') {
    ctx.fillStyle = '#07080b'
    ctx.fillRect(0, 0, size, size)

    // Skull ring
    ctx.strokeStyle = 'rgba(225, 230, 240, 0.85)'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.ellipse(size / 2, size / 2, 46, 52, 0, 0, Math.PI * 2)
    ctx.stroke()

    // Brain cortex gray matter
    ctx.fillStyle = '#474f5c'
    ctx.beginPath()
    ctx.ellipse(size / 2, size / 2, 41, 47, 0, 0, Math.PI * 2)
    ctx.fill()

    // Gyri folds
    ctx.strokeStyle = '#252a33'
    ctx.lineWidth = 2
    for (let i = 0; i < 14; i++) {
      const ang = rand() * Math.PI * 2
      const r = 14 + rand() * 22
      ctx.beginPath()
      ctx.arc(size / 2 + Math.cos(ang) * r, size / 2 + Math.sin(ang) * r, 7 + rand() * 5, 0, Math.PI * 1.3)
      ctx.stroke()
    }

    // Ventricles butterfly
    ctx.fillStyle = '#151820'
    ctx.beginPath()
    ctx.ellipse(size * 0.45, size * 0.48, 5, 11, -0.25, 0, Math.PI * 2)
    ctx.ellipse(size * 0.55, size * 0.48, 5, 11, 0.25, 0, Math.PI * 2)
    ctx.fill()

    if (className === 'Glioma') {
      const tx = size * (0.35 + rand() * 0.3)
      const ty = size * (0.35 + rand() * 0.3)
      const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, 17)
      g.addColorStop(0, '#f3f7ff')
      g.addColorStop(0.55, '#aeb8c9')
      g.addColorStop(1, 'rgba(71,79,92,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(tx, ty, 17, 0, Math.PI * 2)
      ctx.fill()
    } else if (className === 'Meningioma') {
      const angle = rand() > 0.5 ? 0.3 : 2.8
      const tx = size / 2 + Math.cos(angle) * 30
      const ty = size / 2 + Math.sin(angle) * 32
      ctx.fillStyle = '#e8edf7'
      ctx.beginPath()
      ctx.arc(tx, ty, 12 + rand() * 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#9aa8be'
      ctx.lineWidth = 2
      ctx.stroke()
    }
  } else {
    // Skin Lesion / Dermoscopy preset
    const baseHue = className === 'Melanoma' ? 18 : className === 'Basal_Cell' ? 8 : 26
    ctx.fillStyle = `hsl(${baseHue}, 38%, ${72 + rand() * 8}%)`
    ctx.fillRect(0, 0, size, size)

    // Skin pore texture
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = `rgba(120, 75, 55, ${0.06 + rand() * 0.08})`
      ctx.beginPath()
      ctx.arc(rand() * size, rand() * size, 1 + rand() * 2.5, 0, Math.PI * 2)
      ctx.fill()
    }

    if (className === 'Melanoma') {
      // Irregular asymmetric multi-tone pigmented lesion
      ctx.save()
      ctx.translate(size / 2 + (rand() - 0.5) * 14, size / 2 + (rand() - 0.5) * 14)
      ctx.rotate(rand() * Math.PI)
      ctx.fillStyle = '#2d1612'
      ctx.beginPath()
      for (let a = 0; a < Math.PI * 2; a += 0.35) {
        const r = 20 + rand() * 14
        const px = Math.cos(a) * r
        const py = Math.sin(a) * (r * 0.78)
        if (a === 0) ctx.moveTo(px, py)
        else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = 'rgba(130, 52, 32, 0.65)'
      ctx.beginPath()
      ctx.arc(4, -3, 12, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    } else if (className === 'Benign_Nevus') {
      // Smooth symmetric tan nevus
      const cx = size / 2 + (rand() - 0.5) * 12
      const cy = size / 2 + (rand() - 0.5) * 12
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 20)
      g.addColorStop(0, '#6e4730')
      g.addColorStop(0.75, '#8b5e42')
      g.addColorStop(1, 'rgba(139, 94, 66, 0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, 20, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // Basal_Cell pearly papule with telangiectasia
      const cx = size / 2 + (rand() - 0.5) * 10
      const cy = size / 2 + (rand() - 0.5) * 10
      ctx.fillStyle = '#d98c84'
      ctx.beginPath()
      ctx.ellipse(cx, cy, 22, 18, rand(), 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#b91c1c'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(cx - 10, cy - 4)
      ctx.lineTo(cx + 8, cy + 5)
      ctx.stroke()
    }
  }

  // Slight natural sensor noise
  const imgData = ctx.getImageData(0, 0, size, size)
  const d = imgData.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 10
    d[i] = Math.max(0, Math.min(255, d[i] + n))
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n))
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n))
  }
  ctx.putImageData(imgData, 0, 0)
  return canvas
}

export const SAMPLE_DATASET_PRESETS = [
  {
    id: 'chest_xray',
    name: 'Chest X-Ray Radiographs',
    classes: ['Normal', 'Pneumonia', 'Viral_Effusion'],
    perClass: 16,
    description: 'Thoracic X-ray classification dataset (Normal, Bacterial Pneumonia, Viral Effusion).'
  },
  {
    id: 'brain_mri',
    name: 'Brain Tumor MRI Axial Scans',
    classes: ['No_Tumor', 'Glioma', 'Meningioma'],
    perClass: 16,
    description: 'Axial T1-weighted MRI dataset with Glioma and Meningioma localization patterns.'
  },
  {
    id: 'skin_lesion',
    name: 'Dermoscopy Skin Lesion Pack',
    classes: ['Benign_Nevus', 'Melanoma', 'Basal_Cell'],
    perClass: 16,
    description: 'Dermatology RGB dermoscopy dataset for pigmented lesion CNN classification & Grad-CAM.'
  }
]

export async function generateSampleDatasetImages(presetId, onProgress) {
  const preset = SAMPLE_DATASET_PRESETS.find(p => p.id === presetId) || SAMPLE_DATASET_PRESETS[0]
  const images = []
  const total = preset.classes.length * preset.perClass
  let done = 0

  for (const cls of preset.classes) {
    for (let i = 0; i < preset.perClass; i++) {
      // Vary resolution slightly so cleaning & filtering tools have real work to inspect
      const size = i === 0 && cls === preset.classes[0] ? 128 : (i % 4 === 0 ? 160 : 128)
      const canvas = drawSampleImage(preset.id, cls, i + 1, size)
      const analyzed = analyzeImagePixels(canvas)
      const filename = `${cls.toLowerCase()}_${String(i + 1).padStart(3, '0')}.png`
      images.push({
        id: `sample_${preset.id}_${cls}_${i + 1}`,
        filename,
        path: `${preset.id}/${cls}/${filename}`,
        label: cls,
        splitHint: null,
        format: 'PNG',
        sizeKB: Number((14 + (i % 7) * 2.4).toFixed(1)),
        width: size,
        height: size,
        aspectRatio: 1,
        channels: 3,
        colorMode: 'RGB',
        valid: true,
        isDuplicate: false,
        status: 'Valid',
        hash: `${preset.id}_${cls}_${i}`,
        dHash: analyzed.dHash,
        dataUrl: analyzed.dataUrl,
        descriptor: analyzed.descriptor,
        stats: analyzed.stats,
        preprocessed: false,
        augmented: false
      })
      done++
      if (onProgress && (done % 4 === 0 || done === total)) {
        onProgress(Math.round((done / total) * 100), done, total)
      }
      if (done % 8 === 0) await new Promise(r => setTimeout(r, 0))
    }
  }

  // Inject 1 duplicate and 1 low-res edge case into preset so user can test Cleaning & Filtering immediately!
  if (images.length > 2) {
    const dupSource = images[1]
    images.push({
      ...dupSource,
      id: `sample_${preset.id}_dup_copy`,
      filename: `copy_${dupSource.filename}`,
      path: `${preset.id}/${dupSource.label}/copy_${dupSource.filename}`,
      isDuplicate: true,
      status: 'Duplicate'
    })
  }

  return { preset, images }
}

// CRC32 helper to build a valid Stored (method 0) ZIP file for sample download
const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1)
    }
    table[i] = c >>> 0
  }
  return table
})()

function crc32(bytes) {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  }
  return (c ^ 0xffffffff) >>> 0
}

export async function buildSampleZipBlob(presetId = 'chest_xray') {
  const { preset, images } = await generateSampleDatasetImages(presetId)
  const files = []

  for (const img of images.slice(0, 24)) {
    const res = await fetch(img.dataUrl)
    const buf = new Uint8Array(await res.arrayBuffer())
    files.push({ name: `${img.label}/${img.filename.replace('.png', '.jpg')}`, data: buf })
  }

  const encoder = new TextEncoder()
  const localParts = []
  const centralParts = []
  let offset = 0

  for (const f of files) {
    const nameBytes = encoder.encode(f.name)
    const crc = crc32(f.data)
    const lh = new ArrayBuffer(30 + nameBytes.length)
    const lv = new DataView(lh)
    lv.setUint32(0, 0x04034b50, true)
    lv.setUint16(4, 20, true)
    lv.setUint16(6, 0, true)
    lv.setUint16(8, 0, true) // stored
    lv.setUint16(10, 0, true)
    lv.setUint16(12, 0, true)
    lv.setUint32(14, crc, true)
    lv.setUint32(18, f.data.length, true)
    lv.setUint32(22, f.data.length, true)
    lv.setUint16(26, nameBytes.length, true)
    lv.setUint16(28, 0, true)
    new Uint8Array(lh, 30).set(nameBytes)

    const ch = new ArrayBuffer(46 + nameBytes.length)
    const cv = new DataView(ch)
    cv.setUint32(0, 0x02014b50, true)
    cv.setUint16(4, 20, true)
    cv.setUint16(6, 20, true)
    cv.setUint16(8, 0, true)
    cv.setUint16(10, 0, true)
    cv.setUint16(12, 0, true)
    cv.setUint16(14, 0, true)
    cv.setUint32(16, crc, true)
    cv.setUint32(20, f.data.length, true)
    cv.setUint32(24, f.data.length, true)
    cv.setUint16(28, nameBytes.length, true)
    cv.setUint16(30, 0, true)
    cv.setUint16(32, 0, true)
    cv.setUint16(34, 0, true)
    cv.setUint16(36, 0, true)
    cv.setUint32(38, 0, true)
    cv.setUint32(42, offset, true)
    new Uint8Array(ch, 46).set(nameBytes)

    localParts.push(new Uint8Array(lh), f.data)
    centralParts.push(new Uint8Array(ch))
    offset += 30 + nameBytes.length + f.data.length
  }

  const cdSize = centralParts.reduce((s, p) => s + p.length, 0)
  const eocd = new ArrayBuffer(22)
  const ev = new DataView(eocd)
  ev.setUint32(0, 0x06054b50, true)
  ev.setUint16(4, 0, true)
  ev.setUint16(6, 0, true)
  ev.setUint16(8, files.length, true)
  ev.setUint16(10, files.length, true)
  ev.setUint32(12, cdSize, true)
  ev.setUint32(16, offset, true)
  ev.setUint16(20, 0, true)

  return {
    filename: `${preset.id}_sample_dataset.zip`,
    blob: new Blob([...localParts, ...centralParts, new Uint8Array(eocd)], { type: 'application/zip' })
  }
}
