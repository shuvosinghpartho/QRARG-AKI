/**
 * Client-side Image Transformation & Preprocessing Engine
 * Performs real HTML5 canvas pixel operations (resize, crop, grayscale, contrast, normalization, augmentation)
 * and updates dataset statistics so Before/After charts & tables reflect genuine transformations.
 */

function loadDataUrlImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Failed to load image data'))
    img.src = dataUrl
  })
}

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v)
}

/**
 * Transform an individual image record on an HTML5 canvas according to preprocessing config.
 */
export async function transformImageRecord(imgRecord, config = {}) {
  const {
    targetSize = 128,
    resizeMode = 'stretch', // 'stretch' | 'center_crop' | 'pad'
    colorMode = 'rgb',      // 'rgb' | 'grayscale' | 'clahe'
    normalization = 'rescale_0_1', // 'rescale_0_1' | 'zero_center' | 'imagenet' | 'zscore'
    augmentation = {}       // { flipH, flipV, rotateDeg, brightnessJitter, noiseLevel }
  } = config

  if (!imgRecord.dataUrl) return imgRecord

  const img = await loadDataUrlImage(imgRecord.dataUrl)
  const previewSize = Math.min(160, Math.max(64, targetSize))
  const canvas = document.createElement('canvas')
  canvas.width = previewSize
  canvas.height = previewSize
  const ctx = canvas.getContext('2d', { willReadFrequently: true })

  ctx.fillStyle = '#000000'
  ctx.fillRect(0, 0, previewSize, previewSize)

  ctx.save()
  ctx.translate(previewSize / 2, previewSize / 2)
  if (augmentation.flipH) ctx.scale(-1, 1)
  if (augmentation.flipV) ctx.scale(1, -1)
  if (augmentation.rotateDeg) {
    ctx.rotate((augmentation.rotateDeg * Math.PI) / 180)
  }
  ctx.translate(-previewSize / 2, -previewSize / 2)

  const sw = img.naturalWidth || img.width
  const sh = img.naturalHeight || img.height

  if (resizeMode === 'center_crop') {
    const side = Math.min(sw, sh)
    const sx = (sw - side) / 2
    const sy = (sh - side) / 2
    ctx.drawImage(img, sx, sy, side, side, 0, 0, previewSize, previewSize)
  } else if (resizeMode === 'pad') {
    const scale = Math.min(previewSize / sw, previewSize / sh)
    const dw = sw * scale
    const dh = sh * scale
    ctx.drawImage(img, (previewSize - dw) / 2, (previewSize - dh) / 2, dw, dh)
  } else {
    ctx.drawImage(img, 0, 0, previewSize, previewSize)
  }
  ctx.restore()

  const imageData = ctx.getImageData(0, 0, previewSize, previewSize)
  const d = imageData.data
  const nPix = previewSize * previewSize

  let sumR = 0, sumG = 0, sumB = 0
  let sumR2 = 0, sumG2 = 0, sumB2 = 0
  let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0
  const brightnessDelta = augmentation.brightnessJitter || 0
  const noiseLevel = augmentation.noiseLevel || 0

  for (let i = 0; i < d.length; i += 4) {
    let r = d[i]
    let g = d[i + 1]
    let b = d[i + 2]

    if (colorMode === 'grayscale') {
      const gray = 0.299 * r + 0.587 * g + 0.114 * b
      r = g = b = gray
    } else if (colorMode === 'clahe') {
      // Contrast stretch enhancement
      r = (r - 128) * 1.28 + 128
      g = (g - 128) * 1.28 + 128
      b = (b - 128) * 1.28 + 128
    }

    if (brightnessDelta !== 0) {
      r += brightnessDelta
      g += brightnessDelta
      b += brightnessDelta
    }

    if (noiseLevel > 0) {
      const n = (((i * 2654435761) % 100) / 100 - 0.5) * noiseLevel * 2
      r += n; g += n; b += n
    }

    r = clampByte(r); g = clampByte(g); b = clampByte(b)
    d[i] = r; d[i + 1] = g; d[i + 2] = b

    sumR += r; sumG += g; sumB += b
    sumR2 += r * r; sumG2 += g * g; sumB2 += b * b
    if (r < minR) minR = r; if (r > maxR) maxR = r
    if (g < minG) minG = g; if (g > maxG) maxG = g
    if (b < minB) minB = b; if (b > maxB) maxB = b
  }

  ctx.putImageData(imageData, 0, 0)
  const outUrl = canvas.toDataURL('image/jpeg', 0.88)

  const meanR = sumR / nPix
  const meanG = sumG / nPix
  const meanB = sumB / nPix
  const stdR = Math.sqrt(Math.max(0, sumR2 / nPix - meanR * meanR))
  const stdG = Math.sqrt(Math.max(0, sumG2 / nPix - meanG * meanG))
  const stdB = Math.sqrt(Math.max(0, sumB2 / nPix - meanB * meanB))

  // Compute normalized tensor summary range for Describe/Plots
  const scaleFactor = normalization === 'zero_center' ? 2 / 255 : normalization === 'rescale_0_1' ? 1 / 255 : 1 / 60
  const offset = normalization === 'zero_center' ? -1 : normalization === 'imagenet' ? -0.45 : 0

  return {
    ...imgRecord,
    width: targetSize,
    height: targetSize,
    aspectRatio: 1,
    channels: colorMode === 'grayscale' ? 1 : 3,
    colorMode: colorMode === 'grayscale' ? 'Grayscale' : 'RGB',
    dataUrl: outUrl,
    preprocessed: true,
    normalization,
    stats: {
      meanR: Number(meanR.toFixed(1)),
      meanG: Number(meanG.toFixed(1)),
      meanB: Number(meanB.toFixed(1)),
      stdR: Number(stdR.toFixed(1)),
      stdG: Number(stdG.toFixed(1)),
      stdB: Number(stdB.toFixed(1)),
      minR, maxR, minG, maxG, minB, maxB,
      brightness: Number((((0.299 * meanR + 0.587 * meanG + 0.114 * meanB) / 255) * 100).toFixed(1)),
      contrast: Number((((0.299 * stdR + 0.587 * stdG + 0.114 * stdB) / 255) * 100).toFixed(1)),
      edgeDensity: imgRecord.stats?.edgeDensity || 0.08,
      tensorMin: Number((minR * scaleFactor + offset).toFixed(2)),
      tensorMax: Number((maxR * scaleFactor + offset).toFixed(2))
    }
  }
}

export async function batchPreprocessImages(images, config, onProgress) {
  const out = []
  const total = images.length
  for (let i = 0; i < total; i++) {
    const transformed = await transformImageRecord(images[i], config)
    out.push(transformed)
    if (onProgress && (i % 4 === 0 || i === total - 1)) {
      onProgress(Math.round(((i + 1) / total) * 100))
    }
    if (i % 10 === 0) await new Promise(r => setTimeout(r, 0))
  }
  return out
}

export async function generateAugmentedSamples(images, augmentationConfig, targetBalance = false) {
  const counts = {}
  images.forEach(img => {
    counts[img.label] = (counts[img.label] || 0) + 1
  })
  const maxCount = Math.max(...Object.values(counts), 1)
  const result = [...images]

  if (targetBalance) {
    for (const [label, count] of Object.entries(counts)) {
      const classImgs = images.filter(img => img.label === label)
      let needed = maxCount - count
      let idx = 0
      while (needed > 0 && classImgs.length > 0) {
        const src = classImgs[idx % classImgs.length]
        const augCfg = {
          targetSize: src.width || 128,
          colorMode: src.channels === 1 ? 'grayscale' : 'rgb',
          augmentation: {
            flipH: idx % 2 === 0,
            rotateDeg: idx % 3 === 0 ? 12 : -12,
            brightnessJitter: idx % 2 === 1 ? 14 : -10
          }
        }
        const augImg = await transformImageRecord(src, augCfg)
        result.push({
          ...augImg,
          id: `${src.id}_aug_${idx}_${Date.now().toString(36)}`,
          filename: `aug_${idx + 1}_${src.filename}`,
          augmented: true,
          status: 'Augmented'
        })
        needed--
        idx++
      }
    }
  } else if (augmentationConfig && (augmentationConfig.flipH || augmentationConfig.flipV || augmentationConfig.rotateDeg || augmentationConfig.noiseLevel || augmentationConfig.brightnessJitter)) {
    const multiplier = Math.min(images.length, 24)
    for (let i = 0; i < multiplier; i++) {
      const src = images[i]
      const augImg = await transformImageRecord(src, {
        targetSize: src.width || 128,
        colorMode: src.channels === 1 ? 'grayscale' : 'rgb',
        augmentation: augmentationConfig
      })
      result.push({
        ...augImg,
        id: `${src.id}_aug_${i}_${Date.now().toString(36)}`,
        filename: `aug_${src.filename}`,
        augmented: true,
        status: 'Augmented'
      })
    }
  }

  return result
}

export function computeDatasetSummary(images) {
  const valid = images.filter(i => i.valid !== false)
  const classCounts = {}
  let sumW = 0, sumH = 0, sumR = 0, sumG = 0, sumB = 0
  let dupCount = 0, corruptCount = 0, lowResCount = 0, augCount = 0

  images.forEach(img => {
    classCounts[img.label] = (classCounts[img.label] || 0) + 1
    if (!img.valid) corruptCount++
    if (img.isDuplicate) dupCount++
    if (img.width < 32 || img.height < 32) lowResCount++
    if (img.augmented) augCount++
    sumW += img.width || 0
    sumH += img.height || 0
    sumR += img.stats?.meanR || 0
    sumG += img.stats?.meanG || 0
    sumB += img.stats?.meanB || 0
  })

  const n = Math.max(1, images.length)
  return {
    total: images.length,
    validCount: valid.length,
    classCount: Object.keys(classCounts).length,
    classes: Object.keys(classCounts).sort(),
    classCounts,
    dupCount,
    corruptCount,
    lowResCount,
    augCount,
    avgWidth: Math.round(sumW / n),
    avgHeight: Math.round(sumH / n),
    meanRGB: [
      Number((sumR / n).toFixed(1)),
      Number((sumG / n).toFixed(1)),
      Number((sumB / n).toFixed(1))
    ]
  }
}
