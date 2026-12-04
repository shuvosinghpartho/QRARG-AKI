<template>
  <ImagePipelineShell
    active-step="preprocessing"
    brand-title="AKI IMAGE PREPROCESS"
    brand-icon="fa-sliders"
    :show-auto-preprocess="true"
    :is-loading="isLoading"
    :loading-text="jobStatus"
    :toast-message="toastMessage"
    @open-auto-preprocess="showAutoModal = true"
    @theme-changed="onThemeChanged"
  >
    <template #sidebar-tools>
      <div class="section-title hide-on-collapse">TRANSFORMATION TOOLS</div>

      <!-- 1. Resize & Crop -->
      <div class="tool-item" :class="{ active: activeTool === 'resize' }">
        <div class="tool-header" @click="toggleTool('resize')">
          <i class="fa-solid fa-expand"></i>
          <span class="tool-label">Resize &amp; Aspect Crop</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'resize' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'resize' ? '450px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Target Resolution</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model.number="preprocessCfg.targetSize">
                  <option :value="32">32 × 32 px</option>
                  <option :value="64">64 × 64 px</option>
                  <option :value="128">128 × 128 px</option>
                  <option :value="224">224 × 224 px</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <div class="input-group">
              <label class="sub-label">Aspect Strategy</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="preprocessCfg.resizeMode">
                  <option value="center_crop">Center Crop</option>
                  <option value="stretch">Direct Resize (Stretch)</option>
                  <option value="pad">Letterbox Pad</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action primary-btn" @click="applyTransformPipeline('Resize')">Apply Resize</button>
          </div>
        </div>
      </div>

      <!-- 2. Color Space & Contrast -->
      <div class="tool-item" :class="{ active: activeTool === 'color' }">
        <div class="tool-header" @click="toggleTool('color')">
          <i class="fa-solid fa-palette"></i>
          <span class="tool-label">Color Space &amp; CLAHE</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'color' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'color' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Color Transformation</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="preprocessCfg.colorMode">
                  <option value="rgb">RGB (3 Channels)</option>
                  <option value="grayscale">Grayscale (1 Channel)</option>
                  <option value="clahe">Contrast Boost / CLAHE</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action primary-btn" @click="applyTransformPipeline('Color Space')">Apply Color Space</button>
          </div>
        </div>
      </div>

      <!-- 3. Pixel Normalization -->
      <div class="tool-item" :class="{ active: activeTool === 'norm' }">
        <div class="tool-header" @click="toggleTool('norm')">
          <i class="fa-solid fa-wave-square"></i>
          <span class="tool-label">Pixel Normalization</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'norm' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'norm' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Tensor Scaling</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="preprocessCfg.normalization">
                  <option value="rescale_0_1">Rescale [0, 1]</option>
                  <option value="zero_center">Zero-Center [-1, 1]</option>
                  <option value="imagenet">ImageNet (μ, σ)</option>
                  <option value="zscore">Per-Image Z-Score</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action primary-btn" @click="applyTransformPipeline('Normalization')">Apply Normalization</button>
          </div>
        </div>
      </div>

      <!-- 4. Data Augmentation -->
      <div class="tool-item" :class="{ active: activeTool === 'augment' }">
        <div class="tool-header" @click="toggleTool('augment')">
          <i class="fa-solid fa-wand-sparkles"></i>
          <span class="tool-label">Data Augmentation</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'augment' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'augment' ? '520px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <label class="chk-row"><input type="checkbox" v-model="augCfg.flipH" /> <span>Horizontal Flip</span></label>
            <label class="chk-row"><input type="checkbox" v-model="augCfg.flipV" /> <span>Vertical Flip</span></label>
            <div class="input-group">
              <label class="sub-label">Rotation Angle (°)</label>
              <input type="number" class="f-input" v-model.number="augCfg.rotateDeg" min="-45" max="45" />
            </div>
            <div class="input-group">
              <label class="sub-label">Brightness Shift</label>
              <input type="number" class="f-input" v-model.number="augCfg.brightnessJitter" min="-60" max="60" />
            </div>
            <div class="input-group">
              <label class="sub-label">Gaussian Noise Level</label>
              <input type="number" class="f-input" v-model.number="augCfg.noiseLevel" min="0" max="40" />
            </div>
            <button class="btn-action primary-btn" @click="applyAugmentation">Generate Augmented Samples</button>
          </div>
        </div>
      </div>

      <!-- 5. Class Balancing (SMOTE equivalent for Vision) -->
      <div class="tool-item" :class="{ active: activeTool === 'balance' }">
        <div class="tool-header" @click="toggleTool('balance')">
          <i class="fa-solid fa-flask"></i>
          <span class="tool-label">Class Balancing</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'balance' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'balance' ? '340px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="sub-label">Oversamples minority classes using label-preserving augmentations.</div>
            <button class="btn-action primary-btn" @click="applyClassBalancing">Balance All Classes</button>
          </div>
        </div>
      </div>

      <!-- 6. Train / Val / Test Split -->
      <div class="tool-item" :class="{ active: activeTool === 'split' }">
        <div class="tool-header" @click="toggleTool('split')">
          <i class="fa-solid fa-scissors"></i>
          <span class="tool-label">Train / Val / Test Split</span>
          <i class="fa-solid fa-chevron-right chevron" :class="{ rotated: activeTool === 'split' }"></i>
        </div>
        <div class="tool-content" :style="{ maxHeight: activeTool === 'split' ? '400px' : '0' }">
          <div class="form-pad hide-on-collapse">
            <div class="input-group">
              <label class="sub-label">Train % / Val % / Test %</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="splitPreset" @change="onSplitChange">
                  <option value="70-15-15">70% Train / 15% Val / 15% Test</option>
                  <option value="80-10-10">80% Train / 10% Val / 10% Test</option>
                  <option value="60-20-20">60% Train / 20% Val / 20% Test</option>
                </select>
                <i class="fa-solid fa-chevron-down select-icon"></i>
              </div>
            </div>
            <button class="btn-action primary-btn" @click="saveSplitConfig">Save Split Strategy</button>
          </div>
        </div>
      </div>
    </template>

    <template #sidebar-footer>
      <button class="nav-prev" @click="$router.push('/image-pipeline/filtering')">
        <i class="fa-solid fa-arrow-left"></i>
        <span class="nav-btn-text">PREVIOUS</span>
      </button>
      <button class="nav-next" @click="showReadyModal = true">
        <span class="nav-btn-text">NEXT STEP</span>
        <i class="fa-solid fa-arrow-right"></i>
      </button>
    </template>

    <!-- Dual Before & After Visualization + Gallery Panels -->
    <div class="content-grid">
      <!-- BEFORE PANEL -->
      <div class="glass-panel">
        <div class="panel-head">
          <span class="panel-label" style="color: var(--aki-primary);">Before Modification</span>
          <span style="font-size: 0.78rem; opacity: 0.75;">{{ rawImages.length }} raw images</span>
        </div>

        <div class="sub-tabs">
          <span
            v-for="ct in chartTabs"
            :key="ct"
            class="tab"
            :class="{ active: selectedChartType === ct }"
            @click="selectChartType(ct)"
          >{{ ct }}</span>
        </div>

        <div class="chart-area-box">
          <div ref="beforeChartRef" class="plotly-box"></div>
        </div>

        <div class="sub-tabs">
          <span class="tab" :class="{ active: beforeBottomTab === 'gallery' }" @click="beforeBottomTab = 'gallery'">Gallery</span>
          <span class="tab" :class="{ active: beforeBottomTab === 'info' }" @click="beforeBottomTab = 'info'">Info</span>
          <span class="tab" :class="{ active: beforeBottomTab === 'describe' }" @click="beforeBottomTab = 'describe'">Describe</span>
        </div>

        <template v-if="beforeBottomTab === 'gallery'">
          <div class="image-grid compact-grid">
            <div v-for="img in paginatedBefore" :key="img.id" class="image-tile">
              <div class="image-tile-thumb"><img v-if="img.dataUrl" :src="img.dataUrl" /></div>
              <div class="image-tile-meta">
                <span class="tile-class-badge">{{ img.label }}</span>
                <span class="tile-dims">{{ img.width }}×{{ img.height }} · {{ img.colorMode }}</span>
              </div>
            </div>
          </div>
          <ImagePaginationBar
            :total-items="rawImages.length"
            v-model:currentPage="pageBefore"
            v-model:pageSize="sizeBefore"
            :page-size-options="[6, 12, 24]"
            :is-dark-theme="isDarkTheme"
          />
        </template>

        <div v-else-if="beforeBottomTab === 'info'" class="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Count</th><th>Avg Dimensions</th></tr></thead>
            <tbody>
              <tr v-for="(cnt, cls) in rawSummary.classCounts" :key="cls">
                <td>{{ cls }}</td><td>{{ cnt }}</td><td>{{ rawSummary.avgWidth }}×{{ rawSummary.avgHeight }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>Channel</th><th>Raw Mean</th></tr></thead>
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
          <span class="panel-label" style="color: var(--aki-primary);">After Modification</span>
          <span style="font-size: 0.78rem; opacity: 0.75;">
            {{ afterImages.length }} images · {{ preprocessCfg.targetSize }}×{{ preprocessCfg.targetSize }} ({{ preprocessCfg.colorMode.toUpperCase() }})
          </span>
        </div>

        <div class="sub-tabs">
          <span
            v-for="ct in chartTabs"
            :key="ct"
            class="tab"
            :class="{ active: selectedChartType === ct }"
            @click="selectChartType(ct)"
          >{{ ct }}</span>
        </div>

        <div class="chart-area-box">
          <div ref="afterChartRef" class="plotly-box"></div>
        </div>

        <div class="sub-tabs">
          <span class="tab" :class="{ active: afterBottomTab === 'gallery' }" @click="afterBottomTab = 'gallery'">Gallery</span>
          <span class="tab" :class="{ active: afterBottomTab === 'info' }" @click="afterBottomTab = 'info'">Info</span>
          <span class="tab" :class="{ active: afterBottomTab === 'describe' }" @click="afterBottomTab = 'describe'">Describe</span>
        </div>

        <template v-if="afterBottomTab === 'gallery'">
          <div class="image-grid compact-grid">
            <div v-for="img in paginatedAfter" :key="img.id" class="image-tile">
              <div class="image-tile-thumb">
                <img v-if="img.dataUrl" :src="img.dataUrl" />
                <span v-if="img.augmented" class="status-badge augmented">Aug</span>
              </div>
              <div class="image-tile-meta">
                <span class="tile-class-badge">{{ img.label }}</span>
                <span class="tile-dims">{{ img.width }}×{{ img.height }} · {{ img.colorMode }}</span>
              </div>
            </div>
          </div>
          <ImagePaginationBar
            :total-items="afterImages.length"
            v-model:currentPage="pageAfter"
            v-model:pageSize="sizeAfter"
            :page-size-options="[6, 12, 24]"
            :is-dark-theme="isDarkTheme"
          />
        </template>

        <div v-else-if="afterBottomTab === 'info'" class="table-wrap">
          <table>
            <thead><tr><th>Class</th><th>Count</th><th>Preprocessed Tensor</th></tr></thead>
            <tbody>
              <tr v-for="(cnt, cls) in afterSummary.classCounts" :key="cls">
                <td>{{ cls }}</td>
                <td>{{ cnt }}</td>
                <td>{{ preprocessCfg.targetSize }}×{{ preprocessCfg.targetSize }}×{{ preprocessCfg.colorMode === 'grayscale' ? 1 : 3 }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>Channel</th><th>Processed Mean</th><th>Normalization</th></tr></thead>
            <tbody>
              <tr><td>Red</td><td>{{ afterSummary.meanRGB[0] }}</td><td>{{ preprocessCfg.normalization }}</td></tr>
              <tr><td>Green</td><td>{{ afterSummary.meanRGB[1] }}</td><td>{{ preprocessCfg.normalization }}</td></tr>
              <tr><td>Blue</td><td>{{ afterSummary.meanRGB[2] }}</td><td>{{ preprocessCfg.normalization }}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Proceed to CNN Training Modal -->
    <transition name="fade">
      <div v-if="showReadyModal" class="modal-backdrop" @click="showReadyModal = false">
        <div class="ready-modal" @click.stop>
          <h3><i class="fa-solid fa-brain"></i> Confirm CNN Training Dataset</h3>
          <p>Your preprocessed tensor dataset is ready for convolutional neural network training.</p>
          <div class="ready-grid">
            <div><span>Images:</span> <strong>{{ afterImages.length }}</strong></div>
            <div><span>Classes:</span> <strong>{{ afterSummary.classes.join(', ') }}</strong></div>
            <div><span>Input Shape:</span> <strong>{{ preprocessCfg.targetSize }}×{{ preprocessCfg.targetSize }}×{{ preprocessCfg.colorMode === 'grayscale' ? 1 : 3 }}</strong></div>
            <div><span>Split:</span> <strong>{{ preprocessCfg.trainSplit }}% / {{ preprocessCfg.valSplit }}% / {{ preprocessCfg.testSplit }}%</strong></div>
          </div>
          <div class="ready-actions">
            <button class="nav-prev" style="width:auto; padding: 9px 18px;" @click="showReadyModal = false">Cancel</button>
            <button class="nav-next" style="width:auto; padding: 9px 22px;" @click="$router.push('/image-pipeline/training')">
              <span>Start CNN Training</span>
              <i class="fa-solid fa-arrow-right"></i>
            </button>
          </div>
        </div>
      </div>
    </transition>

    <ImageAutoPreprocessModal
      v-if="showAutoModal"
      @close="showAutoModal = false"
      @completed="onAutoCompleted"
    />
  </ImagePipelineShell>
</template>

<script>
import * as Plotly from 'plotly.js-dist'
import ImagePipelineShell from '../components/ImagePipelineShell.vue'
import ImageAutoPreprocessModal from '../components/ImageAutoPreprocessModal.vue'
import ImagePaginationBar from '../components/ImagePaginationBar.vue'
import {
  initImagePipelineStore,
  getActiveImageProject,
  commitModifiedImages,
  updateActiveImageProject
} from '../store/imagePipelineStore.js'
import {
  batchPreprocessImages,
  generateAugmentedSamples,
  computeDatasetSummary
} from '../utils/imageProcessor.js'

const PALETTE = ['#00f0ff', '#ff2a6d', '#ffaa00', '#10b981', '#a855f7', '#3b82f6']

export default {
  name: 'ImagePreprocessView',
  components: { ImagePipelineShell, ImageAutoPreprocessModal, ImagePaginationBar },
  data() {
    return {
      isDarkTheme: true,
      isLoading: false,
      jobStatus: '',
      toastMessage: '',
      showAutoModal: false,
      showReadyModal: false,
      activeTool: 'resize',
      selectedChartType: 'Class Distribution',
      chartTabs: ['Class Distribution', 'Pixel Intensity', 'Resolution', 'Split Breakdown'],
      beforeBottomTab: 'gallery',
      afterBottomTab: 'gallery',
      rawImages: [],
      afterImages: [],
      pageBefore: 1,
      sizeBefore: 6,
      pageAfter: 1,
      sizeAfter: 6,
      splitPreset: '70-15-15',
      preprocessCfg: {
        targetSize: 128,
        resizeMode: 'center_crop',
        colorMode: 'rgb',
        normalization: 'rescale_0_1',
        trainSplit: 70,
        valSplit: 15,
        testSplit: 15
      },
      augCfg: {
        flipH: true,
        flipV: false,
        rotateDeg: 15,
        brightnessJitter: 12,
        noiseLevel: 0
      }
    }
  },
  computed: {
    rawSummary() { return computeDatasetSummary(this.rawImages) },
    afterSummary() { return computeDatasetSummary(this.afterImages) },
    paginatedBefore() {
      const s = (this.pageBefore - 1) * this.sizeBefore
      return this.rawImages.slice(s, s + this.sizeBefore)
    },
    paginatedAfter() {
      const s = (this.pageAfter - 1) * this.sizeAfter
      return this.afterImages.slice(s, s + this.sizeAfter)
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'
    await initImagePipelineStore()
    this.syncFromStore()
    this.$nextTick(() => this.renderAllCharts())
  },
  beforeUnmount() {
    if (this.$refs.beforeChartRef) Plotly.purge(this.$refs.beforeChartRef)
    if (this.$refs.afterChartRef) Plotly.purge(this.$refs.afterChartRef)
  },
  methods: {
    syncFromStore() {
      const proj = getActiveImageProject()
      if (!proj) {
        this.$router.push('/image-pipeline')
        return
      }
      this.rawImages = proj.raw_images || []
      this.afterImages = (proj.active_dataset === 'raw' ? proj.raw_images : proj.modified_images) || []
      if (proj.preprocess_config) {
        this.preprocessCfg = { ...this.preprocessCfg, ...proj.preprocess_config }
        this.splitPreset = `${this.preprocessCfg.trainSplit}-${this.preprocessCfg.valSplit}-${this.preprocessCfg.testSplit}`
      }
    },
    toggleTool(t) { this.activeTool = this.activeTool === t ? '' : t },
    notify(msg) {
      this.toastMessage = msg
      setTimeout(() => { this.toastMessage = '' }, 3200)
    },
    onThemeChanged(val) {
      this.isDarkTheme = val
      this.$nextTick(() => this.renderAllCharts())
    },
    selectChartType(ct) {
      this.selectedChartType = ct
      this.$nextTick(() => this.renderAllCharts())
    },
    onSplitChange() {
      const [tr, va, te] = this.splitPreset.split('-').map(Number)
      this.preprocessCfg.trainSplit = tr
      this.preprocessCfg.valSplit = va
      this.preprocessCfg.testSplit = te
    },
    async saveSplitConfig() {
      this.onSplitChange()
      await updateActiveImageProject((proj) => {
        proj.preprocess_config = { ...proj.preprocess_config, ...this.preprocessCfg }
      })
      this.renderAllCharts()
      this.notify(`Saved stratified split (${this.splitPreset}).`)
    },
    async applyTransformPipeline(label) {
      this.isLoading = true
      this.jobStatus = `Applying ${label} across ${this.afterImages.length} images...`
      try {
        const transformed = await batchPreprocessImages(
          this.afterImages,
          this.preprocessCfg,
          (pct) => { this.jobStatus = `Applying ${label}... (${pct}%)` }
        )
        await commitModifiedImages(
          transformed,
          'Preprocessing',
          `Applied ${label}: ${this.preprocessCfg.targetSize}x${this.preprocessCfg.targetSize}, ${this.preprocessCfg.colorMode}, ${this.preprocessCfg.normalization}`,
          this.preprocessCfg
        )
        this.syncFromStore()
        this.$nextTick(() => this.renderAllCharts())
        this.notify(`${label} applied successfully!`)
      } finally {
        this.isLoading = false
        this.jobStatus = ''
      }
    },
    async applyAugmentation() {
      this.isLoading = true
      this.jobStatus = 'Generating augmented images on canvas...'
      try {
        const augmented = await generateAugmentedSamples(this.afterImages, this.augCfg, false)
        const added = augmented.length - this.afterImages.length
        await commitModifiedImages(augmented, 'Augmentation', `Generated ${added} augmented image samples.`)
        this.syncFromStore()
        this.$nextTick(() => this.renderAllCharts())
        this.notify(`Added ${added} augmented image(s)!`)
      } finally {
        this.isLoading = false
        this.jobStatus = ''
      }
    },
    async applyClassBalancing() {
      this.isLoading = true
      this.jobStatus = 'Balancing minority classes...'
      try {
        const balanced = await generateAugmentedSamples(this.afterImages, null, true)
        const added = balanced.length - this.afterImages.length
        await commitModifiedImages(balanced, 'Balancing', `Balanced classes (+${added} augmented minority images).`)
        this.syncFromStore()
        this.$nextTick(() => this.renderAllCharts())
        this.notify(added > 0 ? `Added ${added} samples to balance all classes!` : 'Classes are already balanced.')
      } finally {
        this.isLoading = false
        this.jobStatus = ''
      }
    },
    renderAllCharts() {
      this.renderPanelChart(this.$refs.beforeChartRef, this.rawImages)
      this.renderPanelChart(this.$refs.afterChartRef, this.afterImages)
    },
    renderPanelChart(container, imgList) {
      if (!container || !imgList.length) return
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'
      const gridColor = this.isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'
      const summary = computeDatasetSummary(imgList)

      let data = []
      const layout = {
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'transparent',
        font: { color: textColor, size: 11 },
        margin: { t: 24, r: 20, b: 42, l: 48 },
        autosize: true,
        xaxis: { gridcolor: gridColor },
        yaxis: { gridcolor: gridColor }
      }

      if (this.selectedChartType === 'Class Distribution') {
        data = [{
          type: 'pie',
          labels: Object.keys(summary.classCounts),
          values: Object.values(summary.classCounts),
          hole: 0.42,
          marker: { colors: PALETTE }
        }]
        layout.margin = { t: 16, r: 16, b: 36, l: 16 }
      } else if (this.selectedChartType === 'Pixel Intensity') {
        data = [
          { type: 'histogram', name: 'Red', x: imgList.map(i => i.stats?.meanR || 0), opacity: 0.6, marker: { color: '#ef4444' } },
          { type: 'histogram', name: 'Green', x: imgList.map(i => i.stats?.meanG || 0), opacity: 0.6, marker: { color: '#10b981' } },
          { type: 'histogram', name: 'Blue', x: imgList.map(i => i.stats?.meanB || 0), opacity: 0.6, marker: { color: '#3b82f6' } }
        ]
        layout.barmode = 'overlay'
        layout.xaxis.title = 'Channel Mean Intensity (0–255)'
        layout.yaxis.title = 'Images'
        layout.legend = { orientation: 'h', y: 1.15 }
      } else if (this.selectedChartType === 'Resolution') {
        data = [{
          type: 'scatter',
          mode: 'markers',
          x: imgList.map(i => i.width),
          y: imgList.map(i => i.height),
          text: imgList.map(i => `${i.filename} (${i.label})`),
          marker: { size: 8, color: '#00f0ff', opacity: 0.75 }
        }]
        layout.xaxis.title = 'Width (px)'
        layout.yaxis.title = 'Height (px)'
      } else {
        const clsNames = summary.classes
        const tr = clsNames.map(c => Math.round((summary.classCounts[c] * this.preprocessCfg.trainSplit) / 100))
        const va = clsNames.map(c => Math.round((summary.classCounts[c] * this.preprocessCfg.valSplit) / 100))
        const te = clsNames.map((c, idx) => Math.max(1, summary.classCounts[c] - tr[idx] - va[idx]))
        data = [
          { type: 'bar', name: 'Train', x: clsNames, y: tr, marker: { color: '#00f0ff' } },
          { type: 'bar', name: 'Val', x: clsNames, y: va, marker: { color: '#ffaa00' } },
          { type: 'bar', name: 'Test', x: clsNames, y: te, marker: { color: '#ff2a6d' } }
        ]
        layout.barmode = 'stack'
        layout.legend = { orientation: 'h', y: 1.15 }
      }

      Plotly.react(container, data, layout, { responsive: true, displayModeBar: false })
    },
    onAutoCompleted() {
      this.syncFromStore()
      this.$nextTick(() => this.renderAllCharts())
      this.notify('Auto Image Preprocessing completed!')
    }
  }
}
</script>

<style scoped>
.chk-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.78rem;
  cursor: pointer;
}

.chart-area-box {
  height: 230px;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border-glass);
}

.plotly-box {
  width: 100%;
  height: 100%;
}

.compact-grid {
  max-height: 220px;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(6px);
  z-index: 2500;
  display: flex;
  align-items: center;
  justify-content: center;
}

.ready-modal {
  background: #141418;
  border: 1px solid rgba(0, 240, 255, 0.35);
  border-radius: 14px;
  padding: 24px 28px;
  width: 92%;
  max-width: 480px;
  color: #fff;
}

.img-pipeline-root.light-theme .ready-modal {
  background: #fff;
  border-color: #2c2825;
  color: #2c2825;
}

.ready-modal h3 { margin: 0 0 8px; display: flex; align-items: center; gap: 9px; color: var(--aki-primary); }
.ready-modal p { font-size: 0.85rem; opacity: 0.8; margin-bottom: 16px; }

.ready-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  background: rgba(255, 255, 255, 0.04);
  padding: 12px;
  border-radius: 10px;
  margin-bottom: 18px;
  font-size: 0.82rem;
}

.ready-grid span { opacity: 0.7; display: block; font-size: 0.72rem; }
.ready-actions { display: flex; justify-content: flex-end; gap: 10px; }
</style>
