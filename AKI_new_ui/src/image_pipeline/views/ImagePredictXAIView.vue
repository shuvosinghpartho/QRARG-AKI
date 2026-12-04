<template>
  <ImagePipelineShell
    active-step="xai"
    brand-title="AKI PREDICT & XAI"
    brand-icon="fa-magnifying-glass-chart"
    :is-loading="isLoading"
    :loading-text="statusMessage"
    :toast-message="toastMessage"
    @theme-changed="onThemeChanged"
  >
    <template #sidebar-tools>
      <div class="info-box hide-on-collapse">
        <div class="info-title">Vision Task:</div>
        <div class="info-value">{{ projectProblemType }}</div>
      </div>

      <div class="info-box hide-on-collapse">
        <div class="info-title">Classes ({{ activeClasses.length }}):</div>
        <div class="info-value">{{ activeClasses.join(', ') || 'None' }}</div>
      </div>

      <div class="info-box hide-on-collapse">
        <div class="info-title">Deployed CNN Model:</div>
        <div class="info-value">{{ deployedModelName || 'None Deployed' }}</div>
      </div>

      <button class="btn-sidebar-deploy hide-on-collapse" @click="showDeployModal = true">
        <i class="fa-solid fa-rocket"></i>
        <span>{{ deployedModelName ? 'Change Deployed Model' : 'Deploy a CNN Model' }}</span>
      </button>

      <div class="download-section hide-on-collapse" v-if="deployedModelName">
        <h3 class="download-title">Export Deployed CNN</h3>
        <div class="custom-select-wrapper">
          <select class="f-input" v-model="exportFormat">
            <option value="onnx">ONNX Spec (.onnx.json)</option>
            <option value="pytorch">PyTorch Weights (.pt.json)</option>
            <option value="keras">Keras SavedModel (.h5.json)</option>
          </select>
          <i class="fa-solid fa-chevron-down select-icon"></i>
        </div>
        <button class="btn-action primary-btn" style="margin-top: 8px;" @click="downloadModelSpec">
          <i class="fa-solid fa-download"></i> Download Model
        </button>
      </div>
    </template>

    <template #sidebar-footer>
      <button class="nav-prev" @click="$router.push('/image-pipeline/training')">
        <i class="fa-solid fa-arrow-left"></i>
        <span class="nav-btn-text">PREVIOUS</span>
      </button>
      <button class="nav-next" @click="showDeployModal = true">
        <i class="fa-solid fa-rocket"></i>
        <span class="nav-btn-text">DEPLOY CNN</span>
      </button>
    </template>

    <!-- TOP GRID: Input Image + Prediction Result (mirrors PredictView.vue) -->
    <div class="content-grid">
      <!-- LEFT PANEL: Input Image & Batch ZIP -->
      <div class="glass-panel">
        <div class="panel-head">
          <span class="panel-label">Input Image</span>
          <div style="display:flex; gap:8px;">
            <button class="pill-btn" @click="pickNextTestSample" v-if="testSamples.length">
              <i class="fa-solid fa-wand-magic-sparkles"></i> Next Test Sample
            </button>
            <button class="pill-btn" @click="showDeployModal = true">
              <i class="fa-solid fa-rocket"></i> Switch CNN
            </button>
          </div>
        </div>

        <div class="input-panel-body">
          <div class="query-preview-card" v-if="activeQueryImage">
            <img :src="activeQueryImage.dataUrl" :alt="activeQueryImage.filename" class="query-img" />
            <div class="query-meta">
              <h4>{{ activeQueryImage.filename }}</h4>
              <span>Resolution: {{ activeQueryImage.width }}×{{ activeQueryImage.height }}</span>
              <span v-if="activeQueryImage.trueLabel">Ground Truth: <strong>{{ activeQueryImage.trueLabel }}</strong></span>
              <span v-else-if="activeQueryImage.label">Dataset Label: <strong>{{ activeQueryImage.label }}</strong></span>
            </div>
          </div>

          <div
            class="upload-area"
            @dragover.prevent
            @drop.prevent="handleImageOrZipDrop"
            @click="$refs.singleInput.click()"
          >
            <i class="fa-solid fa-cloud-arrow-up upload-ico"></i>
            <p class="drag-text">Drag &amp; Drop an Image (.png, .jpg) or Test .ZIP</p>
            <p class="file-limit">Run single inference + XAI or batch evaluate an entire ZIP folder</p>
            <input
              ref="singleInput"
              type="file"
              accept="image/*,.zip"
              style="display:none;"
              @change="handleImageOrZipSelect"
            />
          </div>

          <!-- Test Set Sample Picker Strip -->
          <div v-if="testSamples.length" class="sample-strip-wrap">
            <div class="strip-head">
              <span>Test Split Gallery ({{ testSamples.length }} samples)</span>
              <label class="misclassified-chk">
                <input type="checkbox" v-model="onlyMisclassified" />
                <span>Misclassified only</span>
              </label>
            </div>
            <div class="sample-strip">
              <div
                v-for="s in filteredTestSamples"
                :key="s.id"
                class="strip-item"
                :class="{ active: activeQueryImage && activeQueryImage.id === s.id, wrong: s.correct === false }"
                @click="selectTestSample(s)"
                :title="`${s.filename} | True: ${s.trueLabel} | Pred: ${s.predictedLabel}`"
              >
                <img :src="s.dataUrl" />
                <span class="strip-lbl">{{ s.trueLabel }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL: Prediction Output -->
      <div class="glass-panel">
        <div class="panel-head">
          <div style="display:flex; align-items:center; gap:10px;">
            <span class="panel-label">Prediction Result</span>
            <span v-if="deployedModelName" class="model-pill">{{ deployedModelName }}</span>
          </div>
          <button class="predict-top-btn" @click="runPredictAndXAI" :disabled="!activeQueryImage || isLoading">
            <i class="fa-solid fa-bolt"></i> Predict &amp; Explain
          </button>
        </div>

        <div class="result-panel-body">
          <div v-if="!predictionResult" class="empty-predict-box">
            <i class="fa-solid fa-eye"></i>
            <h3>CNN Ready for Inference &amp; XAI</h3>
            <p>Pick a test sample or upload an image on the left, then click <strong>Predict &amp; Explain</strong>.</p>
          </div>

          <template v-else>
            <div class="prediction-hero-card">
              <div class="hero-target-label">Predicted Class</div>
              <div class="hero-value">{{ predictionResult.predictedClass }}</div>
              <div class="hero-meta-row">
                <span class="confidence-badge">
                  <i class="fa-solid fa-shield-halved"></i> {{ predictionResult.confidence }}% Confidence
                </span>
                <span
                  v-if="activeQueryImage?.trueLabel"
                  class="truth-badge"
                  :class="activeQueryImage.trueLabel === predictionResult.predictedClass ? 'match' : 'mismatch'"
                >
                  {{ activeQueryImage.trueLabel === predictionResult.predictedClass ? '✓ Correct Match' : '✗ True: ' + activeQueryImage.trueLabel }}
                </span>
              </div>
            </div>

            <div class="info-stats-grid">
              <div class="stat-card"><span>Deployed CNN</span><strong>{{ deployedModelName }}</strong></div>
              <div class="stat-card"><span>Entropy</span><strong>{{ predictionResult.entropy }}</strong></div>
              <div class="stat-card"><span>Latency</span><strong>{{ predictionResult.latencyMs }} ms</strong></div>
              <div class="stat-card"><span>XAI Method</span><strong>{{ activeXaiMethodLabel }}</strong></div>
            </div>

            <div class="sub-tabs">
              <span class="tab" :class="{ active: predTab === 'probs' }" @click="predTab = 'probs'">Class Probabilities</span>
              <span class="tab" :class="{ active: predTab === 'layers' }" @click="predTab = 'layers'">CNN Layer Activations</span>
              <span v-if="batchResults.length" class="tab" :class="{ active: predTab === 'batch' }" @click="predTab = 'batch'">Batch ZIP ({{ batchResults.length }})</span>
            </div>

            <div v-show="predTab !== 'batch'" ref="predChartRef" style="height: 200px; width: 100%; margin-top: 8px;"></div>

            <div v-if="predTab === 'batch'" class="table-wrap" style="max-height: 210px;">
              <table>
                <thead><tr><th>Image</th><th>Folder Label</th><th>Predicted</th><th>Confidence</th></tr></thead>
                <tbody>
                  <tr v-for="b in batchResults" :key="b.id">
                    <td>{{ b.filename }}</td>
                    <td>{{ b.label }}</td>
                    <td style="font-weight: 700;">{{ b.predictedClass }}</td>
                    <td>{{ b.confidence }}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- BOTTOM FULL-WIDTH XAI STUDIO (mirrors Regression Diagnostics section in PredictView.vue) -->
    <div class="glass-panel xai-studio-panel">
      <div class="panel-head xai-head">
        <div>
          <span class="panel-label"><i class="fa-solid fa-fire" style="color: var(--aki-danger); margin-right: 6px;"></i> Explainable AI (XAI) Visual Attribution Studio</span>
          <div class="xai-sub">Spatial pixel attribution, Grad-CAM activation overlay &amp; Insertion/Deletion faithfulness analysis</div>
        </div>

        <div class="xai-controls">
          <div class="xai-ctrl">
            <label>XAI Method</label>
            <select class="f-input compact-sel" v-model="xaiMethod" @change="computeXAI">
              <option v-for="m in xaiMethods" :key="m.id" :value="m.id">{{ m.name }}</option>
            </select>
          </div>
          <div class="xai-ctrl">
            <label>Colormap</label>
            <select class="f-input compact-sel" v-model="xaiColormap" @change="computeXAI">
              <option v-for="c in colormaps" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select>
          </div>
          <div class="xai-ctrl">
            <label>Overlay Opacity ({{ Math.round(xaiOpacity * 100) }}%)</label>
            <input type="range" min="0.15" max="0.95" step="0.05" v-model.number="xaiOpacity" @input="computeXAI" />
          </div>
          <button class="pill-btn" @click="downloadXAIReport" :disabled="!xaiOutput">
            <i class="fa-solid fa-download"></i> Export XAI PNG
          </button>
        </div>
      </div>

      <div v-if="!xaiOutput" class="empty-xai">
        Run a prediction above to inspect Grad-CAM, Saliency, Integrated Gradients, Occlusion Sensitivity &amp; LIME Superpixels.
      </div>

      <div v-else class="xai-body">
        <!-- 4 Visual XAI Cards -->
        <div class="xai-visual-grid">
          <div class="xai-card">
            <div class="xai-card-title">1. Original Input</div>
            <img :src="xaiOutput.originalUrl" class="xai-img" />
            <div class="xai-card-foot">Input Tensor Visual</div>
          </div>
          <div class="xai-card">
            <div class="xai-card-title">2. {{ activeXaiMethodLabel }} Heatmap</div>
            <img :src="xaiOutput.rawHeatmapUrl" class="xai-img" />
            <div class="xai-colorbar"><span>0.0 Low</span><div class="bar-grad"></div><span>1.0 High</span></div>
          </div>
          <div class="xai-card">
            <div class="xai-card-title">3. Blended Overlay</div>
            <img :src="xaiOutput.overlayUrl" class="xai-img" />
            <div class="xai-card-foot">Class: <strong>{{ predictionResult?.predictedClass }}</strong></div>
          </div>
          <div class="xai-card">
            <div class="xai-card-title">4. Top Attribution Region</div>
            <img :src="xaiOutput.maskedFocusUrl" class="xai-img" />
            <div class="xai-card-foot">Peak Pixel: ({{ xaiOutput.peakCoord.x }}, {{ xaiOutput.peakCoord.y }})</div>
          </div>
        </div>

        <!-- Quantitative Faithfulness Metrics + Insertion/Deletion Curves -->
        <div class="xai-metrics-grid">
          <div class="xai-subcard">
            <h4><i class="fa-solid fa-gauge-high"></i> XAI Faithfulness &amp; Localization Metrics</h4>
            <table>
              <thead><tr><th>XAI Diagnostic Metric</th><th>Score</th></tr></thead>
              <tbody>
                <tr><td>Insertion AUC (Higher is better)</td><td><strong>{{ xaiOutput.faithfulness.insertionAUC }}</strong></td></tr>
                <tr><td>Deletion AUC (Lower is better)</td><td><strong>{{ xaiOutput.faithfulness.deletionAUC }}</strong></td></tr>
                <tr><td>Faithfulness Gap (Ins − Del)</td><td class="accent"><strong>+{{ xaiOutput.faithfulness.faithfulnessGap }}</strong></td></tr>
                <tr><td>Top-25% Attribution Focus Ratio</td><td><strong>{{ xaiOutput.faithfulness.focusRatio }}%</strong></td></tr>
                <tr><td>Avg Confidence Drop @ 30% Deletion</td><td><strong>-{{ xaiOutput.faithfulness.avgDropPct }}%</strong></td></tr>
              </tbody>
            </table>
          </div>

          <div class="xai-subcard">
            <h4><i class="fa-solid fa-chart-area"></i> Insertion vs Deletion Faithfulness Curve</h4>
            <div ref="faithfulnessChartRef" style="height: 220px; width: 100%;"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Deploy CNN Model Modal (mirrors PredictView.vue) -->
    <transition name="fade">
      <div v-if="showDeployModal" class="modal-backdrop" @click="showDeployModal = false">
        <div class="deploy-modal" @click.stop>
          <div class="deploy-modal-head">
            <h2>Which CNN Model do you want to Deploy?</h2>
            <button class="modal-exit-btn" @click="showDeployModal = false">Exit</button>
          </div>
          <div class="deploy-filters">
            <div>
              <label>Which Run?</label>
              <select class="f-input" v-model="deployRun">
                <option v-for="r in runKeys" :key="r" :value="r">{{ r }}</option>
              </select>
            </div>
            <div>
              <label>Which CNN?</label>
              <select class="f-input" v-model="deployModelChoice">
                <option v-for="m in deployRunModels" :key="m.name" :value="m.name">{{ m.name }}</option>
              </select>
            </div>
          </div>

          <div class="table-wrap" style="max-height: 240px; margin: 12px 0;">
            <table>
              <thead>
                <tr><th>Run</th><th>Model</th><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1</th><th>AUC</th></tr>
              </thead>
              <tbody>
                <tr
                  v-for="m in deployRunModels"
                  :key="m.name"
                  :class="{ 'selected-row': deployModelChoice === m.name }"
                  @click="deployModelChoice = m.name"
                  style="cursor: pointer;"
                >
                  <td>{{ deployRun }}</td>
                  <td style="font-weight: 700;">{{ m.name }}</td>
                  <td>{{ m.results.accuracy }}%</td>
                  <td>{{ m.results.precision }}%</td>
                  <td>{{ m.results.recall }}%</td>
                  <td>{{ m.results.f1 }}%</td>
                  <td>{{ m.results.auc }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div style="display:flex; justify-content:flex-end; gap:10px;">
            <button class="nav-next" style="width:auto; padding:10px 22px;" @click="confirmDeployModel">
              Deploy {{ deployModelChoice }}
            </button>
          </div>
        </div>
      </div>
    </transition>
  </ImagePipelineShell>
</template>

<script>
import * as Plotly from 'plotly.js-dist'
import ImagePipelineShell from '../components/ImagePipelineShell.vue'
import {
  initImagePipelineStore,
  getActiveImageProject,
  getActiveImagesList,
  deployCNNModelToProject
} from '../store/imagePipelineStore.js'
import { predictImageWithModel } from '../utils/cnnEngine.js'
import { analyzeImagePixels, parseImageZipFile } from '../utils/zipReader.js'
import { XAI_METHODS, COLORMAPS, generateXAIAnalysis } from '../utils/xaiEngine.js'

export default {
  name: 'ImagePredictXAIView',
  components: { ImagePipelineShell },
  data() {
    return {
      isDarkTheme: true,
      isLoading: false,
      statusMessage: '',
      toastMessage: '',
      showDeployModal: false,
      onlyMisclassified: false,
      exportFormat: 'onnx',
      predTab: 'probs',
      projectProblemType: 'Image Classification',
      runs: {},
      deployedModel: null,
      deployRun: '',
      deployModelChoice: '',
      activeQueryImage: null,
      predictionResult: null,
      batchResults: [],
      xaiMethods: XAI_METHODS,
      colormaps: COLORMAPS,
      xaiMethod: 'gradcam',
      xaiColormap: 'jet',
      xaiOpacity: 0.55,
      xaiOutput: null,
      datasetImages: []
    }
  },
  computed: {
    runKeys() { return Object.keys(this.runs || {}) },
    deployedModelName() { return this.deployedModel?.model_name || '' },
    activeClasses() { return this.deployedModel?.classes || [] },
    activeRunObj() {
      const rKey = this.deployedModel?.run_name || this.runKeys[this.runKeys.length - 1]
      return rKey ? this.runs[rKey] : null
    },
    activeTrainedModelObj() {
      if (!this.activeRunObj?.results) return this.deployedModel
      return this.activeRunObj.results[this.deployedModelName] || this.deployedModel
    },
    testSamples() {
      if (this.activeTrainedModelObj?.samplePredictions?.length) {
        return this.activeTrainedModelObj.samplePredictions
      }
      return this.datasetImages.slice(0, 12).map(img => ({
        ...img,
        trueLabel: img.label,
        predictedLabel: img.label,
        correct: true
      }))
    },
    filteredTestSamples() {
      if (!this.onlyMisclassified) return this.testSamples
      const mis = this.testSamples.filter(s => s.correct === false)
      return mis.length ? mis : this.testSamples
    },
    deployRunModels() {
      const r = this.runs[this.deployRun]
      if (!r?.results) return []
      return Object.entries(r.results).map(([name, obj]) => ({ name, results: obj.results }))
    },
    activeXaiMethodLabel() {
      return this.xaiMethods.find(m => m.id === this.xaiMethod)?.name || 'Grad-CAM'
    }
  },
  watch: {
    predTab() {
      this.$nextTick(() => this.renderPredChart())
    },
    deployRun(newR) {
      const models = Object.keys(this.runs[newR]?.results || {})
      if (models.length && !models.includes(this.deployModelChoice)) {
        this.deployModelChoice = models[0]
      }
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'
    await initImagePipelineStore()
    this.syncFromStore()
    if (this.testSamples.length) {
      await this.selectTestSample(this.testSamples[0])
    }
  },
  beforeUnmount() {
    if (this.$refs.predChartRef) Plotly.purge(this.$refs.predChartRef)
    if (this.$refs.faithfulnessChartRef) Plotly.purge(this.$refs.faithfulnessChartRef)
  },
  methods: {
    syncFromStore() {
      const proj = getActiveImageProject()
      if (!proj) {
        this.$router.push('/image-pipeline')
        return
      }
      this.projectProblemType = proj.problem_type || 'Image Classification'
      this.datasetImages = getActiveImagesList(proj)
      this.runs = proj.runs || {}
      this.deployedModel = proj.deployed_model || null

      const keys = Object.keys(this.runs)
      if (keys.length) {
        this.deployRun = this.deployedModel?.run_name || keys[keys.length - 1]
        const models = Object.keys(this.runs[this.deployRun]?.results || {})
        this.deployModelChoice = this.deployedModel?.model_name || models[0] || ''
      }
    },
    onThemeChanged(val) {
      this.isDarkTheme = val
      this.$nextTick(() => {
        this.renderPredChart()
        this.renderFaithfulnessChart()
      })
    },
    notify(msg) {
      this.toastMessage = msg
      setTimeout(() => { this.toastMessage = '' }, 3200)
    },
    async selectTestSample(sample) {
      this.activeQueryImage = sample
      await this.runPredictAndXAI()
    },
    pickNextTestSample() {
      if (!this.testSamples.length) return
      const idx = this.testSamples.findIndex(s => s.id === this.activeQueryImage?.id)
      const next = this.testSamples[(idx + 1) % this.testSamples.length]
      this.selectTestSample(next)
    },
    async handleImageOrZipSelect(e) {
      const f = e.target.files?.[0]
      if (f) await this.processUploadedInput(f)
    },
    async handleImageOrZipDrop(e) {
      const f = e.dataTransfer?.files?.[0]
      if (f) await this.processUploadedInput(f)
    },
    async processUploadedInput(file) {
      this.isLoading = true
      try {
        if (file.name.toLowerCase().endsWith('.zip')) {
          this.statusMessage = `Evaluating batch ZIP: ${file.name}...`
          const { images } = await parseImageZipFile(file)
          this.batchResults = images.map(img => {
            const pred = predictImageWithModel(img, this.activeTrainedModelObj)
            return { ...img, ...pred }
          })
          if (this.batchResults.length) {
            this.activeQueryImage = this.batchResults[0]
            this.predTab = 'batch'
            await this.runPredictAndXAI()
          }
          this.notify(`Batch evaluated ${this.batchResults.length} images from ZIP!`)
        } else {
          this.statusMessage = `Decoding ${file.name}...`
          const url = URL.createObjectURL(file)
          const imgEl = await new Promise((resolve, reject) => {
            const img = new Image()
            img.onload = () => resolve(img)
            img.onerror = () => reject(new Error('Invalid image file'))
            img.src = url
          })
          const analyzed = analyzeImagePixels(imgEl)
          URL.revokeObjectURL(url)
          this.activeQueryImage = {
            id: `upload_${Date.now()}`,
            filename: file.name,
            ...analyzed
          }
          await this.runPredictAndXAI()
        }
      } catch (err) {
        alert('Upload error: ' + err.message)
      } finally {
        this.isLoading = false
        this.statusMessage = ''
      }
    },
    async runPredictAndXAI() {
      if (!this.activeQueryImage) return
      if (!this.deployedModel && !this.runKeys.length) {
        alert('Please train a CNN model first in the Training step.')
        return
      }
      this.predictionResult = predictImageWithModel(this.activeQueryImage, this.activeTrainedModelObj)
      await this.computeXAI()
      this.$nextTick(() => this.renderPredChart())
    },
    async computeXAI() {
      if (!this.activeQueryImage?.dataUrl) return
      this.xaiOutput = await generateXAIAnalysis({
        imageUrl: this.activeQueryImage.dataUrl,
        method: this.xaiMethod,
        colormap: this.xaiColormap,
        opacity: this.xaiOpacity,
        targetClass: this.predictionResult?.predictedClass || '',
        baseConfidence: this.predictionResult?.confidence || 88
      })
      this.$nextTick(() => this.renderFaithfulnessChart())
    },
    renderPredChart() {
      const container = this.$refs.predChartRef
      if (!container || !this.predictionResult || this.predTab === 'batch') return
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'
      const gridColor = this.isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'

      if (this.predTab === 'probs') {
        const classes = Object.keys(this.predictionResult.probabilities)
        const vals = classes.map(c => Number((this.predictionResult.probabilities[c] * 100).toFixed(2)))
        Plotly.react(container, [{
          type: 'bar',
          orientation: 'h',
          y: classes,
          x: vals,
          text: vals.map(v => v + '%'),
          textposition: 'outside',
          marker: { color: ['#00f0ff', '#ff2a6d', '#10b981', '#ffaa00', '#a855f7'] }
        }], {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 10, r: 45, b: 30, l: 100 },
          xaxis: { range: [0, 115], gridcolor: gridColor },
          yaxis: { gridcolor: gridColor, automargin: true }
        }, { responsive: true, displayModeBar: false })
      } else {
        const layers = this.predictionResult.layerActivations || []
        Plotly.react(container, [{
          type: 'bar',
          x: layers.map(l => l.layer),
          y: layers.map(l => l.activation),
          marker: { color: '#a855f7' }
        }], {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 10, r: 20, b: 48, l: 45 },
          xaxis: { gridcolor: gridColor },
          yaxis: { range: [0, 1.05], title: 'Norm Activation', gridcolor: gridColor }
        }, { responsive: true, displayModeBar: false })
      }
    },
    renderFaithfulnessChart() {
      const container = this.$refs.faithfulnessChartRef
      if (!container || !this.xaiOutput?.faithfulness) return
      const f = this.xaiOutput.faithfulness
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'
      const gridColor = this.isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'

      Plotly.react(container, [
        { x: f.stepsPct, y: f.insertionCurve, name: `Insertion (AUC ${f.insertionAUC})`, mode: 'lines+markers', line: { color: '#10b981', width: 2.5 } },
        { x: f.stepsPct, y: f.deletionCurve, name: `Deletion (AUC ${f.deletionAUC})`, mode: 'lines+markers', line: { color: '#ff2a6d', width: 2.5 } }
      ], {
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'transparent',
        font: { color: textColor, size: 11 },
        margin: { t: 24, r: 16, b: 40, l: 48 },
        xaxis: { title: 'Pixels Perturbed (%)', gridcolor: gridColor },
        yaxis: { title: 'Confidence (%)', range: [0, 105], gridcolor: gridColor },
        legend: { orientation: 'h', y: 1.18 }
      }, { responsive: true, displayModeBar: false })
    },
    async confirmDeployModel() {
      const runObj = this.runs[this.deployRun]
      const mObj = runObj?.results?.[this.deployModelChoice]
      if (!mObj) return
      await deployCNNModelToProject({
        model_name: this.deployModelChoice,
        run_name: this.deployRun,
        classes: runObj.classes,
        accuracy: mObj.results.accuracy,
        f1: mObj.results.f1,
        parameters: mObj.parameters,
        weights: mObj.weights,
        bias: mObj.bias
      })
      this.syncFromStore()
      this.showDeployModal = false
      await this.runPredictAndXAI()
      this.notify(`Deployed ${this.deployModelChoice} from ${this.deployRun}!`)
    },
    downloadModelSpec() {
      if (!this.deployedModel) return
      const blob = new Blob([JSON.stringify(this.deployedModel, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${this.deployedModelName.replace(/\s+/g, '_')}.${this.exportFormat}.json`
      a.click()
      URL.revokeObjectURL(url)
    },
    async downloadXAIReport() {
      if (!this.xaiOutput) return
      const canvas = document.createElement('canvas')
      canvas.width = 680
      canvas.height = 220
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#0d0d12'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 14px sans-serif'
      ctx.fillText(`AKI XAI Report — ${this.activeXaiMethodLabel} | Predicted: ${this.predictionResult?.predictedClass} (${this.predictionResult?.confidence}%)`, 16, 26)

      const imgs = await Promise.all([
        this.xaiOutput.originalUrl,
        this.xaiOutput.rawHeatmapUrl,
        this.xaiOutput.overlayUrl,
        this.xaiOutput.maskedFocusUrl
      ].map(src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.src = src })))

      imgs.forEach((im, idx) => {
        ctx.drawImage(im, 16 + idx * 164, 44, 152, 152)
      })

      const a = document.createElement('a')
      a.href = canvas.toDataURL('image/png')
      a.download = `xai_${this.xaiMethod}_${this.activeQueryImage?.filename || 'report'}.png`
      a.click()
    }
  }
}
</script>

<style scoped>
.info-box {
  margin: 10px 14px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 8px;
}
.info-title { font-size: 0.68rem; text-transform: uppercase; color: #888; font-weight: 700; }
.info-value { font-size: 0.85rem; font-weight: 700; color: var(--aki-primary); margin-top: 2px; word-break: break-word; }

.btn-sidebar-deploy {
  margin: 8px 14px;
  width: calc(100% - 28px);
  padding: 10px 12px;
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.16), rgba(0, 128, 255, 0.25));
  border: 1px solid rgba(0, 240, 255, 0.45);
  color: #fff;
  border-radius: 8px;
  font-weight: 700;
  font-size: 0.8rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.download-section { margin: 12px 14px; padding: 12px; border-top: 1px solid var(--border-glass); }
.download-title { font-size: 0.78rem; margin: 0 0 8px; text-transform: uppercase; }

.pill-btn {
  background: rgba(0, 240, 255, 0.12);
  border: 1px solid rgba(0, 240, 255, 0.35);
  color: var(--aki-primary);
  padding: 5px 12px;
  border-radius: 99px;
  font-size: 0.75rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.predict-top-btn {
  background: linear-gradient(135deg, #ff2a6d, #ff5e00);
  color: #fff;
  border: none;
  border-radius: 8px;
  padding: 7px 16px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}

.input-panel-body, .result-panel-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  overflow-y: auto;
  flex: 1;
}

.query-preview-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-glass);
  border-radius: 10px;
}
.query-img { width: 88px; height: 88px; object-fit: cover; border-radius: 8px; border: 1px solid rgba(0, 240, 255, 0.4); }
.query-meta { display: flex; flex-direction: column; gap: 4px; font-size: 0.8rem; }
.query-meta h4 { margin: 0; font-size: 0.92rem; }

.upload-area {
  border: 2px dashed rgba(255, 255, 255, 0.18);
  border-radius: 12px;
  padding: 18px;
  text-align: center;
  cursor: pointer;
  background: rgba(0, 0, 0, 0.25);
  transition: border-color 0.2s;
}
.upload-area:hover { border-color: var(--aki-primary); }
.upload-ico { font-size: 1.8rem; color: var(--aki-primary); margin-bottom: 6px; }
.drag-text { margin: 0 0 3px; font-weight: 700; font-size: 0.86rem; }
.file-limit { margin: 0; font-size: 0.74rem; opacity: 0.7; }

.sample-strip-wrap { display: flex; flex-direction: column; gap: 8px; }
.strip-head { display: flex; justify-content: space-between; align-items: center; font-size: 0.78rem; font-weight: 700; }
.misclassified-chk { display: flex; align-items: center; gap: 5px; font-weight: 500; cursor: pointer; }
.sample-strip { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px; }
.strip-item {
  flex: 0 0 68px;
  border-radius: 8px;
  overflow: hidden;
  border: 2px solid transparent;
  cursor: pointer;
  background: #0a0a0c;
  text-align: center;
}
.strip-item.active { border-color: var(--aki-primary); }
.strip-item.wrong { border-color: #ef4444; }
.strip-item img { width: 68px; height: 58px; object-fit: cover; display: block; }
.strip-lbl { font-size: 0.62rem; display: block; padding: 2px 3px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.empty-predict-box, .empty-xai { text-align: center; padding: 50px 20px; color: #888; }
.empty-predict-box i { font-size: 2.2rem; color: var(--aki-primary); margin-bottom: 10px; }

.prediction-hero-card {
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.12), rgba(255, 42, 109, 0.08));
  border: 1px solid rgba(0, 240, 255, 0.35);
  border-radius: 12px;
  padding: 16px;
  text-align: center;
}
.hero-target-label { font-size: 0.72rem; text-transform: uppercase; letter-spacing: 1px; opacity: 0.75; }
.hero-value { font-size: 1.65rem; font-weight: 800; color: var(--aki-primary); margin: 4px 0 8px; }
.hero-meta-row { display: flex; justify-content: center; gap: 10px; flex-wrap: wrap; }
.confidence-badge { background: rgba(16, 185, 129, 0.2); color: #10b981; padding: 3px 10px; border-radius: 99px; font-size: 0.76rem; font-weight: 700; }
.truth-badge { padding: 3px 10px; border-radius: 99px; font-size: 0.76rem; font-weight: 700; }
.truth-badge.match { background: rgba(16, 185, 129, 0.18); color: #10b981; }
.truth-badge.mismatch { background: rgba(239, 68, 68, 0.2); color: #ef4444; }

.info-stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.stat-card { background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-glass); border-radius: 8px; padding: 8px 10px; display: flex; flex-direction: column; }
.stat-card span { font-size: 0.65rem; opacity: 0.7; text-transform: uppercase; }
.stat-card strong { font-size: 0.82rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.model-pill { background: rgba(0, 240, 255, 0.14); color: var(--aki-primary); padding: 2px 9px; border-radius: 99px; font-size: 0.72rem; font-weight: 700; }

/* XAI Studio */
.xai-studio-panel { min-height: auto; }
.xai-sub { font-size: 0.76rem; opacity: 0.7; margin-top: 2px; }
.xai-controls { display: flex; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
.xai-ctrl { display: flex; flex-direction: column; gap: 3px; }
.xai-ctrl label { font-size: 0.68rem; text-transform: uppercase; font-weight: 700; opacity: 0.78; }
.compact-sel { padding: 6px 10px; min-width: 160px; }

.xai-body { padding: 16px; display: flex; flex-direction: column; gap: 18px; }
.xai-visual-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.xai-card {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--border-glass);
  border-radius: 10px;
  padding: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}
.xai-card-title { font-size: 0.78rem; font-weight: 700; align-self: flex-start; color: var(--aki-primary); }
.xai-img { width: 100%; max-width: 190px; aspect-ratio: 1 / 1; object-fit: contain; border-radius: 8px; background: #07070a; }
.xai-card-foot { font-size: 0.74rem; opacity: 0.8; }
.xai-colorbar { width: 100%; display: flex; align-items: center; gap: 6px; font-size: 0.66rem; }
.bar-grad { flex: 1; height: 7px; border-radius: 99px; background: linear-gradient(90deg, #00008f, #00ffff, #ffff00, #ff0000); }

.xai-metrics-grid { display: grid; grid-template-columns: 1fr 1.2fr; gap: 16px; }
.xai-subcard {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--border-glass);
  border-radius: 10px;
  padding: 14px;
}
.xai-subcard h4 { margin: 0 0 10px; font-size: 0.86rem; display: flex; align-items: center; gap: 7px; color: var(--aki-primary); }
.xai-subcard table { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
.xai-subcard th, .xai-subcard td { padding: 8px 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.06); text-align: left; }
.xai-subcard td.accent { color: #10b981; }

/* Deploy Modal */
.modal-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78); z-index: 2500; display: flex; align-items: center; justify-content: center; }
.deploy-modal { background: #141418; border: 1px solid rgba(0, 240, 255, 0.35); border-radius: 14px; padding: 22px; width: 94%; max-width: 680px; }
.deploy-modal-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.deploy-modal-head h2 { margin: 0; font-size: 1.15rem; }
.modal-exit-btn { background: #dc2626; color: #fff; border: none; padding: 6px 14px; border-radius: 7px; font-weight: 700; cursor: pointer; }
.deploy-filters { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.deploy-filters label { font-size: 0.72rem; text-transform: uppercase; color: #888; font-weight: 700; display: block; margin-bottom: 4px; }
.selected-row td { background: rgba(0, 240, 255, 0.14) !important; }

/* Light Theme */
.img-pipeline-root.light-theme .info-box,
.img-pipeline-root.light-theme .query-preview-card,
.img-pipeline-root.light-theme .stat-card,
.img-pipeline-root.light-theme .xai-card,
.img-pipeline-root.light-theme .xai-subcard { background: #fbf9f5; border-color: #d8d0c0; }
.img-pipeline-root.light-theme .upload-area { background: #fbf9f5; border-color: #c8c0b0; }
.img-pipeline-root.light-theme .btn-sidebar-deploy { background: #2c2825; border-color: #2c2825; }
.img-pipeline-root.light-theme .pill-btn { background: rgba(255, 255, 255, 0.16); color: #ffffff; border-color: rgba(255, 255, 255, 0.45); }
.img-pipeline-root.light-theme .panel-head .xai-sub,
.img-pipeline-root.light-theme .panel-head .xai-ctrl label { color: rgba(255, 255, 255, 0.9); }
.img-pipeline-root.light-theme .panel-head .compact-sel { background: rgba(255, 255, 255, 0.95); color: #2c2825; }
.img-pipeline-root.light-theme .prediction-hero-card { background: rgba(20, 17, 15, 0.08); border-color: rgba(20, 17, 15, 0.35); }
.img-pipeline-root.light-theme .deploy-modal { background: #fff; color: #2c2825; border-color: #2c2825; }

@media (max-width: 980px) {
  .xai-visual-grid { grid-template-columns: repeat(2, 1fr); }
  .xai-metrics-grid, .info-stats-grid { grid-template-columns: 1fr 1fr; }
}
</style>
