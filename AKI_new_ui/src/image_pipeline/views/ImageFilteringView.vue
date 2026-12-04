<template>
  <ImagePipelineShell
    active-step="filtering"
    brand-title="AKI IMAGE FILTER"
    brand-icon="fa-filter"
    :show-auto-preprocess="true"
    :is-loading="isLoading"
    :loading-text="jobStatus"
    :toast-message="toastMessage"
    @open-auto-preprocess="showAutoModal = true"
    @theme-changed="isDarkTheme = $event"
  >
    <template #sidebar-tools>
      <div class="section-title hide-on-collapse">FILTERING TOOLS</div>

      <!-- 1. Resolution Filter -->
      <div class="tool-item" :class="{ active: activeTool === 'resolution' }">
        <div class="tool-header" @click="toggleTool('resolution')">
          <i class="fa-solid fa-up-right-and-down-left-from-center"></i>
          <span class="tool-label">Resolution Filter</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'resolution' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'resolution' ? '480px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Min Width (px)</label>
              <input type="number" class="f-input" v-model="resFilter.minW" placeholder="e.g. 64" />
            </div>
            <div class="input-group">
              <label class="sub-label">Max Width (px)</label>
              <input type="number" class="f-input" v-model="resFilter.maxW" placeholder="e.g. 1024" />
            </div>
            <div class="input-group">
              <label class="sub-label">Min Height (px)</label>
              <input type="number" class="f-input" v-model="resFilter.minH" placeholder="e.g. 64" />
            </div>
            <button class="btn-action primary-btn" @click="applyResolutionFilter">Apply Resolution Filter</button>
          </div>
        </div>
      </div>

      <!-- 2. Class Selection Filter -->
      <div class="tool-item" :class="{ active: activeTool === 'classes' }">
        <div class="tool-header" @click="toggleTool('classes')">
          <i class="fa-solid fa-layer-group"></i>
          <span class="tool-label">Class Filter</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'classes' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'classes' ? '480px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <label class="sub-label">Select Classes to Keep</label>
            <div class="class-checklist">
              <label v-for="cls in afterSummary.classes" :key="cls" class="chk-row">
                <input type="checkbox" :value="cls" v-model="selectedClasses" />
                <span>{{ cls }} ({{ afterSummary.classCounts[cls] }})</span>
              </label>
            </div>
            <button class="btn-action primary-btn" @click="applyClassFilter">Keep Selected Classes</button>
          </div>
        </div>
      </div>

      <!-- 3. Cap Samples Per Class -->
      <div class="tool-item" :class="{ active: activeTool === 'cap' }">
        <div class="tool-header" @click="toggleTool('cap')">
          <i class="fa-solid fa-scale-balanced"></i>
          <span class="tool-label">Cap Samples / Class</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'cap' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'cap' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Max Images Per Class</label>
              <input type="number" class="f-input" v-model.number="maxPerClass" min="2" max="500" />
            </div>
            <button class="btn-action primary-btn" @click="applySampleCap">Apply Class Cap</button>
          </div>
        </div>
      </div>

      <!-- 4. Format & Channel Filter -->
      <div class="tool-item" :class="{ active: activeTool === 'format' }">
        <div class="tool-header" @click="toggleTool('format')">
          <i class="fa-solid fa-palette"></i>
          <span class="tool-label">Color / Format Filter</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'format' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'format' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Color Mode</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="colorFilter">
                  <option value="ALL">All Color Modes</option>
                  <option value="RGB">RGB Only</option>
                  <option value="Grayscale">Grayscale Only</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action primary-btn" @click="applyFormatFilter">Apply Format Filter</button>
          </div>
        </div>
      </div>

      <!-- 5. Reset All Filters -->
      <div class="tool-item">
        <div class="tool-header" @click="resetAllFilters">
          <i class="fa-solid fa-rotate-left"></i>
          <span class="tool-label">Reset All Filters</span>
        </div>
      </div>
    </template>

    <template #sidebar-footer>
      <button class="nav-prev" @click="$router.push('/image-pipeline/cleaning')">
        <i class="fa-solid fa-arrow-left"></i>
        <span class="nav-btn-text">PREVIOUS</span>
      </button>
      <button class="nav-next" @click="$router.push('/image-pipeline/process')">
        <span class="nav-btn-text">NEXT STEP</span>
        <i class="fa-solid fa-arrow-right"></i>
      </button>
    </template>

    <div class="content-grid">
      <!-- BEFORE PANEL -->
      <div class="glass-panel">
        <div class="panel-head">
          <span class="panel-label" style="color: var(--aki-primary);">Before Filtering</span>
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
            <div v-for="img in paginatedBefore" :key="img.id" class="image-tile">
              <div class="image-tile-thumb">
                <img v-if="img.dataUrl" :src="img.dataUrl" :alt="img.filename" />
                <span class="status-badge" :class="(img.status || 'Valid').toLowerCase()">{{ img.status }}</span>
              </div>
              <div class="image-tile-meta">
                <span class="tile-class-badge">{{ img.label }}</span>
                <span class="tile-filename">{{ img.filename }}</span>
                <span class="tile-dims">{{ img.width }}×{{ img.height }} · {{ img.format }}</span>
              </div>
            </div>
          </div>
          <ImagePaginationBar
            :total-items="rawImages.length"
            v-model:currentPage="pageLeft"
            v-model:pageSize="sizeLeft"
            :is-dark-theme="isDarkTheme"
          />
        </template>

        <div v-else-if="tabLeft === 'info'" class="table-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td>Total Images</td><td>{{ rawSummary.total }}</td></tr>
              <tr><td>Classes</td><td>{{ rawSummary.classCount }}</td></tr>
              <tr><td>Average Size</td><td>{{ rawSummary.avgWidth }} × {{ rawSummary.avgHeight }} px</td></tr>
            </tbody>
          </table>
        </div>

        <div v-else-if="tabLeft === 'features'" class="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Samples</th></tr></thead>
            <tbody>
              <tr v-for="(cnt, cls) in rawSummary.classCounts" :key="cls">
                <td>{{ cls }}</td><td>{{ cnt }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>Channel</th><th>Mean</th></tr></thead>
            <tbody>
              <tr><td>Red</td><td>{{ rawSummary.meanRGB[0] }}</td></tr>
              <tr><td>Green</td><td>{{ rawSummary.meanRGB[1] }}</td></tr>
              <tr><td>Blue</td><td>{{ rawSummary.meanRGB[2] }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- AFTER PANEL -->
      <div class="glass-panel">
        <div class="panel-head">
          <span class="panel-label" style="color: var(--aki-primary);">After Filtering</span>
          <span style="font-size: 0.78rem; opacity: 0.75;">{{ filteredImages.length }} images · {{ afterSummary.classCount }} classes</span>
        </div>

        <div class="sub-tabs">
          <span class="tab" :class="{ active: tabRight === 'preview' }" @click="tabRight = 'preview'">Preview</span>
          <span class="tab" :class="{ active: tabRight === 'info' }" @click="tabRight = 'info'">Info</span>
          <span class="tab" :class="{ active: tabRight === 'features' }" @click="tabRight = 'features'">Classes</span>
          <span class="tab" :class="{ active: tabRight === 'describe' }" @click="tabRight = 'describe'">Describe</span>
        </div>

        <template v-if="tabRight === 'preview'">
          <div class="image-grid">
            <div v-for="img in paginatedAfter" :key="img.id" class="image-tile">
              <div class="image-tile-thumb">
                <img v-if="img.dataUrl" :src="img.dataUrl" :alt="img.filename" />
                <span class="status-badge" :class="(img.status || 'Valid').toLowerCase()">{{ img.status }}</span>
              </div>
              <div class="image-tile-meta">
                <span class="tile-class-badge">{{ img.label }}</span>
                <span class="tile-filename">{{ img.filename }}</span>
                <span class="tile-dims">{{ img.width }}×{{ img.height }} · {{ img.format }}</span>
              </div>
            </div>
          </div>
          <ImagePaginationBar
            :total-items="filteredImages.length"
            v-model:currentPage="pageRight"
            v-model:pageSize="sizeRight"
            :is-dark-theme="isDarkTheme"
          />
        </template>

        <div v-else-if="tabRight === 'info'" class="table-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Value</th></tr></thead>
            <tbody>
              <tr><td>Filtered Images</td><td>{{ afterSummary.total }}</td></tr>
              <tr><td>Classes Remaining</td><td>{{ afterSummary.classCount }}</td></tr>
              <tr><td>Average Size</td><td>{{ afterSummary.avgWidth }} × {{ afterSummary.avgHeight }} px</td></tr>
            </tbody>
          </table>
        </div>

        <div v-else-if="tabRight === 'features'" class="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Samples</th></tr></thead>
            <tbody>
              <tr v-for="(cnt, cls) in afterSummary.classCounts" :key="cls">
                <td>{{ cls }}</td><td>{{ cnt }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>Channel</th><th>Mean</th></tr></thead>
            <tbody>
              <tr><td>Red</td><td>{{ afterSummary.meanRGB[0] }}</td></tr>
              <tr><td>Green</td><td>{{ afterSummary.meanRGB[1] }}</td></tr>
              <tr><td>Blue</td><td>{{ afterSummary.meanRGB[2] }}</td></tr>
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
  commitModifiedImages,
  switchImageDatasetVersion
} from '../store/imagePipelineStore.js'
import { computeDatasetSummary } from '../utils/imageProcessor.js'

export default {
  name: 'ImageFilteringView',
  components: { ImagePipelineShell, ImageAutoPreprocessModal, ImagePaginationBar },
  data() {
    return {
      isDarkTheme: true,
      isLoading: false,
      jobStatus: '',
      toastMessage: '',
      showAutoModal: false,
      activeTool: 'classes',
      tabLeft: 'preview',
      tabRight: 'preview',
      rawImages: [],
      filteredImages: [],
      pageLeft: 1,
      sizeLeft: 12,
      pageRight: 1,
      sizeRight: 12,
      resFilter: { minW: '', maxW: '', minH: '' },
      selectedClasses: [],
      maxPerClass: 15,
      colorFilter: 'ALL'
    }
  },
  computed: {
    rawSummary() { return computeDatasetSummary(this.rawImages) },
    afterSummary() { return computeDatasetSummary(this.filteredImages) },
    paginatedBefore() {
      const s = (this.pageLeft - 1) * this.sizeLeft
      return this.rawImages.slice(s, s + this.sizeLeft)
    },
    paginatedAfter() {
      const s = (this.pageRight - 1) * this.sizeRight
      return this.filteredImages.slice(s, s + this.sizeRight)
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
      this.filteredImages = (proj.active_dataset === 'raw' ? proj.raw_images : proj.modified_images) || []
      this.selectedClasses = [...computeDatasetSummary(this.filteredImages).classes]
    },
    toggleTool(t) {
      this.activeTool = this.activeTool === t ? '' : t
    },
    notify(msg) {
      this.toastMessage = msg
      setTimeout(() => { this.toastMessage = '' }, 3200)
    },
    async applyResolutionFilter() {
      const minW = this.resFilter.minW !== '' ? Number(this.resFilter.minW) : 0
      const maxW = this.resFilter.maxW !== '' ? Number(this.resFilter.maxW) : Infinity
      const minH = this.resFilter.minH !== '' ? Number(this.resFilter.minH) : 0
      const next = this.filteredImages.filter(img => img.width >= minW && img.width <= maxW && img.height >= minH)
      if (!next.length) {
        alert('No images match these resolution bounds.')
        return
      }
      await commitModifiedImages(next, 'Filtering', `Resolution filter applied (${next.length} remaining).`)
      this.syncFromStore()
      this.pageRight = 1
      this.notify(`Filtered to ${next.length} image(s) matching resolution bounds.`)
    },
    async applyClassFilter() {
      if (this.selectedClasses.length < 2) {
        alert('Keep at least 2 classes for CNN classification.')
        return
      }
      const next = this.filteredImages.filter(img => this.selectedClasses.includes(img.label))
      await commitModifiedImages(next, 'Filtering', `Kept ${this.selectedClasses.length} classes (${next.length} images).`)
      this.syncFromStore()
      this.pageRight = 1
      this.notify(`Kept ${this.selectedClasses.length} classes (${next.length} images).`)
    },
    async applySampleCap() {
      const cap = Math.max(2, Number(this.maxPerClass) || 15)
      const counts = {}
      const next = []
      for (const img of this.filteredImages) {
        counts[img.label] = (counts[img.label] || 0) + 1
        if (counts[img.label] <= cap) next.push(img)
      }
      await commitModifiedImages(next, 'Filtering', `Capped max ${cap} samples per class (${next.length} total).`)
      this.syncFromStore()
      this.pageRight = 1
      this.notify(`Capped each class to at most ${cap} samples.`)
    },
    async applyFormatFilter() {
      if (this.colorFilter === 'ALL') {
        this.notify('All color modes retained.')
        return
      }
      const next = this.filteredImages.filter(img => (img.colorMode || '').toLowerCase().includes(this.colorFilter.toLowerCase()))
      if (!next.length) {
        alert(`No ${this.colorFilter} images found in current dataset.`)
        return
      }
      await commitModifiedImages(next, 'Filtering', `Filtered by color mode ${this.colorFilter} (${next.length} images).`)
      this.syncFromStore()
      this.pageRight = 1
      this.notify(`Retained ${next.length} ${this.colorFilter} image(s).`)
    },
    async resetAllFilters() {
      await switchImageDatasetVersion('raw')
      this.syncFromStore()
      this.pageRight = 1
      this.notify('All filters reset to original raw dataset.')
    },
    onAutoCompleted() {
      this.syncFromStore()
      this.notify('Auto Image Preprocessing applied!')
    }
  }
}
</script>

<style scoped>
.class-checklist {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: 150px;
  overflow-y: auto;
  padding: 6px 8px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 6px;
  border: 1px solid #333;
}
.chk-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
  cursor: pointer;
}
.img-pipeline-root.light-theme .class-checklist {
  background: #fff;
  border-color: #c8c0b0;
}
</style>
