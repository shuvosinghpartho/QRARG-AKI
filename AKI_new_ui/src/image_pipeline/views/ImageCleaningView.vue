<template>
  <ImagePipelineShell
    active-step="cleaning"
    brand-title="AKI IMAGE CLEAN"
    brand-icon="fa-broom"
    :show-auto-preprocess="true"
    :is-loading="isLoading"
    :loading-text="jobStatus"
    :toast-message="toastMessage"
    @open-auto-preprocess="showAutoModal = true"
    @theme-changed="isDarkTheme = $event"
  >
    <template #sidebar-tools>
      <div class="section-title hide-on-collapse">IMAGE CLEANING TOOLS</div>

      <!-- 1. Corrupt & Unreadable Check -->
      <div class="tool-item" :class="{ active: activeTool === 'corrupt' }">
        <div class="tool-header" @click="toggleTool('corrupt')">
          <i class="fa-solid fa-file-circle-xmark"></i>
          <span class="tool-label">Purge Corrupt Files</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'corrupt' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'corrupt' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="sub-label">Detected Corrupt: {{ afterSummary.corruptCount }}</div>
            <button class="btn-action primary-btn" @click="purgeCorrupt">Remove Corrupt Images</button>
          </div>
        </div>
      </div>

      <!-- 2. Duplicate Detection -->
      <div class="tool-item" :class="{ active: activeTool === 'duplicates' }">
        <div class="tool-header" @click="toggleTool('duplicates')">
          <i class="fa-solid fa-clone"></i>
          <span class="tool-label">Remove Duplicates</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'duplicates' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'duplicates' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Match Mode</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="dupMode">
                  <option value="exact">Exact Checksum + Perceptual dHash</option>
                  <option value="flagged">Flagged Duplicates Only ({{ afterSummary.dupCount }})</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action primary-btn" @click="removeDuplicates">Deduplicate Dataset</button>
          </div>
        </div>
      </div>

      <!-- 3. Rename Class Label -->
      <div class="tool-item" :class="{ active: activeTool === 'rename' }">
        <div class="tool-header" @click="toggleTool('rename')">
          <i class="fa-solid fa-tag"></i>
          <span class="tool-label">Rename Class Label</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'rename' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'rename' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Select Class</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="renameConfig.oldClass">
                  <option value="" disabled>Choose class...</option>
                  <option v-for="cls in afterSummary.classes" :key="cls" :value="cls">{{ cls }}</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <div class="input-group">
              <label class="sub-label">New Class Name</label>
              <input type="text" class="f-input" v-model="renameConfig.newClass" placeholder="e.g., Healthy" />
            </div>
            <button class="btn-action primary-btn" @click="renameClass">Apply Rename</button>
          </div>
        </div>
      </div>

      <!-- 4. Drop Class -->
      <div class="tool-item" :class="{ active: activeTool === 'dropclass' }">
        <div class="tool-header" @click="toggleTool('dropclass')">
          <i class="fa-solid fa-trash-can"></i>
          <span class="tool-label">Drop Class</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'dropclass' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'dropclass' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Select Class to Remove</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="dropClassTarget">
                  <option value="" disabled>Choose class...</option>
                  <option v-for="cls in afterSummary.classes" :key="cls" :value="cls">{{ cls }}</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action danger-btn" @click="dropClass">DELETE CLASS</button>
          </div>
        </div>
      </div>

      <!-- 5. Resolution Threshold -->
      <div class="tool-item" :class="{ active: activeTool === 'minres' }">
        <div class="tool-header" @click="toggleTool('minres')">
          <i class="fa-solid fa-compress"></i>
          <span class="tool-label">Min Resolution Check</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'minres' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'minres' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Minimum Width &amp; Height (px)</label>
              <input type="number" class="f-input" v-model.number="minResPx" min="16" max="1024" />
            </div>
            <button class="btn-action primary-btn" @click="purgeLowRes">Remove Low-Res Images</button>
          </div>
        </div>
      </div>
    </template>

    <template #sidebar-footer>
      <button class="nav-prev" @click="$router.push('/image-pipeline/preview')">
        <i class="fa-solid fa-arrow-left"></i>
        <span class="nav-btn-text">PREVIOUS</span>
      </button>
      <button class="nav-next" @click="$router.push('/image-pipeline/filtering')">
        <span class="nav-btn-text">NEXT STEP</span>
        <i class="fa-solid fa-arrow-right"></i>
      </button>
    </template>

    <!-- Dual Glass Panels: Before vs After Modification -->
    <div class="content-grid">
      <!-- BEFORE PANEL -->
      <div class="glass-panel">
        <div class="panel-head">
          <span class="panel-label" style="color: var(--aki-primary);">Before Modification</span>
          <span style="font-size: 0.78rem; opacity: 0.75;">{{ rawImages.length }} images · {{ rawSummary.classCount }} classes</span>
        </div>

        <div class="sub-tabs">
          <span class="tab" :class="{ active: tabLeft === 'preview' }" @click="tabLeft = 'preview'">Preview</span>
          <span class="tab" :class="{ active: tabLeft === 'info' }" @click="tabLeft = 'info'">Info</span>
          <span class="tab" :class="{ active: tabLeft === 'features' }" @click="tabLeft = 'features'">Classes</span>
          <span class="tab" :class="{ active: tabLeft === 'describe' }" @click="tabLeft = 'describe'">Describe</span>
        </div>

        <template v-if="tabLeft === 'preview'">
          <div class="image-grid">
            <div v-for="img in paginatedRaw" :key="img.id" class="image-tile">
              <div class="image-tile-thumb">
                <img v-if="img.dataUrl" :src="img.dataUrl" :alt="img.filename" />
                <span class="status-badge" :class="(img.status || 'Valid').toLowerCase()">{{ img.status }}</span>
              </div>
              <div class="image-tile-meta">
                <span class="tile-class-badge">{{ img.label }}</span>
                <span class="tile-filename" :title="img.filename">{{ img.filename }}</span>
                <span class="tile-dims">{{ img.width }}×{{ img.height }} · {{ img.colorMode }}</span>
              </div>
            </div>
          </div>
          <ImagePaginationBar
            :total-items="rawImages.length"
            v-model:currentPage="pageRaw"
            v-model:pageSize="sizeRaw"
            :is-dark-theme="isDarkTheme"
          />
        </template>

        <div v-if="tabLeft === 'info'" class="table-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td>Total Extracted Images</td><td>{{ rawSummary.total }}</td></tr>
              <tr><td>Valid Images</td><td>{{ rawSummary.validCount }}</td></tr>
              <tr><td>Duplicate Images</td><td>{{ rawSummary.dupCount }}</td></tr>
              <tr><td>Corrupt / Unreadable</td><td>{{ rawSummary.corruptCount }}</td></tr>
              <tr><td>Distinct Classes</td><td>{{ rawSummary.classCount }}</td></tr>
              <tr><td>Average Resolution</td><td>{{ rawSummary.avgWidth }} × {{ rawSummary.avgHeight }} px</td></tr>
            </tbody>
          </table>
        </div>

        <div v-if="tabLeft === 'features'" class="table-wrap">
          <table>
            <thead><tr><th>Class Label</th><th>Image Count</th><th>Share %</th></tr></thead>
            <tbody>
              <tr v-for="(cnt, cls) in rawSummary.classCounts" :key="cls">
                <td>{{ cls }}</td>
                <td>{{ cnt }}</td>
                <td>{{ ((cnt / Math.max(1, rawSummary.total)) * 100).toFixed(1) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="tabLeft === 'describe'" class="table-wrap">
          <table>
            <thead><tr><th>Channel</th><th>Dataset Mean (0-255)</th></tr></thead>
            <tbody>
              <tr><td>Red Channel (R)</td><td>{{ rawSummary.meanRGB[0] }}</td></tr>
              <tr><td>Green Channel (G)</td><td>{{ rawSummary.meanRGB[1] }}</td></tr>
              <tr><td>Blue Channel (B)</td><td>{{ rawSummary.meanRGB[2] }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- AFTER PANEL -->
      <div class="glass-panel">
        <div class="panel-head">
          <span class="panel-label" style="color: var(--aki-primary);">After Modification</span>
          <span style="font-size: 0.78rem; opacity: 0.75;">{{ modifiedImages.length }} images · {{ afterSummary.classCount }} classes</span>
        </div>

        <div class="sub-tabs">
          <span class="tab" :class="{ active: tabRight === 'preview' }" @click="tabRight = 'preview'">Preview</span>
          <span class="tab" :class="{ active: tabRight === 'info' }" @click="tabRight = 'info'">Info</span>
          <span class="tab" :class="{ active: tabRight === 'features' }" @click="tabRight = 'features'">Classes</span>
          <span class="tab" :class="{ active: tabRight === 'describe' }" @click="tabRight = 'describe'">Describe</span>
        </div>

        <template v-if="tabRight === 'preview'">
          <div class="image-grid">
            <div v-for="img in paginatedMod" :key="img.id" class="image-tile">
              <div class="image-tile-thumb">
                <img v-if="img.dataUrl" :src="img.dataUrl" :alt="img.filename" />
                <span class="status-badge" :class="(img.status || 'Valid').toLowerCase()">{{ img.status }}</span>
              </div>
              <div class="image-tile-meta">
                <span class="tile-class-badge">{{ img.label }}</span>
                <span class="tile-filename" :title="img.filename">{{ img.filename }}</span>
                <span class="tile-dims">{{ img.width }}×{{ img.height }} · {{ img.colorMode }}</span>
              </div>
            </div>
          </div>
          <ImagePaginationBar
            :total-items="modifiedImages.length"
            v-model:currentPage="pageMod"
            v-model:pageSize="sizeMod"
            :is-dark-theme="isDarkTheme"
          />
        </template>

        <div v-if="tabRight === 'info'" class="table-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td>Active Images</td><td>{{ afterSummary.total }}</td></tr>
              <tr><td>Valid Images</td><td>{{ afterSummary.validCount }}</td></tr>
              <tr><td>Duplicate Images Remaining</td><td>{{ afterSummary.dupCount }}</td></tr>
              <tr><td>Corrupt Remaining</td><td>{{ afterSummary.corruptCount }}</td></tr>
              <tr><td>Distinct Classes</td><td>{{ afterSummary.classCount }}</td></tr>
              <tr><td>Average Resolution</td><td>{{ afterSummary.avgWidth }} × {{ afterSummary.avgHeight }} px</td></tr>
            </tbody>
          </table>
        </div>

        <div v-if="tabRight === 'features'" class="table-wrap">
          <table>
            <thead><tr><th>Class Label</th><th>Image Count</th><th>Share %</th></tr></thead>
            <tbody>
              <tr v-for="(cnt, cls) in afterSummary.classCounts" :key="cls">
                <td>{{ cls }}</td>
                <td>{{ cnt }}</td>
                <td>{{ ((cnt / Math.max(1, afterSummary.total)) * 100).toFixed(1) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-if="tabRight === 'describe'" class="table-wrap">
          <table>
            <thead><tr><th>Channel</th><th>Dataset Mean (0-255)</th></tr></thead>
            <tbody>
              <tr><td>Red Channel (R)</td><td>{{ afterSummary.meanRGB[0] }}</td></tr>
              <tr><td>Green Channel (G)</td><td>{{ afterSummary.meanRGB[1] }}</td></tr>
              <tr><td>Blue Channel (B)</td><td>{{ afterSummary.meanRGB[2] }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <ImageAutoPreprocessModal
      v-if="showAutoModal"
      @close="showAutoModal = false"
      @completed="onAutoCompleted"
    />
  </ImagePipelineShell>
</template>

<script>
import ImagePipelineShell from '../components/ImagePipelineShell.vue'
import ImageAutoPreprocessModal from '../components/ImageAutoPreprocessModal.vue'
import ImagePaginationBar from '../components/ImagePaginationBar.vue'
import {
  initImagePipelineStore,
  getActiveImageProject,
  commitModifiedImages
} from '../store/imagePipelineStore.js'
import { computeDatasetSummary } from '../utils/imageProcessor.js'

export default {
  name: 'ImageCleaningView',
  components: { ImagePipelineShell, ImageAutoPreprocessModal, ImagePaginationBar },
  data() {
    return {
      isDarkTheme: true,
      isLoading: false,
      jobStatus: '',
      toastMessage: '',
      showAutoModal: false,
      activeTool: 'duplicates',
      tabLeft: 'preview',
      tabRight: 'preview',
      rawImages: [],
      modifiedImages: [],
      pageRaw: 1,
      sizeRaw: 12,
      pageMod: 1,
      sizeMod: 12,
      dupMode: 'exact',
      renameConfig: { oldClass: '', newClass: '' },
      dropClassTarget: '',
      minResPx: 32
    }
  },
  computed: {
    rawSummary() { return computeDatasetSummary(this.rawImages) },
    afterSummary() { return computeDatasetSummary(this.modifiedImages) },
    paginatedRaw() {
      const s = (this.pageRaw - 1) * this.sizeRaw
      return this.rawImages.slice(s, s + this.sizeRaw)
    },
    paginatedMod() {
      const s = (this.pageMod - 1) * this.sizeMod
      return this.modifiedImages.slice(s, s + this.sizeMod)
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'
    await initImagePipelineStore()
    this.syncFromStore()
  },
  methods: {
    syncFromStore() {
      const proj = getActiveImageProject()
      if (!proj) {
        this.$router.push('/image-pipeline')
        return
      }
      this.rawImages = proj.raw_images || []
      this.modifiedImages = (proj.active_dataset === 'raw' ? proj.raw_images : proj.modified_images) || []
    },
    toggleTool(t) {
      this.activeTool = this.activeTool === t ? '' : t
    },
    notify(msg) {
      this.toastMessage = msg
      setTimeout(() => { this.toastMessage = '' }, 3200)
    },
    async purgeCorrupt() {
      const next = this.modifiedImages.filter(i => i.valid !== false)
      const removed = this.modifiedImages.length - next.length
      await commitModifiedImages(next, 'Cleaning', `Removed ${removed} corrupt images.`)
      this.syncFromStore()
      this.pageMod = 1
      this.notify(`Purged ${removed} corrupt image(s).`)
    },
    async removeDuplicates() {
      const seen = new Set()
      const next = []
      for (const img of this.modifiedImages) {
        if (img.isDuplicate) continue
        const key = this.dupMode === 'exact' ? (img.hash || img.dHash || img.filename) : img.id
        if (this.dupMode === 'exact' && seen.has(key)) continue
        seen.add(key)
        next.push(img)
      }
      const removed = this.modifiedImages.length - next.length
      await commitModifiedImages(next, 'Cleaning', `Deduplicated ${removed} duplicate images.`)
      this.syncFromStore()
      this.pageMod = 1
      this.notify(`Removed ${removed} duplicate image(s).`)
    },
    async renameClass() {
      if (!this.renameConfig.oldClass || !this.renameConfig.newClass.trim()) {
        alert('Select a class and enter a new class name.')
        return
      }
      const target = this.renameConfig.oldClass
      const newName = this.renameConfig.newClass.trim()
      const next = this.modifiedImages.map(img =>
        img.label === target ? { ...img, label: newName } : img
      )
      await commitModifiedImages(next, 'Cleaning', `Renamed class "${target}" -> "${newName}".`)
      this.renameConfig = { oldClass: '', newClass: '' }
      this.syncFromStore()
      this.notify(`Renamed class "${target}" to "${newName}".`)
    },
    async dropClass() {
      if (!this.dropClassTarget) {
        alert('Select a class to drop.')
        return
      }
      const next = this.modifiedImages.filter(img => img.label !== this.dropClassTarget)
      const removed = this.modifiedImages.length - next.length
      await commitModifiedImages(next, 'Cleaning', `Dropped class "${this.dropClassTarget}" (${removed} images).`)
      this.dropClassTarget = ''
      this.syncFromStore()
      this.pageMod = 1
      this.notify(`Dropped class (${removed} images removed).`)
    },
    async purgeLowRes() {
      const minPx = Number(this.minResPx) || 32
      const next = this.modifiedImages.filter(img => img.width >= minPx && img.height >= minPx)
      const removed = this.modifiedImages.length - next.length
      await commitModifiedImages(next, 'Cleaning', `Removed ${removed} images smaller than ${minPx}x${minPx}.`)
      this.syncFromStore()
      this.pageMod = 1
      this.notify(`Removed ${removed} low-resolution image(s) < ${minPx}px.`)
    },
    onAutoCompleted() {
      this.syncFromStore()
      this.notify('Auto Image Preprocessing applied!')
    }
  }
}
</script>
