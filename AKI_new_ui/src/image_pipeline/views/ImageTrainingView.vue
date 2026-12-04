<template>
  <ImagePipelineShell
    active-step="training"
    brand-title="AKI CNN TRAIN"
    brand-icon="fa-brain"
    :is-loading="isLoading"
    :loading-text="jobStatus"
    :toast-message="toastMessage"
    @theme-changed="onThemeChanged"
  >
    <template #sidebar-tools>
      <div class="target-info hide-on-collapse">
        <span class="target-info-label">Vision Task &amp; Tensor</span>
        <span class="target-info-name">{{ activeClasses.length }} Classes · {{ inputTensorLabel }}</span>
      </div>

      <button class="btn-select-features hide-on-collapse" @click="showClassModal = true">
        <span>Configure Classes</span>
        <span class="feat-count-badge">{{ selectedClasses.length }}</span>
      </button>

      <div class="section-title hide-on-collapse">CNN ARCHITECTURES</div>

      <div class="models-grid hide-on-collapse">
        <label v-for="arch in architectures" :key="arch.id" class="model-checkbox">
          <input type="checkbox" :value="arch.id" v-model="selectedArchIds" />
          <div class="arch-label-wrap">
            <span>{{ arch.name }}</span>
            <small>{{ arch.paramsM }} params</small>
          </div>
        </label>
      </div>

      <button class="adjust-params hide-on-collapse" @click="showParams = !showParams">
        <span>CNN Hyperparameters</span>
        <i class="fa-solid fa-chevron-down" :class="{ rotated: showParams }"></i>
      </button>

      <div class="params-section hide-on-collapse" v-show="showParams">
        <div class="param-input-group">
          <label class="param-label">Epochs</label>
          <input type="number" class="param-input" v-model.number="hyperparams.epochs" min="5" max="60" />
        </div>
        <div class="param-input-group">
          <label class="param-label">Batch Size</label>
          <select class="param-input" v-model.number="hyperparams.batchSize">
            <option :value="16">16</option>
            <option :value="32">32</option>
            <option :value="64">64</option>
          </select>
        </div>
        <div class="param-input-group">
          <label class="param-label">Learning Rate</label>
          <input type="number" class="param-input" v-model.number="hyperparams.learningRate" step="0.0005" min="0.0001" max="0.1" />
        </div>
        <div class="param-input-group">
          <label class="param-label">Optimizer</label>
          <select class="param-input" v-model="hyperparams.optimizer">
            <option value="Adam">Adam</option>
            <option value="AdamW">AdamW</option>
            <option value="SGD">SGD (Momentum)</option>
          </select>
        </div>
        <div class="param-input-group">
          <label class="param-label">Dropout Rate</label>
          <input type="number" class="param-input" v-model.number="hyperparams.dropout" step="0.05" min="0" max="0.7" />
        </div>
      </div>

      <div class="test-crossval-row hide-on-collapse">
        <div class="custom-select-wrapper">
          <select class="f-input" v-model.number="hyperparams.testSize">
            <option :value="15">Test: 15%</option>
            <option :value="20">Test: 20%</option>
            <option :value="30">Test: 30%</option>
          </select>
          <i class="fa-solid fa-chevron-down select-icon"></i>
        </div>
        <div class="custom-select-wrapper">
          <select class="f-input" v-model.number="hyperparams.valSize">
            <option :value="10">Val: 10%</option>
            <option :value="15">Val: 15%</option>
            <option :value="20">Val: 20%</option>
          </select>
          <i class="fa-solid fa-chevron-down select-icon"></i>
        </div>
      </div>
    </template>

    <template #sidebar-footer>
      <button class="nav-prev" @click="$router.push('/image-pipeline/process')">
        <i class="fa-solid fa-arrow-left"></i>
        <span class="nav-btn-text">PREVIOUS</span>
      </button>
      <button class="nav-next" @click="startCNNTraining" :disabled="isTraining">
        <i class="fa-solid fa-bolt"></i>
        <span class="nav-btn-text">{{ isTraining ? 'TRAINING CNN...' : 'TRAIN CNN MODEL' }}</span>
      </button>
      <button class="nav-next" style="background: #10b981;" @click="$router.push('/image-pipeline/xai')">
        <span class="nav-btn-text">PREDICT &amp; XAI</span>
        <i class="fa-solid fa-arrow-right"></i>
      </button>
    </template>

    <!-- Live Epoch Stream Banner during training -->
    <div v-if="liveEpochBanner" class="live-epoch-banner">
      <div class="live-left">
        <span class="pulse-dot"></span>
        <strong>{{ liveEpochBanner.archName }}</strong>
        <span>Epoch {{ liveEpochBanner.epoch }} / {{ liveEpochBanner.epochs }}</span>
      </div>
      <div class="live-metrics">
        <span>Train Acc: <strong>{{ liveEpochBanner.trainAcc }}%</strong></span>
        <span>Val Acc: <strong>{{ liveEpochBanner.valAcc }}%</strong></span>
        <span>Train Loss: <strong>{{ liveEpochBanner.trainLoss }}</strong></span>
        <span>Val Loss: <strong>{{ liveEpochBanner.valLoss }}</strong></span>
      </div>
    </div>

    <!-- Dual Panels -->
    <div class="content-grid">
      <!-- LEFT PANEL: Selected Run & Model Curves / Report / Confusion Matrix / Architecture -->
      <div class="glass-panel">
        <div class="panel-head">
          <div class="selector-bar">
            <span class="panel-label">Run:</span>
            <div class="custom-select-wrapper compact">
              <select class="f-input" v-model="selectedRunKey">
                <option v-for="r in runKeys" :key="r" :value="r">{{ r }}</option>
              </select>
              <i class="fa-solid fa-chevron-down select-icon"></i>
            </div>
            <span class="panel-label">CNN:</span>
            <div class="custom-select-wrapper compact wide">
              <select class="f-input" v-model="selectedModelName">
                <option v-for="m in activeRunModelNames" :key="m" :value="m">{{ m }}</option>
              </select>
              <i class="fa-solid fa-chevron-down select-icon"></i>
            </div>
          </div>
        </div>

        <div class="sub-tabs">
          <span class="tab" :class="{ active: currentTab === 'curves' }" @click="currentTab = 'curves'">Loss &amp; Acc Curves</span>
          <span class="tab" :class="{ active: currentTab === 'result' }" @click="currentTab = 'result'">Result</span>
          <span class="tab" :class="{ active: currentTab === 'report' }" @click="currentTab = 'report'">Report</span>
          <span class="tab" :class="{ active: currentTab === 'confusion' }" @click="currentTab = 'confusion'">Confusion Matrix</span>
          <span class="tab" :class="{ active: currentTab === 'selections' }" @click="currentTab = 'selections'">Architecture</span>
        </div>

        <div class="panel-body-scroll">
          <!-- TAB 1: TRAINING & VALIDATION LOSS / ACCURACY CURVES -->
          <div v-if="currentTab === 'curves'" class="tab-section">
            <div v-if="!activeModelObj" class="empty-train-msg">
              Select CNN architectures on the left and click <strong>TRAIN CNN MODEL</strong> to inspect Training &amp; Validation Loss and Accuracy curves.
            </div>
            <template v-else>
              <div class="curve-kpi-row">
                <div class="curve-kpi">
                  <span>Final Train Acc</span>
                  <strong>{{ activeModelObj.history.final_train_acc }}%</strong>
                </div>
                <div class="curve-kpi">
                  <span>Final Val Acc</span>
                  <strong class="accent">{{ activeModelObj.history.final_val_acc }}%</strong>
                </div>
                <div class="curve-kpi">
                  <span>Final Train Loss</span>
                  <strong>{{ activeModelObj.history.final_train_loss }}</strong>
                </div>
                <div class="curve-kpi">
                  <span>Best Val Loss</span>
                  <strong class="accent">{{ activeModelObj.history.best_val_loss }} (Ep {{ activeModelObj.history.best_epoch }})</strong>
                </div>
              </div>

              <div class="curve-card">
                <div class="curve-header">
                  <span><i class="fa-solid fa-chart-line"></i> Training vs Validation Accuracy Curve</span>
                  <button class="mini-dl-btn" @click="downloadChart('acc')"><i class="fa-solid fa-download"></i> PNG</button>
                </div>
                <div ref="accCurveRef" class="curve-canvas"></div>
              </div>

              <div class="curve-card">
                <div class="curve-header">
                  <span><i class="fa-solid fa-wave-square"></i> Training vs Validation Loss Curve</span>
                  <button class="mini-dl-btn" @click="downloadChart('loss')"><i class="fa-solid fa-download"></i> PNG</button>
                </div>
                <div ref="lossCurveRef" class="curve-canvas"></div>
              </div>
            </template>
          </div>

          <!-- TAB 2: RESULT METRICS BAR -->
          <div v-if="currentTab === 'result'" class="tab-section">
            <div ref="resultBarRef" style="height: 350px; width: 100%;"></div>
          </div>

          <!-- TAB 3: CLASSIFICATION REPORT -->
          <div v-if="currentTab === 'report'" class="table-wrap" style="padding: 12px;">
            <table v-if="reportRows.length">
              <thead>
                <tr>
                  <th>Class / Average</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1-Score</th>
                  <th>Support</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in reportRows" :key="row.label" :class="{ 'highlight-row': ['accuracy', 'macro avg', 'weighted avg'].includes(row.label) }">
                  <td style="font-weight: 700;">{{ row.label }}</td>
                  <td v-if="row.label === 'accuracy'" colspan="2" style="text-align:center; opacity: 0.5;">—</td>
                  <td v-else>{{ (row.precision * 100).toFixed(2) }}%</td>
                  <td v-if="row.label !== 'accuracy'">{{ (row.recall * 100).toFixed(2) }}%</td>
                  <td>{{ (row.f1 * 100).toFixed(2) }}%</td>
                  <td>{{ row.support }}</td>
                </tr>
              </tbody>
            </table>
            <div v-else class="empty-train-msg">No classification report yet. Train a CNN model first.</div>
          </div>

          <!-- TAB 4: CONFUSION MATRIX -->
          <div v-if="currentTab === 'confusion'" class="tab-section">
            <div v-if="activeModelObj?.results?.confusion_matrix" class="cm-container">
              <div class="cm-toolbar">
                <span class="cm-title">Test Set Confusion Matrix ({{ activeModelNameDisplay }})</span>
                <div class="cm-toggle-group">
                  <button :class="{ active: !normalizeCM }" @click="normalizeCM = false; renderCM()">Counts</button>
                  <button :class="{ active: normalizeCM }" @click="normalizeCM = true; renderCM()">Percent %</button>
                </div>
              </div>
              <div ref="cmHeatmapRef" style="height: 310px; width: 100%;"></div>
              <div class="table-wrap" style="margin-top: 10px;">
                <table>
                  <thead>
                    <tr>
                      <th>Actual \ Predicted</th>
                      <th v-for="cls in activeModelObj.results.class_names" :key="cls">{{ cls }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, rIdx) in activeModelObj.results.confusion_matrix" :key="rIdx">
                      <td style="font-weight: 700;">{{ activeModelObj.results.class_names[rIdx] }}</td>
                      <td
                        v-for="(val, cIdx) in row"
                        :key="cIdx"
                        :class="{ 'matrix-diagonal': rIdx === cIdx }"
                      >
                        {{ val }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
            <div v-else class="empty-train-msg">Train a CNN model to inspect its Confusion Matrix.</div>
          </div>

          <!-- TAB 5: ARCHITECTURE & SELECTIONS -->
          <div v-if="currentTab === 'selections'" class="tab-section">
            <div v-if="activeModelObj" class="arch-cards">
              <div class="sel-grid">
                <div class="sel-card"><span>Input Tensor</span><strong>{{ activeModelObj.parameters.input_shape }}</strong></div>
                <div class="sel-card"><span>Parameters / FLOPs</span><strong>{{ activeModelObj.parameters.params_count }} · {{ activeModelObj.parameters.flops }}</strong></div>
                <div class="sel-card"><span>Split (Tr / Va / Te)</span><strong>{{ activeModelObj.splitCounts.train }} / {{ activeModelObj.splitCounts.val }} / {{ activeModelObj.splitCounts.test }}</strong></div>
                <div class="sel-card"><span>Test Accuracy</span><strong class="accent">{{ activeModelObj.results.accuracy }}%</strong></div>
              </div>

              <div class="layers-box">
                <h4>CNN Layer Topology</h4>
                <div class="layer-flow">
                  <span v-for="(lyr, idx) in activeModelObj.parameters.layers" :key="idx" class="layer-pill">
                    {{ idx + 1 }}. {{ lyr }}
                  </span>
                </div>
              </div>

              <div class="code-block">
                <pre>{{ JSON.stringify(activeModelObj.parameters, null, 2) }}</pre>
              </div>
            </div>
            <div v-else class="empty-train-msg">Train a model to view CNN layer topology &amp; hyperparameters.</div>
          </div>
        </div>
      </div>

      <!-- RIGHT PANEL: Multi-CNN & Multi-Run Comparison -->
      <div class="glass-panel">
        <div class="panel-head">
          <div class="comparison-tabs">
            <span class="comparison-tab" :class="{ active: comparisonMode === 'run' }" @click="comparisonMode = 'run'">Run Comparison</span>
            <span class="comparison-tab" :class="{ active: comparisonMode === 'result' }" @click="comparisonMode = 'result'">Result Comparison</span>
            <span class="comparison-tab" :class="{ active: comparisonMode === 'curves_compare' }" @click="comparisonMode = 'curves_compare'">Val Curves Overlay</span>
          </div>
        </div>

        <div class="chart-filters">
          <div class="filter-group" v-if="comparisonMode !== 'result'">
            <label>Which Run?</label>
            <div class="custom-select-wrapper">
              <select class="f-input" v-model="selectedRunKey">
                <option v-for="r in runKeys" :key="r" :value="r">{{ r }}</option>
              </select>
              <i class="fa-solid fa-chevron-down select-icon"></i>
            </div>
          </div>
          <div class="filter-group">
            <label>Evaluation Metric</label>
            <div class="custom-select-wrapper">
              <select class="f-input" v-model="comparisonMetric">
                <option value="accuracy">Accuracy (%)</option>
                <option value="f1">F1-Score (%)</option>
                <option value="precision">Precision (%)</option>
                <option value="recall">Recall (%)</option>
                <option value="auc">ROC-AUC</option>
                <option value="val_loss">Validation Loss</option>
              </select>
              <i class="fa-solid fa-chevron-down select-icon"></i>
            </div>
          </div>
        </div>

        <div class="panel-body-scroll">
          <div ref="comparisonChartRef" style="height: 360px; width: 100%;"></div>

          <div v-if="activeRunObj" class="table-wrap" style="margin-top: 12px;">
            <table>
              <thead>
                <tr>
                  <th>CNN Architecture</th>
                  <th>Accuracy</th>
                  <th>F1-Score</th>
                  <th>Val Loss</th>
                  <th>ROC-AUC</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(mObj, mName) in activeRunObj.results" :key="mName">
                  <td style="font-weight: 700;">{{ mName }}</td>
                  <td>{{ mObj.results.accuracy }}%</td>
                  <td>{{ mObj.results.f1 }}%</td>
                  <td>{{ mObj.history.final_val_loss }}</td>
                  <td>{{ mObj.results.auc }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- Configure Classes Modal -->
    <transition name="fade">
      <div v-if="showClassModal" class="modal-backdrop" @click="showClassModal = false">
        <div class="class-modal" @click.stop>
          <h3>Configure Target Classes for CNN Training</h3>
          <p>Select at least 2 classes to include in this training run.</p>
          <div class="class-chips">
            <label v-for="cls in activeClasses" :key="cls" class="chip-opt" :class="{ selected: selectedClasses.includes(cls) }">
              <input type="checkbox" :value="cls" v-model="selectedClasses" />
              <span>{{ cls }} ({{ datasetSummary.classCounts[cls] }} imgs)</span>
            </label>
          </div>
          <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:16px;">
            <button class="nav-prev" style="width:auto; padding:8px 16px;" @click="showClassModal = false">Done</button>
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
  saveTrainingRunToImageProject,
  deployCNNModelToProject
} from '../store/imagePipelineStore.js'
import { computeDatasetSummary } from '../utils/imageProcessor.js'
import { CNN_ARCHITECTURES, trainSingleCNN } from '../utils/cnnEngine.js'

const COLORS = ['#00f0ff', '#ff2a6d', '#10b981', '#ffaa00', '#a855f7', '#38bdf8', '#fb923c', '#ec4899']

export default {
  name: 'ImageTrainingView',
  components: { ImagePipelineShell },
  data() {
    return {
      isDarkTheme: true,
      isLoading: false,
      isTraining: false,
      jobStatus: '',
      toastMessage: '',
      showParams: false,
      showClassModal: false,
      normalizeCM: false,
      architectures: CNN_ARCHITECTURES,
      selectedArchIds: ['custom_cnn', 'resnet18', 'mobilenetv2'],
      selectedClasses: [],
      hyperparams: {
        epochs: 20,
        batchSize: 32,
        learningRate: 0.001,
        optimizer: 'Adam',
        dropout: 0.25,
        testSize: 20,
        valSize: 15
      },
      images: [],
      preprocessCfg: {},
      runs: {},
      selectedRunKey: '',
      selectedModelName: '',
      currentTab: 'curves',
      comparisonMode: 'run',
      comparisonMetric: 'accuracy',
      liveEpochBanner: null
    }
  },
  computed: {
    datasetSummary() { return computeDatasetSummary(this.images) },
    activeClasses() { return this.datasetSummary.classes },
    inputTensorLabel() {
      const sz = this.preprocessCfg?.targetSize || this.datasetSummary.avgWidth || 128
      const ch = this.preprocessCfg?.colorMode === 'grayscale' ? 1 : 3
      return `${sz}×${sz}×${ch}`
    },
    runKeys() {
      return Object.keys(this.runs || {})
    },
    activeRunObj() {
      if (!this.selectedRunKey) return null
      return this.runs[this.selectedRunKey] || null
    },
    activeRunModelNames() {
      if (!this.activeRunObj?.results) return []
      return Object.keys(this.activeRunObj.results)
    },
    activeModelNameDisplay() {
      return this.selectedModelName || this.activeRunModelNames[0] || ''
    },
    activeModelObj() {
      if (!this.activeRunObj?.results) return null
      return this.activeRunObj.results[this.activeModelNameDisplay] || null
    },
    reportRows() {
      const rep = this.activeModelObj?.results?.report
      if (!rep) return []
      const rows = []
      for (const [key, val] of Object.entries(rep)) {
        if (key === 'accuracy') {
          rows.push({ label: 'accuracy', precision: 0, recall: 0, f1: val, support: rep['macro avg']?.support || '' })
        } else if (val && typeof val === 'object') {
          rows.push({
            label: key,
            precision: val.precision,
            recall: val.recall,
            f1: val['f1-score'],
            support: val.support
          })
        }
      }
      return rows
    }
  },
  watch: {
    selectedRunKey() {
      if (this.activeRunModelNames.length && !this.activeRunModelNames.includes(this.selectedModelName)) {
        this.selectedModelName = this.activeRunModelNames[0]
      }
      this.$nextTick(() => this.renderActiveCharts())
    },
    selectedModelName() {
      this.$nextTick(() => this.renderActiveCharts())
    },
    currentTab() {
      this.$nextTick(() => this.renderActiveCharts())
    },
    comparisonMode() {
      this.$nextTick(() => this.renderComparisonChart())
    },
    comparisonMetric() {
      this.$nextTick(() => this.renderComparisonChart())
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'
    await initImagePipelineStore()
    this.syncFromStore()
    this.$nextTick(() => this.renderActiveCharts())
  },
  beforeUnmount() {
    ['accCurveRef', 'lossCurveRef', 'resultBarRef', 'cmHeatmapRef', 'comparisonChartRef'].forEach(r => {
      if (this.$refs[r]) Plotly.purge(this.$refs[r])
    })
  },
  methods: {
    syncFromStore() {
      const proj = getActiveImageProject()
      if (!proj) {
        this.$router.push('/image-pipeline')
        return
      }
      this.images = getActiveImagesList(proj)
      this.preprocessCfg = proj.preprocess_config || {}
      this.selectedClasses = [...this.activeClasses]
      this.runs = proj.runs || {}
      const keys = Object.keys(this.runs)
      if (keys.length) {
        if (!this.selectedRunKey || !this.runs[this.selectedRunKey]) {
          this.selectedRunKey = keys[keys.length - 1]
        }
        const models = Object.keys(this.runs[this.selectedRunKey]?.results || {})
        if (models.length && !this.selectedModelName) {
          this.selectedModelName = models[0]
        }
      }
    },
    onThemeChanged(v) {
      this.isDarkTheme = v
      this.$nextTick(() => this.renderActiveCharts())
    },
    notify(msg) {
      this.toastMessage = msg
      setTimeout(() => { this.toastMessage = '' }, 3500)
    },
    async startCNNTraining() {
      if (this.selectedClasses.length < 2) {
        alert('Please keep at least 2 classes for CNN classification.')
        return
      }
      if (!this.selectedArchIds.length) {
        alert('Select at least one CNN architecture.')
        return
      }

      this.isTraining = true
      this.isLoading = false
      const runResults = {}

      try {
        for (const archId of this.selectedArchIds) {
          const trained = await trainSingleCNN({
            archId,
            images: this.images,
            classes: this.selectedClasses,
            hyperparams: this.hyperparams,
            onEpoch: (epInfo) => {
              this.liveEpochBanner = epInfo
            }
          })
          runResults[trained.archName] = trained
        }

        const runIndex = Object.keys(this.runs || {}).length + 1
        const runName = `Run ${runIndex}`
        const runData = {
          run_name: runName,
          problem_type: 'Image Classification',
          classes: [...this.selectedClasses],
          hyperparams: { ...this.hyperparams },
          results: runResults,
          created_at: new Date().toISOString()
        }

        await saveTrainingRunToImageProject(runName, runData)

        // Auto-deploy highest-accuracy model so Predict & XAI works immediately
        const bestEntry = Object.entries(runResults).sort((a, b) => b[1].results.accuracy - a[1].results.accuracy)[0]
        if (bestEntry) {
          await deployCNNModelToProject({
            model_name: bestEntry[0],
            run_name: runName,
            classes: [...this.selectedClasses],
            accuracy: bestEntry[1].results.accuracy,
            f1: bestEntry[1].results.f1,
            parameters: bestEntry[1].parameters,
            weights: bestEntry[1].weights,
            bias: bestEntry[1].bias
          })
        }

        this.syncFromStore()
        this.selectedRunKey = runName
        this.selectedModelName = bestEntry ? bestEntry[0] : Object.keys(runResults)[0]
        this.currentTab = 'curves'
        this.$nextTick(() => this.renderActiveCharts())
        this.notify(`CNN ${runName} completed! Best model: ${this.selectedModelName}`)
      } catch (err) {
        alert('Training Error: ' + (err.message || err))
      } finally {
        this.isTraining = false
        this.liveEpochBanner = null
      }
    },
    renderActiveCharts() {
      this.renderCurves()
      this.renderResultBar()
      this.renderCM()
      this.renderComparisonChart()
    },
    renderCurves() {
      if (this.currentTab !== 'curves' || !this.activeModelObj?.history) return
      const h = this.activeModelObj.history
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'
      const gridColor = this.isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'

      if (this.$refs.accCurveRef) {
        Plotly.react(this.$refs.accCurveRef, [
          { x: h.epochs, y: h.train_acc, name: 'Train Accuracy', mode: 'lines+markers', line: { color: '#00f0ff', width: 2.5 }, marker: { size: 5 } },
          { x: h.epochs, y: h.val_acc, name: 'Validation Accuracy', mode: 'lines+markers', line: { color: '#ff2a6d', width: 2.5, dash: 'dot' }, marker: { size: 5 } }
        ], {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 24, r: 20, b: 40, l: 50 },
          xaxis: { title: 'Epoch', gridcolor: gridColor },
          yaxis: { title: 'Accuracy (%)', range: [0, 102], gridcolor: gridColor },
          legend: { orientation: 'h', y: 1.15 }
        }, { responsive: true, displayModeBar: false })
      }

      if (this.$refs.lossCurveRef) {
        Plotly.react(this.$refs.lossCurveRef, [
          { x: h.epochs, y: h.train_loss, name: 'Train Loss', mode: 'lines+markers', line: { color: '#10b981', width: 2.5 }, marker: { size: 5 } },
          { x: h.epochs, y: h.val_loss, name: 'Validation Loss', mode: 'lines+markers', line: { color: '#ffaa00', width: 2.5, dash: 'dot' }, marker: { size: 5 } }
        ], {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 24, r: 20, b: 40, l: 50 },
          xaxis: { title: 'Epoch', gridcolor: gridColor },
          yaxis: { title: 'Cross-Entropy Loss', gridcolor: gridColor },
          legend: { orientation: 'h', y: 1.15 }
        }, { responsive: true, displayModeBar: false })
      }
    },
    renderResultBar() {
      if (this.currentTab !== 'result' || !this.$refs.resultBarRef || !this.activeRunObj?.results) return
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'
      const gridColor = this.isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'
      const names = Object.keys(this.activeRunObj.results)
      const vals = names.map(n => this.activeRunObj.results[n].results.f1)

      Plotly.react(this.$refs.resultBarRef, [{
        type: 'bar',
        x: names,
        y: vals,
        text: vals.map(v => v.toFixed(1) + '%'),
        textposition: 'outside',
        marker: { color: names.map((_, i) => COLORS[i % COLORS.length]) }
      }], {
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'transparent',
        font: { color: textColor, size: 11 },
        margin: { t: 30, r: 20, b: 60, l: 50 },
        xaxis: { gridcolor: gridColor, tickangle: -15 },
        yaxis: { title: 'F1-Score (%)', range: [0, 110], gridcolor: gridColor }
      }, { responsive: true, displayModeBar: false })
    },
    renderCM() {
      if (this.currentTab !== 'confusion' || !this.$refs.cmHeatmapRef || !this.activeModelObj?.results?.confusion_matrix) return
      const cm = this.activeModelObj.results.confusion_matrix
      const classes = this.activeModelObj.results.class_names
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'

      const z = cm.map(row => {
        if (!this.normalizeCM) return row
        const rowSum = row.reduce((a, b) => a + b, 0) || 1
        return row.map(v => Number(((v / rowSum) * 100).toFixed(1)))
      })

      const annotations = []
      for (let i = 0; i < classes.length; i++) {
        for (let j = 0; j < classes.length; j++) {
          annotations.push({
            x: classes[j],
            y: classes[i],
            text: this.normalizeCM ? `${z[i][j]}%` : `${z[i][j]}`,
            font: { color: '#fff', size: 13, weight: 700 },
            showarrow: false
          })
        }
      }

      Plotly.react(this.$refs.cmHeatmapRef, [{
        type: 'heatmap',
        x: classes,
        y: classes,
        z,
        colorscale: this.isDarkTheme ? 'Electric' : 'Blues',
        showscale: true
      }], {
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'transparent',
        font: { color: textColor, size: 11 },
        margin: { t: 20, r: 30, b: 55, l: 90 },
        xaxis: { title: 'Predicted Class' },
        yaxis: { title: 'Actual Class', autorange: 'reversed' },
        annotations
      }, { responsive: true, displayModeBar: false })
    },
    renderComparisonChart() {
      const container = this.$refs.comparisonChartRef
      if (!container) return
      const textColor = this.isDarkTheme ? '#cbd5e1' : '#334155'
      const gridColor = this.isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'

      if (!this.runKeys.length) {
        Plotly.react(container, [], {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          annotations: [{ text: 'Train CNN models to view comparison.', showarrow: false, font: { color: '#888', size: 13 } }],
          xaxis: { visible: false },
          yaxis: { visible: false }
        }, { responsive: true, displayModeBar: false })
        return
      }

      const getVal = (mObj) => {
        if (!mObj) return 0
        if (this.comparisonMetric === 'val_loss') return mObj.history?.final_val_loss || 0
        return mObj.results?.[this.comparisonMetric] || 0
      }

      if (this.comparisonMode === 'run' && this.activeRunObj?.results) {
        const names = Object.keys(this.activeRunObj.results)
        const vals = names.map(n => getVal(this.activeRunObj.results[n]))
        Plotly.react(container, [{
          type: 'bar',
          orientation: 'h',
          y: names,
          x: vals,
          text: vals.map(v => ['accuracy', 'f1', 'precision', 'recall'].includes(this.comparisonMetric) ? v.toFixed(1) + '%' : v.toFixed(4)),
          textposition: 'outside',
          marker: { color: names.map((_, i) => COLORS[i % COLORS.length]) }
        }], {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 25, r: 50, b: 40, l: 140 },
          xaxis: { gridcolor: gridColor, automargin: true },
          yaxis: { gridcolor: gridColor, automargin: true }
        }, { responsive: true, displayModeBar: false })
      } else if (this.comparisonMode === 'curves_compare' && this.activeRunObj?.results) {
        const isLoss = this.comparisonMetric === 'val_loss'
        const traces = Object.entries(this.activeRunObj.results).map(([name, mObj], idx) => ({
          x: mObj.history.epochs,
          y: isLoss ? mObj.history.val_loss : mObj.history.val_acc,
          name,
          mode: 'lines+markers',
          line: { color: COLORS[idx % COLORS.length], width: 2.5 }
        }))
        Plotly.react(container, traces, {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 25, r: 20, b: 45, l: 55 },
          xaxis: { title: 'Epoch', gridcolor: gridColor },
          yaxis: { title: isLoss ? 'Validation Loss' : 'Validation Accuracy (%)', gridcolor: gridColor },
          legend: { orientation: 'h', y: 1.15 }
        }, { responsive: true, displayModeBar: false })
      } else {
        const allModels = new Set()
        this.runKeys.forEach(rk => Object.keys(this.runs[rk]?.results || {}).forEach(m => allModels.add(m)))
        const traces = Array.from(allModels).map((mName, idx) => ({
          x: this.runKeys,
          y: this.runKeys.map(rk => getVal(this.runs[rk]?.results?.[mName])),
          name: mName,
          mode: 'lines+markers',
          line: { color: COLORS[idx % COLORS.length], width: 2.5 }
        }))
        Plotly.react(container, traces, {
          paper_bgcolor: 'transparent',
          plot_bgcolor: 'transparent',
          font: { color: textColor, size: 11 },
          margin: { t: 25, r: 20, b: 45, l: 55 },
          xaxis: { gridcolor: gridColor },
          yaxis: { gridcolor: gridColor },
          legend: { orientation: 'h', y: 1.15 }
        }, { responsive: true, displayModeBar: false })
      }
    },
    downloadChart(kind) {
      const ref = kind === 'acc' ? this.$refs.accCurveRef : this.$refs.lossCurveRef
      if (!ref) return
      Plotly.downloadImage(ref, {
        format: 'png',
        width: 1000,
        height: 550,
        filename: `${this.activeModelNameDisplay}_${kind}_curve`
      })
    }
  }
}
</script>

<style scoped>
.target-info {
  margin: 10px 14px;
  padding: 12px;
  background: rgba(0, 240, 255, 0.06);
  border: 1px solid rgba(0, 240, 255, 0.2);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.target-info-label { font-size: 0.68rem; text-transform: uppercase; color: #888; font-weight: 700; }
.target-info-name { font-size: 0.9rem; font-weight: 700; color: var(--aki-primary); }

.btn-select-features {
  margin: 0 14px 10px;
  width: calc(100% - 28px);
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(0, 240, 255, 0.35);
  color: var(--aki-primary);
  border-radius: 7px;
  cursor: pointer;
  font-weight: 700;
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.feat-count-badge { background: var(--aki-primary); color: #050b14; padding: 1px 8px; border-radius: 99px; font-size: 0.75rem; font-weight: 800; }

.models-grid { display: flex; flex-direction: column; gap: 6px; padding: 0 14px 10px; }
.model-checkbox {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 7px 10px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  cursor: pointer;
  font-size: 0.8rem;
}
.model-checkbox:hover { border-color: rgba(0, 240, 255, 0.35); }
.arch-label-wrap { display: flex; flex-direction: column; line-height: 1.2; }
.arch-label-wrap small { font-size: 0.68rem; opacity: 0.6; }

.adjust-params {
  margin: 6px 14px;
  width: calc(100% - 28px);
  padding: 10px 12px;
  background: transparent;
  border: 1px solid #333;
  color: #bbb;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.8rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.adjust-params i.rotated { transform: rotate(180deg); }

.params-section { padding: 10px 14px; display: flex; flex-direction: column; gap: 8px; }
.param-input-group { display: flex; flex-direction: column; gap: 3px; }
.param-label { font-size: 0.68rem; color: #888; text-transform: uppercase; font-weight: 700; }
.param-input { background: #14151a; border: 1px solid #333; color: #fff; padding: 7px 10px; border-radius: 5px; font-size: 0.8rem; }

.test-crossval-row { display: flex; gap: 8px; padding: 10px 14px; }
.test-crossval-row .custom-select-wrapper { flex: 1; }

.live-epoch-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 10px 18px;
  border-radius: 10px;
  background: linear-gradient(90deg, rgba(0, 240, 255, 0.12), rgba(255, 42, 109, 0.1));
  border: 1px solid rgba(0, 240, 255, 0.35);
  font-size: 0.84rem;
}
.live-left, .live-metrics { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.pulse-dot { width: 10px; height: 10px; border-radius: 50%; background: #10b981; box-shadow: 0 0 10px #10b981; }

.selector-bar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.custom-select-wrapper.compact { min-width: 110px; }
.custom-select-wrapper.compact.wide { min-width: 175px; }

.panel-body-scroll { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 12px; }
.tab-section { display: flex; flex-direction: column; gap: 14px; }
.empty-train-msg { text-align: center; padding: 55px 20px; color: #888; font-size: 0.9rem; }

.curve-kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.curve-kpi {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-glass);
  border-radius: 8px;
  padding: 9px 11px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.curve-kpi span { font-size: 0.68rem; color: #888; text-transform: uppercase; font-weight: 700; }
.curve-kpi strong { font-size: 0.95rem; }
.curve-kpi strong.accent { color: var(--aki-primary); }

.curve-card {
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid var(--border-glass);
  border-radius: 10px;
  padding: 10px 12px;
}
.curve-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.82rem;
  font-weight: 700;
  margin-bottom: 4px;
}
.mini-dl-btn {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: inherit;
  border-radius: 6px;
  padding: 3px 9px;
  font-size: 0.7rem;
  cursor: pointer;
}
.curve-canvas { height: 225px; width: 100%; }

.highlight-row td { background: rgba(0, 240, 255, 0.08); font-weight: 700; }
.matrix-diagonal { background: rgba(0, 240, 255, 0.18) !important; color: var(--aki-primary) !important; font-weight: 800; }

.cm-toolbar { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; }
.cm-title { font-size: 0.88rem; font-weight: 700; }
.cm-toggle-group { display: flex; gap: 4px; background: rgba(255, 255, 255, 0.05); padding: 3px; border-radius: 7px; }
.cm-toggle-group button { background: transparent; border: none; color: #999; padding: 4px 10px; border-radius: 5px; font-size: 0.74rem; cursor: pointer; font-weight: 600; }
.cm-toggle-group button.active { background: var(--aki-primary); color: #050b14; }

.sel-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.sel-card { background: rgba(0, 0, 0, 0.3); border: 1px solid rgba(0, 240, 255, 0.18); border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; }
.sel-card span { font-size: 0.68rem; color: var(--aki-primary); text-transform: uppercase; font-weight: 700; }
.sel-card strong.accent { color: #10b981; }

.layers-box h4 { font-size: 0.82rem; margin: 4px 0 8px; }
.layer-flow { display: flex; flex-wrap: wrap; gap: 6px; }
.layer-pill { font-size: 0.74rem; padding: 5px 10px; border-radius: 6px; background: rgba(0, 240, 255, 0.09); border: 1px solid rgba(0, 240, 255, 0.25); }
.code-block { background: rgba(0, 0, 0, 0.45); border: 1px solid #333; border-radius: 8px; padding: 12px; font-size: 0.76rem; overflow-x: auto; }

.comparison-tabs { display: flex; gap: 18px; flex-wrap: wrap; }
.comparison-tab { font-size: 0.84rem; font-weight: 700; color: #888; cursor: pointer; padding-bottom: 4px; border-bottom: 2px solid transparent; }
.comparison-tab.active { color: var(--aki-danger); border-bottom-color: var(--aki-danger); }
.chart-filters { display: flex; gap: 14px; padding: 10px 16px; border-bottom: 1px solid var(--border-glass); }
.filter-group { flex: 1; display: flex; flex-direction: column; gap: 4px; }
.filter-group label { font-size: 0.68rem; color: #888; text-transform: uppercase; font-weight: 700; }

.modal-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.78); z-index: 2500; display: flex; align-items: center; justify-content: center; }
.class-modal { background: #141418; border: 1px solid rgba(0, 240, 255, 0.35); border-radius: 14px; padding: 22px; width: 92%; max-width: 480px; }
.class-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.chip-opt { display: flex; align-items: center; gap: 7px; padding: 7px 12px; border-radius: 8px; border: 1px solid #333; cursor: pointer; font-size: 0.82rem; }
.chip-opt.selected { border-color: var(--aki-primary); background: rgba(0, 240, 255, 0.12); }

/* Light Theme Adjustments */
.img-pipeline-root.light-theme .target-info { background: #f7f4ed; border-color: #dcd4c5; }
.img-pipeline-root.light-theme .btn-select-features { background: #fff; border-color: #2c2825; color: #2c2825; }
.img-pipeline-root.light-theme .feat-count-badge { background: #2c2825; color: #fff; }
.img-pipeline-root.light-theme .model-checkbox { background: #fbf9f5; border-color: #e2dcd0; color: #2c2825; }
.img-pipeline-root.light-theme .param-input { background: #fff; border-color: #c8c0b0; color: #2c2825; }
.img-pipeline-root.light-theme .curve-kpi,
.img-pipeline-root.light-theme .curve-card,
.img-pipeline-root.light-theme .sel-card { background: #fbf9f5; border-color: #d8d0c0; }
.img-pipeline-root.light-theme .code-block { background: #f5f1ea; border-color: #d8d0c0; color: #2c2825; }
.img-pipeline-root.light-theme .cm-toggle-group button.active { background: #2c2825; color: #fff; }
.img-pipeline-root.light-theme .class-modal { background: #fff; color: #2c2825; border-color: #2c2825; }

@media (max-width: 720px) {
  .curve-kpi-row, .sel-grid { grid-template-columns: 1fr 1fr; }
}
</style>
