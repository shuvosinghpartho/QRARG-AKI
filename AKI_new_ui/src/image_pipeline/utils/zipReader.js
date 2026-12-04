/**
 * Pure-JS PKZIP archive reader using Web Streams API (DecompressionStream('deflate-raw')).
 * Extracts image files from uploaded .zip archives without extra npm dependencies.
 */

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.gif'])
const SPLIT_DIR_NAMES = new Set(['train', 'training', 'val', 'valid', 'validation', 'test', 'testing'])
const IGNORED_PATH_PARTS = ['__macosx', '.ds_store', 'thumbs.db']

function readUint16LE(view, offset) {
  return view.getUint16(offset, true)
}

function readUint32LE(view, offset) {
  return view.getUint32(offset, true)
}

function decodeText(bytes) {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes)
}

async function inflateRaw(compressedBytes) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('This browser does not support DecompressionStream for compressed ZIP entries.')
  }
  const ds = new DecompressionStream('deflate-raw')
  const writer = ds.writable.getWriter()
  writer.write(compressedBytes)
  writer.close()

  const reader = ds.readable.getReader()
  const chunks = []
  let totalLength = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    totalLength += value.byteLength
  }
  const out = new Uint8Array(totalLength)
  let pos = 0
  for (const chunk of chunks) {
    out.set(chunk, pos)
    pos += chunk.byteLength
  }
  return out
}

function findEndOfCentralDirectory(bytes) {
  const minOffset = Math.max(0, bytes.length - 65557)
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      return i
    }
  }
  return -1
}

function isIgnoredEntry(pathStr) {
  const lower = pathStr.toLowerCase()
  const parts = lower.split('/').filter(Boolean)
  if (parts.length === 0) return true
  const base = parts[parts.length - 1]
  if (base.startsWith('._')) return true
  return parts.some(p => IGNORED_PATH_PARTS.includes(p))
}

function getExtension(filename) {
  const idx = filename.lastIndexOf('.')
  return idx >= 0 ? filename.slice(idx).toLowerCase() : ''
}

function getMimeType(ext) {
  switch (ext) {
    case '.png': return 'image/png'
    case '.jpg':
    case '.jpeg': return 'image/jpeg'
    case '.webp': return 'image/webp'
    case '.bmp': return 'image/bmp'
    case '.gif': return 'image/gif'
    default: return 'application/octet-stream'
  }
}

function parseCsvLabels(csvText) {
  const map = {}
  const lines = csvText.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (lines.length < 2) return map
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase())
  const fileIdx = headers.findIndex(h => ['filename', 'file', 'image', 'img', 'path', 'id'].includes(h))
  const labelIdx = headers.findIndex(h => ['label', 'class', 'category', 'target', 'diagnosis'].includes(h))
  if (fileIdx === -1 || labelIdx === -1) return map

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map(c => c.trim().replace(/^"|"$/g, ''))
    if (cols[fileIdx] && cols[labelIdx]) {
      const base = cols[fileIdx].split('/').pop()
      map[cols[fileIdx]] = cols[labelIdx]
      map[base] = cols[labelIdx]
    }
  }
  return map
}

function inferLabelAndSplit(relPath, csvLabelMap) {
  const parts = relPath.split('/').filter(Boolean)
  const filename = parts[parts.length - 1] || relPath
  let splitHint = null
  let inferredLabel = null

  if (csvLabelMap[relPath] || csvLabelMap[filename]) {
    inferredLabel = csvLabelMap[relPath] || csvLabelMap[filename]
  }

  const dirs = parts.slice(0, -1)
  for (const d of dirs) {
    if (SPLIT_DIR_NAMES.has(d.toLowerCase())) {
      const lower = d.toLowerCase()
      if (lower.startsWith('train')) splitHint = 'train'
      else if (lower.startsWith('val')) splitHint = 'val'
      else if (lower.startsWith('test')) splitHint = 'test'
    }
  }

  if (!inferredLabel && dirs.length > 0) {
    // Prefer deepest folder that is not a generic split folder
    for (let i = dirs.length - 1; i >= 0; i--) {
      if (!SPLIT_DIR_NAMES.has(dirs[i].toLowerCase())) {
        inferredLabel = dirs[i]
        break
      }
    }
  }

  if (!inferredLabel) {
    // Fallback: try filename prefix like "cat_01.jpg" or "normal-12.png"
    const stem = filename.replace(/\.[^.]+$/, '')
    const match = stem.match(/^([a-zA-Z][a-zA-Z0-9 _-]{1,24}?)[_-]\d+$/)
    inferredLabel = match ? match[1] : 'Unlabeled'
  }

  return { filename, label: inferredLabel, splitHint }
}

function hashUint8Array(bytes) {
  let h = 2166136261
  const step = Math.max(1, Math.floor(bytes.length / 512))
  for (let i = 0; i < bytes.length; i += step) {
    h ^= bytes[i]
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(16).padStart(8, '0') + '-' + bytes.length
}

function analyzeImagePixels(imgElement, thumbMaxSize = 144, featureSize = 32) {
  const natW = imgElement.naturalWidth || imgElement.width || 0
  const natH = imgElement.naturalHeight || imgElement.height || 0
  if (natW <= 0 || natH <= 0) {
    return { valid: false }
  }

  // Thumbnail canvas
  const scale = Math.min(1, thumbMaxSize / Math.max(natW, natH))
  const tw = Math.max(1, Math.round(natW * scale))
  const th = Math.max(1, Math.round(natH * scale))
  const thumbCanvas = document.createElement('canvas')
  thumbCanvas.width = tw
  thumbCanvas.height = th
  const tCtx = thumbCanvas.getContext('2d')
  tCtx.drawImage(imgElement, 0, 0, tw, th)
  const dataUrl = thumbCanvas.toDataURL('image/jpeg', 0.86)

  // Feature extraction canvas (32x32)
  const featCanvas = document.createElement('canvas')
  featCanvas.width = featureSize
  featCanvas.height = featureSize
  const fCtx = featCanvas.getContext('2d', { willReadFrequently: true })
  fCtx.drawImage(imgElement, 0, 0, featureSize, featureSize)
  const pixels = fCtx.getImageData(0, 0, featureSize, featureSize).data

  const nPix = featureSize * featureSize
  let sumR = 0, sumG = 0, sumB = 0
  let sumR2 = 0, sumG2 = 0, sumB2 = 0
  let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0
  let isGrayscale = true
  let hasAlpha = false

  // Build 8-bin histograms per channel + 4x4 spatial luminance grid
  const histR = new Array(8).fill(0)
  const histG = new Array(8).fill(0)
  const histB = new Array(8).fill(0)
  const gridEnergy = new Array(16).fill(0)
  const gridCount = new Array(16).fill(0)
  let edgeSum = 0

  for (let y = 0; y < featureSize; y++) {
    for (let x = 0; x < featureSize; x++) {
      const idx = (y * featureSize + x) * 4
      const r = pixels[idx]
      const g = pixels[idx + 1]
      const b = pixels[idx + 2]
      const a = pixels[idx + 3]

      if (a < 250) hasAlpha = true
      if (Math.abs(r - g) > 3 || Math.abs(g - b) > 3) isGrayscale = false

      sumR += r; sumG += g; sumB += b
      sumR2 += r * r; sumG2 += g * g; sumB2 += b * b
      if (r < minR) minR = r; if (r > maxR) maxR = r
      if (g < minG) minG = g; if (g > maxG) maxG = g
      if (b < minB) minB = b; if (b > maxB) maxB = b

      histR[Math.min(7, r >> 5)]++
      histG[Math.min(7, g >> 5)]++
      histB[Math.min(7, b >> 5)]++

      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255
      const gx = Math.min(3, Math.floor((x / featureSize) * 4))
      const gy = Math.min(3, Math.floor((y / featureSize) * 4))
      const cell = gy * 4 + gx
      gridEnergy[cell] += lum
      gridCount[cell]++

      if (x > 0 && y > 0) {
        const leftIdx = (y * featureSize + (x - 1)) * 4
        const topIdx = ((y - 1) * featureSize + x) * 4
        const lumL = (0.299 * pixels[leftIdx] + 0.587 * pixels[leftIdx + 1] + 0.114 * pixels[leftIdx + 2]) / 255
        const lumT = (0.299 * pixels[topIdx] + 0.587 * pixels[topIdx + 1] + 0.114 * pixels[topIdx + 2]) / 255
        edgeSum += Math.abs(lum - lumL) + Math.abs(lum - lumT)
      }
    }
  }

  const meanR = sumR / nPix
  const meanG = sumG / nPix
  const meanB = sumB / nPix
  const stdR = Math.sqrt(Math.max(0, sumR2 / nPix - meanR * meanR))
  const stdG = Math.sqrt(Math.max(0, sumG2 / nPix - meanG * meanG))
  const stdB = Math.sqrt(Math.max(0, sumB2 / nPix - meanB * meanB))
  const brightness = (0.299 * meanR + 0.587 * meanG + 0.114 * meanB) / 255
  const contrast = (0.299 * stdR + 0.587 * stdG + 0.114 * stdB) / 255
  const edgeDensity = edgeSum / nPix

  // Normalized 43-dim descriptor for CNN feature training & similarity
  const descriptor = [
    meanR / 255, meanG / 255, meanB / 255,
    stdR / 128, stdG / 128, stdB / 128,
    brightness, contrast, edgeDensity,
    natW / Math.max(natW, natH), natH / Math.max(natW, natH),
    ...histR.map(v => v / nPix),
    ...histG.map(v => v / nPix),
    ...histB.map(v => v / nPix),
    ...gridEnergy.map((v, i) => (gridCount[i] ? v / gridCount[i] : 0))
  ]

  // Compute perceptual 8x8 grayscale dHash for near-duplicate detection
  let dHash = ''
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 7; x++) {
      const px = Math.floor((x / 8) * featureSize)
      const py = Math.floor((y / 8) * featureSize)
      const nx = Math.floor(((x + 1) / 8) * featureSize)
      const i1 = (py * featureSize + px) * 4
      const i2 = (py * featureSize + nx) * 4
      const l1 = pixels[i1] + pixels[i1 + 1] + pixels[i1 + 2]
      const l2 = pixels[i2] + pixels[i2 + 1] + pixels[i2 + 2]
      dHash += l1 > l2 ? '1' : '0'
    }
  }

  return {
    valid: true,
    width: natW,
    height: natH,
    aspectRatio: Number((natW / natH).toFixed(3)),
    channels: isGrayscale ? 1 : (hasAlpha ? 4 : 3),
    colorMode: isGrayscale ? 'Grayscale' : (hasAlpha ? 'RGBA' : 'RGB'),
    dataUrl,
    dHash,
    descriptor,
    stats: {
      meanR: Number(meanR.toFixed(1)),
      meanG: Number(meanG.toFixed(1)),
      meanB: Number(meanB.toFixed(1)),
      stdR: Number(stdR.toFixed(1)),
      stdG: Number(stdG.toFixed(1)),
      stdB: Number(stdB.toFixed(1)),
      minR, maxR, minG, maxG, minB, maxB,
      brightness: Number((brightness * 100).toFixed(1)),
      contrast: Number((contrast * 100).toFixed(1)),
      edgeDensity: Number(edgeDensity.toFixed(3))
    }
  }
}

async function decodeImageBytes(bytes, mimeType) {
  const blob = new Blob([bytes], { type: mimeType })
  const url = URL.createObjectURL(blob)
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image()
      image.onload = () => resolve(image)
      image.onerror = () => reject(new Error('Corrupt or unsupported image'))
      image.src = url
    })
    return analyzeImagePixels(img)
  } catch {
    return { valid: false }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Parse a File (.zip) and extract image records with metadata, thumbnails, and descriptors.
 */
export async function parseImageZipFile(file, onProgress) {
  const buffer = await file.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  const view = new DataView(buffer)

  const eocdOffset = findEndOfCentralDirectory(bytes)
  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP file: End of Central Directory signature not found.')
  }

  const totalEntries = readUint16LE(view, eocdOffset + 10)
  const cdOffset = readUint32LE(view, eocdOffset + 16)

  const entries = []
  let ptr = cdOffset
  for (let i = 0; i < totalEntries && ptr + 46 <= bytes.length; i++) {
    const sig = readUint32LE(view, ptr)
    if (sig !== 0x02014b50) break

    const method = readUint16LE(view, ptr + 10)
    const compressedSize = readUint32LE(view, ptr + 20)
    const uncompressedSize = readUint32LE(view, ptr + 24)
    const nameLen = readUint16LE(view, ptr + 28)
    const extraLen = readUint16LE(view, ptr + 30)
    const commentLen = readUint16LE(view, ptr + 32)
    const localHeaderOffset = readUint32LE(view, ptr + 42)

    const nameBytes = bytes.slice(ptr + 46, ptr + 46 + nameLen)
    const entryName = decodeText(nameBytes)
    ptr += 46 + nameLen + extraLen + commentLen

    if (entryName.endsWith('/') || isIgnoredEntry(entryName)) continue

    entries.push({
      name: entryName,
      method,
      compressedSize,
      uncompressedSize,
      localHeaderOffset
    })
  }

  const extractBytes = async (entry) => {
    const lh = entry.localHeaderOffset
    if (readUint32LE(view, lh) !== 0x04034b50) {
      throw new Error(`Invalid local file header for ${entry.name}`)
    }
    const lhNameLen = readUint16LE(view, lh + 26)
    const lhExtraLen = readUint16LE(view, lh + 28)
    const dataStart = lh + 30 + lhNameLen + lhExtraLen
    const slice = bytes.slice(dataStart, dataStart + entry.compressedSize)

    if (entry.method === 0) return slice
    if (entry.method === 8) return await inflateRaw(slice)
    throw new Error(`Unsupported ZIP compression method ${entry.method} for ${entry.name}`)
  }

  // Check if any CSV label file is present inside the ZIP
  let csvLabelMap = {}
  for (const entry of entries) {
    if (entry.name.toLowerCase().endsWith('.csv')) {
      try {
        const csvBytes = await extractBytes(entry)
        csvLabelMap = { ...csvLabelMap, ...parseCsvLabels(decodeText(csvBytes)) }
      } catch {
        // Ignore unreadable CSV
      }
    }
  }

  const imageEntries = entries.filter(e => IMAGE_EXTENSIONS.has(getExtension(e.name)))
  if (imageEntries.length === 0) {
    throw new Error('No supported images (.png, .jpg, .jpeg, .webp, .bmp, .gif) found inside the ZIP archive.')
  }

  // Cap decoded entries at 600 to keep browser responsive while preserving realistic batch sizes
  const maxDecode = Math.min(imageEntries.length, 600)
  const seenHashes = new Set()
  const images = []

  for (let i = 0; i < maxDecode; i++) {
    const entry = imageEntries[i]
    const ext = getExtension(entry.name)
    const { filename, label, splitHint } = inferLabelAndSplit(entry.name, csvLabelMap)

    let rawBytes
    let decoded = { valid: false }
    let fileHash = ''
    try {
      rawBytes = await extractBytes(entry)
      fileHash = hashUint8Array(rawBytes)
      decoded = await decodeImageBytes(rawBytes, getMimeType(ext))
    } catch {
      decoded = { valid: false }
    }

    const isExactDup = fileHash ? seenHashes.has(fileHash) : false
    if (fileHash) seenHashes.add(fileHash)

    const status = !decoded.valid
      ? 'Corrupt'
      : isExactDup
        ? 'Duplicate'
        : (decoded.width < 32 || decoded.height < 32)
          ? 'Low-Res'
          : 'Valid'

    images.push({
      id: `img_${i + 1}_${Date.now().toString(36)}`,
      filename,
      path: entry.name,
      label,
      splitHint,
      format: ext.replace('.', '').toUpperCase(),
      sizeKB: Number(((rawBytes ? rawBytes.byteLength : entry.uncompressedSize) / 1024).toFixed(1)),
      width: decoded.width || 0,
      height: decoded.height || 0,
      aspectRatio: decoded.aspectRatio || 0,
      channels: decoded.channels || 0,
      colorMode: decoded.colorMode || 'Unknown',
      valid: decoded.valid,
      isDuplicate: isExactDup,
      status,
      hash: fileHash || decoded.dHash || '',
      dHash: decoded.dHash || '',
      dataUrl: decoded.dataUrl || '',
      descriptor: decoded.descriptor || [],
      stats: decoded.stats || {
        meanR: 0, meanG: 0, meanB: 0,
        stdR: 0, stdG: 0, stdB: 0,
        minR: 0, maxR: 0, minG: 0, maxG: 0, minB: 0, maxB: 0,
        brightness: 0, contrast: 0, edgeDensity: 0
      },
      preprocessed: false,
      augmented: false
    })

    if (onProgress && (i % 5 === 0 || i === maxDecode - 1)) {
      onProgress(Math.round(((i + 1) / maxDecode) * 100), i + 1, maxDecode)
    }
  }

  return {
    images,
    totalInZip: imageEntries.length,
    decodedCount: images.length
  }
}

export { analyzeImagePixels, decodeImageBytes }
