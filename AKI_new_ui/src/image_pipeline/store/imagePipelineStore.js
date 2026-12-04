/**
 * Reactive Store + IndexedDB Persistence for the Image Pipeline (Explore CNNs).
 * Mirrors the Data Analytics Pipeline project/dataset/runs/deployed_model structure
 * completely inside src/image_pipeline/ without touching AKI_Backend or existing code.
 */
import { reactive } from 'vue'
import { computeDatasetSummary } from '../utils/imageProcessor.js'

const DB_NAME = 'aki_image_pipeline_db'
const DB_VERSION = 1
const STORE_NAME = 'projects'
const ACTIVE_KEY = 'aki_img_active_project_id'

function openDB() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      resolve(null)
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function idbGetAll() {
  const db = await openDB()
  if (!db) return []
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const store = tx.objectStore(STORE_NAME)
    const req = store.getAll()
    req.onsuccess = () => resolve(req.result || [])
    req.onerror = () => reject(req.error)
  })
}

async function idbPut(project) {
  const db = await openDB()
  if (!db) return
  // Strip any circular refs / Vue reactive proxies before storing in IndexedDB
  const plain = JSON.parse(JSON.stringify(project))
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const req = store.put(plain)
    req.onsuccess = () => resolve()
    req.onerror = () => reject(req.error)
  })
}

export const imagePipelineState = reactive({
  initialized: false,
  projects: [],
  activeProjectId: localStorage.getItem(ACTIVE_KEY) || ''
})

export async function initImagePipelineStore() {
  if (imagePipelineState.initialized && imagePipelineState.projects.length > 0) {
    return imagePipelineState.projects
  }
  try {
    const saved = await idbGetAll()
    saved.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    imagePipelineState.projects = saved
    if (!imagePipelineState.activeProjectId && saved.length > 0) {
      imagePipelineState.activeProjectId = saved[0].id
      localStorage.setItem(ACTIVE_KEY, saved[0].id)
    }
  } catch (err) {
    console.warn('IndexedDB unavailable for image pipeline store:', err)
  }
  imagePipelineState.initialized = true
  return imagePipelineState.projects
}

export function getActiveImageProject() {
  if (!imagePipelineState.activeProjectId) return null
  return imagePipelineState.projects.find(p => p.id === imagePipelineState.activeProjectId) || null
}

export function setActiveImageProject(projectId) {
  imagePipelineState.activeProjectId = projectId
  localStorage.setItem(ACTIVE_KEY, projectId)
}

export async function createImageProject({
  project_name,
  description = '',
  problem_type = 'Image Classification',
  images = []
}) {
  await initImagePipelineStore()
  const id = `imgproj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const clonedRaw = JSON.parse(JSON.stringify(images))
  const clonedMod = JSON.parse(JSON.stringify(images))

  const project = {
    id,
    project_name,
    description,
    problem_type,
    active_dataset: 'raw',
    raw_images: clonedRaw,
    modified_images: clonedMod,
    saved_modified_images: null,
    preprocess_config: {
      targetSize: 128,
      resizeMode: 'stretch',
      colorMode: 'rgb',
      normalization: 'rescale_0_1',
      trainSplit: 70,
      valSplit: 15,
      testSplit: 15
    },
    operations_log: [
      {
        step: 'Ingestion',
        detail: `Loaded ${images.length} images across ${computeDatasetSummary(images).classCount} classes.`,
        timestamp: new Date().toISOString()
      }
    ],
    runs: {},
    deployed_model: null,
    created_at: new Date().toISOString()
  }

  imagePipelineState.projects.unshift(project)
  setActiveImageProject(id)
  await idbPut(project)
  return project
}

export async function updateActiveImageProject(mutatorFn) {
  const proj = getActiveImageProject()
  if (!proj) return null
  mutatorFn(proj)
  await idbPut(proj)
  return proj
}

export async function switchImageDatasetVersion(version) {
  const proj = getActiveImageProject()
  if (!proj) return null

  if (version === 'raw') {
    if (proj.modified_images && proj.modified_images.length > 0) {
      proj.saved_modified_images = JSON.parse(JSON.stringify(proj.modified_images))
    }
    proj.modified_images = JSON.parse(JSON.stringify(proj.raw_images))
    proj.active_dataset = 'raw'
    proj.operations_log.push({
      step: 'Reset',
      detail: 'Activated Raw Dataset (original images restored).',
      timestamp: new Date().toISOString()
    })
  } else {
    if (proj.saved_modified_images && proj.saved_modified_images.length > 0) {
      proj.modified_images = JSON.parse(JSON.stringify(proj.saved_modified_images))
    }
    proj.active_dataset = 'modified'
    proj.operations_log.push({
      step: 'Restore',
      detail: 'Restored Modified Dataset with saved transformations.',
      timestamp: new Date().toISOString()
    })
  }

  await idbPut(proj)
  return proj
}

export async function commitModifiedImages(newImages, logCategory, logDetail, extraConfig = null) {
  return await updateActiveImageProject((proj) => {
    const copy = JSON.parse(JSON.stringify(newImages))
    proj.modified_images = copy
    proj.saved_modified_images = copy
    proj.active_dataset = 'modified'
    if (extraConfig) {
      proj.preprocess_config = { ...proj.preprocess_config, ...extraConfig }
    }
    proj.operations_log.push({
      step: logCategory,
      detail: logDetail,
      timestamp: new Date().toISOString()
    })
  })
}

export async function saveTrainingRunToImageProject(runName, runData) {
  return await updateActiveImageProject((proj) => {
    if (!proj.runs) proj.runs = {}
    proj.runs[runName] = JSON.parse(JSON.stringify(runData))
  })
}

export async function deployCNNModelToProject(deployedInfo) {
  return await updateActiveImageProject((proj) => {
    proj.deployed_model = JSON.parse(JSON.stringify(deployedInfo))
  })
}

export function getActiveImagesList(proj) {
  if (!proj) return []
  if (proj.active_dataset === 'raw') {
    return proj.raw_images || []
  }
  return proj.modified_images || proj.raw_images || []
}
