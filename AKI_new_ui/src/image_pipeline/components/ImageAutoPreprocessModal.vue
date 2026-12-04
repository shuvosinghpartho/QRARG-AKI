<template>
  <div class="auto-preprocess-modal-overlay" @click.self="onBackdropClick">
    <div class="auto-preprocess-modal" :class="{ 'light-theme': !isDarkTheme }">
      <button
        class="modal-close-btn"
        @click="closeModal"
        :disabled="isRunning"
        title="Close"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>

      <!-- STATE 1: CONFIGURATION -->
      <div v-if="!isRunning && !summary" class="modal-view">
        <div class="modal-header">
          <div class="modal-icon-wrap">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
          </div>
          <div class="header-titles">
            <h2>Automatic Image Preprocessing</h2>
            <p class="subtitle">End-to-End Image Cleaning, Deduplication, Resizing, Normalization &amp; Class Balancing</p>
          </div>
        </div>

        <div class="modal-body">
          <div class="info-banner">
            <i class="fa-solid fa-circle-info"></i>
            <span>
              The AutoCV engine automatically purges corrupt or duplicate frames, standardizes spatial dimensions &amp; color channels, normalizes pixel tensors, and optionally balances minority classes via augmentation.
            </span>
          </div>

          <div class="pipeline-features-list">
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-shield-virus"></i></div>
              <div class="feat-text">
                <strong>Integrity &amp; Deduplication:</strong> Purges unreadable/corrupt images and exact or perceptual duplicates.
              </div>
            </div>
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-crop-simple"></i></div>
              <div class="feat-text">
                <strong>Tensor Standardization:</strong> Resizes and aligns all images to uniform CNN input dimensions.
              </div>
            </div>
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-sliders"></i></div>
              <div class="feat-text">
                <strong>Pixel Normalization:</strong> Applies intensity rescaling or ImageNet mean/std channel normalization.
              </div>
            </div>
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-clone"></i></div>
              <div class="feat-text">
                <strong>Stratified Balancing:</strong> Balances uneven class counts with label-preserving augmentations.
              </div>
            </div>
          </div>

          <div class="config-grid">
            <div class="config-group">
              <label><i class="fa-solid fa-expand"></i> Target Tensor Size</label>
              <div class="select-wrapper">
                <select v-model="config.targetSize">
                  <option :value="64">64 × 64 (Fast ConvNet)</option>
                  <option :value="128">128 × 128 (Balanced CNN)</option>
                  <option :value="224">224 × 224 (ResNet / ViT)</option>
                </select>
                <i class="fa-solid fa-chevron-down select-chevron"></i>
              </div>
            </div>

            <div class="config-group">
              <label><i class="fa-solid fa-palette"></i> Color Space</label>
              <div class="select-wrapper">
                <select v-model="config.colorMode">
                  <option value="rgb">RGB (3 Channels)</option>
                  <option value="grayscale">Grayscale (1 Channel)</option>
                  <option value="clahe">Contrast Enhanced RGB</option>
                </select>
                <i class="fa-solid fa-chevron-down select-chevron"></i>
              </div>
            </div>

            <div class="config-group">
              <label><i class="fa-solid fa-scale-balanced"></i> Normalization Strategy</label>
              <div class="select-wrapper">
                <select v-model="config.normalization">
                  <option value="rescale_0_1">Rescale [0.0, 1.0]</option>
                  <option value="zero_center">Zero-Center [-1.0, 1.0]</option>
                  <option value="imagenet">ImageNet Mean/Std</option>
                </select>
                <i class="fa-solid fa-chevron-down select-chevron"></i>
              </div>
            </div>

            <div class="config-group">
              <label><i class="fa-solid fa-layer-group"></i> Class Balancing</label>
              <div class="select-wrapper">
                <select v-model="config.balanceClasses">
                  <option :value="true">Auto-Augment Minority Classes</option>
                  <option :value="false">Keep Original Class Counts</option>
                </select>
                <i class="fa-solid fa-chevron-down select-chevron"></i>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" @click="closeModal">Cancel</button>
          <button class="btn-primary-gradient" @click="startAutoPreprocess">
            <i class="fa-solid fa-bolt"></i>
            <span>Run Auto Preprocess</span>
          </button>
        </div>
      </div>

      <!-- STATE 2: RUNNING -->
      <div v-else-if="isRunning" class="modal-view running-view">
        <div class="orbit-spinner">
          <div class="orbit orbit-1"></div>
          <div class="orbit orbit-2"></div>
          <div class="orbit orbit-3"></div>
          <div class="core"></div>
        </div>

        <h3 class="running-title">Autonomous Image Preprocessing in Progress</h3>
        <p class="running-status">{{ currentStatusMessage }}</p>

        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" :style="{ width: progressPercentage + '%' }"></div>
        </div>
        <span class="progress-pct">{{ progressPercentage }}%</span>
      </div>

      <!-- STATE 3: SUMMARY -->
      <div v-else-if="summary" class="modal-view summary-view">
        <div class="modal-header summary-header">
          <div class="success-icon-wrap">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <div class="header-titles">
            <h2>Automatic Image Preprocessing Complete</h2>
            <p class="subtitle">Standardized tensor dataset ready for CNN Model Training</p>
          </div>
        </div>

        <div class="modal-body">
          <div class="kpi-grid">
            <div class="kpi-card">
              <span class="kpi-label">Images</span>
              <span class="kpi-val">{{ summary.imagesBefore }} ➔ {{ summary.imagesAfter }}</span>
              <span class="kpi-sub">{{ summary.removedCount }} corrupt/dup purged</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Tensor Shape</span>
              <span class="kpi-val highlight">{{ summary.tensorShape }}</span>
              <span class="kpi-sub">{{ summary.normalizationLabel }}</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Classes Preserved</span>
              <span class="kpi-val">{{ summary.classesCount }} Classes</span>
              <span class="kpi-sub">{{ summary.augmentedAdded }} augmented added</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Split Ready</span>
              <span class="kpi-val">70 / 15 / 15</span>
              <span class="kpi-sub">Stratified Train/Val/Test</span>
            </div>
          </div>

          <div class="operations-log-wrap">
            <h4 class="log-title"><i class="fa-solid fa-list-check"></i> Operations Performed</h4>
            <div class="operations-list">
              <div v-for="(op, idx) in summary.operations" :key="idx" class="operation-item">
                <span class="op-badge">{{ op.category }}</span>
                <span class="op-desc">{{ op.operation }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-secondary-action" @click="finishReview">
            <i class="fa-solid fa-images"></i>
            <span>Review Transformed Images</span>
          </button>
          <button class="btn-primary-gradient" @click="goToTraining">
            <span>Proceed to CNN Training</span>
            <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getActiveImageProject, getActiveImagesList, commitModifiedImages } from '../store/imagePipelineStore.js'
import { batchPreprocessImages, generateAugmentedSamples, computeDatasetSummary } from '../utils/imageProcessor.js'

export default {
  name: 'ImageAutoPreprocessModal',
  emits: ['close', 'completed'],
  data() {
    return {
      isDarkTheme: true,
      isRunning: false,
      progressPercentage: 10,
      currentStatusMessage: 'Scanning image integrity & checksums...',
      summary: null,
      config: {
        targetSize: 128,
        colorMode: 'rgb',
        normalization: 'rescale_0_1',
        balanceClasses: true
      }
    }
  },
  mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'
  },
  methods: {
    async startAutoPreprocess() {
      const proj = getActiveImageProject()
      if (!proj) return
      const sourceImages = getActiveImagesList(proj)
      if (!sourceImages.length) return

      this.isRunning = true
      this.summary = null
      this.progressPercentage = 15
      this.currentStatusMessage = 'Detecting corrupt files, duplicates & outlier dimensions...'

      try {
        const beforeCount = sourceImages.length
        const cleaned = sourceImages.filter(img => img.valid !== false && !img.isDuplicate)
        const removedCount = beforeCount - cleaned.length

        this.progressPercentage = 35
        this.currentStatusMessage = `Resizing & normalizing ${cleaned.length} images to ${this.config.targetSize}×${this.config.targetSize}...`

        const preprocessed = await batchPreprocessImages(
          cleaned,
          {
            targetSize: this.config.targetSize,
            resizeMode: 'center_crop',
            colorMode: this.config.colorMode,
            normalization: this.config.normalization
          },
          (pct) => {
            this.progressPercentage = Math.max(35, Math.min(78, 35 + Math.round(pct * 0.43)))
          }
        )

        let finalImages = preprocessed
        let augmentedAdded = 0
        if (this.config.balanceClasses) {
          this.progressPercentage = 84
          this.currentStatusMessage = 'Balancing minority classes with label-preserving augmentations...'
          finalImages = await generateAugmentedSamples(preprocessed, null, true)
          augmentedAdded = finalImages.length - preprocessed.length
        }

        this.progressPercentage = 95
        this.currentStatusMessage = 'Finalizing stratified Train / Val / Test split tensors...'

        await commitModifiedImages(
          finalImages,
          'Auto Preprocess',
          `Auto-cleaned (${removedCount} removed), resized to ${this.config.targetSize}x${this.config.targetSize}, normalized (${this.config.normalization}), +${augmentedAdded} augmented.`,
          {
            targetSize: this.config.targetSize,
            resizeMode: 'center_crop',
            colorMode: this.config.colorMode,
            normalization: this.config.normalization,
            trainSplit: 70,
            valSplit: 15,
            testSplit: 15
          }
        )

        const dsSummary = computeDatasetSummary(finalImages)
        const ch = this.config.colorMode === 'grayscale' ? 1 : 3
        const normNames = {
          rescale_0_1: '[0.0, 1.0] Rescaling',
          zero_center: '[-1.0, 1.0] Zero-Center',
          imagenet: 'ImageNet μ/σ Standardization'
        }

        this.summary = {
          imagesBefore: beforeCount,
          imagesAfter: finalImages.length,
          removedCount,
          augmentedAdded,
          classesCount: dsSummary.classCount,
          tensorShape: `${this.config.targetSize}×${this.config.targetSize}×${ch}`,
          normalizationLabel: normNames[this.config.normalization] || this.config.normalization,
          operations: [
            { category: 'Cleaning', operation: `Removed ${removedCount} corrupt or duplicate image(s).` },
            { category: 'Resize', operation: `Center-cropped and resized all frames to ${this.config.targetSize}×${this.config.targetSize} (${this.config.colorMode.toUpperCase()}).` },
            { category: 'Normalize', operation: `Applied ${normNames[this.config.normalization]} across pixel tensors.` },
            { category: 'Balance', operation: augmentedAdded > 0 ? `Generated ${augmentedAdded} augmented minority-class samples.` : 'Class distribution preserved.' }
          ]
        }

        this.progressPercentage = 100
        this.$emit('completed', this.summary)
      } catch (err) {
        alert('Auto Image Preprocessing failed: ' + err.message)
      } finally {
        this.isRunning = false
      }
    },
    onBackdropClick() {
      if (!this.isRunning) this.closeModal()
    },
    closeModal() {
      if (!this.isRunning) this.$emit('close')
    },
    finishReview() {
      this.$emit('completed', this.summary)
      this.closeModal()
    },
    goToTraining() {
      this.$emit('completed', this.summary)
      this.$emit('close')
      this.$router.push('/image-pipeline/training')
    }
  }
}
</script>

<style scoped>
.auto-preprocess-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.auto-preprocess-modal {
  position: relative;
  width: 100%;
  max-width: 680px;
  background: #141414;
  border: 1px solid rgba(229, 57, 53, 0.35);
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.9), 0 0 30px rgba(229, 57, 53, 0.2);
  border-radius: 16px;
  color: #ffffff;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.auto-preprocess-modal.light-theme {
  background: #ffffff;
  border-color: #d3cdc1;
  color: #2c2825;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25);
}

.modal-close-btn {
  position: absolute;
  top: 18px;
  right: 18px;
  background: rgba(255, 255, 255, 0.08);
  border: none;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  color: #a1a1aa;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.modal-close-btn:hover:not(:disabled) {
  background: rgba(229, 57, 53, 0.2);
  color: #ff5252;
}

.modal-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 22px 26px 16px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.light-theme .modal-header { border-bottom-color: #e2ddd4; }

.modal-icon-wrap {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(229, 57, 53, 0.2), rgba(255, 82, 82, 0.35));
  border: 1px solid rgba(229, 57, 53, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
  color: #ff5252;
}

.light-theme .modal-icon-wrap {
  background: rgba(20, 17, 15, 0.14);
  border-color: rgba(20, 17, 15, 0.35);
  color: #2c2825;
}

.success-icon-wrap {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: rgba(16, 185, 129, 0.15);
  border: 1px solid rgba(16, 185, 129, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.5rem;
  color: #10b981;
}

.header-titles h2 { font-size: 1.2rem; font-weight: 700; margin: 0 0 4px; }
.header-titles .subtitle { font-size: 0.82rem; color: #a1a1aa; margin: 0; }
.light-theme .header-titles .subtitle { color: #58514c; }

.modal-body { padding: 18px 26px; max-height: 62vh; overflow-y: auto; }

.info-banner {
  display: flex;
  gap: 10px;
  padding: 12px 14px;
  background: rgba(229, 57, 53, 0.08);
  border: 1px solid rgba(229, 57, 53, 0.22);
  border-radius: 8px;
  font-size: 0.82rem;
  line-height: 1.45;
  margin-bottom: 16px;
}

.info-banner i { color: #ff5252; margin-top: 2px; }
.light-theme .info-banner { background: rgba(20, 17, 15, 0.08); border-color: rgba(20, 17, 15, 0.2); }
.light-theme .info-banner i { color: #2c2825; }

.pipeline-features-list { display: flex; flex-direction: column; gap: 9px; margin-bottom: 18px; }

.feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 9px 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
}

.light-theme .feature-item { background: #f5f1ea; border-color: #e2ddd4; }

.feat-icon {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  background: rgba(229, 57, 53, 0.15);
  color: #ff5252;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.85rem;
}

.light-theme .feat-icon { background: rgba(20, 17, 15, 0.15); color: #2c2825; }
.feat-text { font-size: 0.8rem; color: #d4d4d8; }
.light-theme .feat-text { color: #333; }

.config-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.config-group { display: flex; flex-direction: column; gap: 5px; }
.config-group label { font-size: 0.78rem; font-weight: 600; color: #d4d4d8; display: flex; align-items: center; gap: 6px; }
.light-theme .config-group label { color: #2c2825; }

.select-wrapper { position: relative; }
.select-wrapper select {
  width: 100%;
  padding: 9px 30px 9px 12px;
  background: #1f1f1f;
  border: 1px solid #333;
  border-radius: 8px;
  color: #fff;
  font-size: 0.83rem;
  appearance: none;
  cursor: pointer;
}

.light-theme .select-wrapper select { background: #fff; border-color: #d3cdc1; color: #2c2825; }
.select-chevron { position: absolute; right: 11px; top: 50%; transform: translateY(-50%); pointer-events: none; color: #71717a; font-size: 0.75rem; }

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 14px 26px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.light-theme .modal-footer { background: #f5f1ea; border-top-color: #e2ddd4; }

.btn-cancel, .btn-secondary-action {
  padding: 9px 16px;
  border-radius: 8px;
  border: 1px solid #333;
  background: #1f1f1f;
  color: #d4d4d8;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.light-theme .btn-cancel, .light-theme .btn-secondary-action { background: #fff; border-color: #d3cdc1; color: #2c2825; }

.btn-primary-gradient {
  padding: 9px 20px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #d32f2f, #ff5252);
  color: #fff;
  font-size: 0.84rem;
  font-weight: 700;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.light-theme .btn-primary-gradient { background: linear-gradient(135deg, #2c2825, #4f4842); }

.running-view { padding: 56px 28px; display: flex; flex-direction: column; align-items: center; text-align: center; }
.running-title { font-size: 1.2rem; font-weight: 700; margin: 20px 0 8px; }
.running-status { font-size: 0.88rem; color: #a1a1aa; margin: 0 0 20px; }

.progress-bar-wrap { width: 100%; max-width: 420px; height: 8px; background: rgba(255, 255, 255, 0.1); border-radius: 4px; overflow: hidden; margin-bottom: 8px; }
.light-theme .progress-bar-wrap { background: #e2ddd4; }
.progress-bar-fill { height: 100%; background: linear-gradient(90deg, #d32f2f, #ff5252); transition: width 0.3s ease; }
.light-theme .progress-bar-fill { background: linear-gradient(90deg, #2c2825, #4f4842); }
.progress-pct { font-size: 0.8rem; font-weight: 700; color: #ff5252; }
.light-theme .progress-pct { color: #2c2825; }

.orbit-spinner { position: relative; width: 62px; height: 62px; }
.orbit { position: absolute; inset: 0; border-radius: 50%; }
.orbit-1 { border-top: 3px solid #ff5252; animation: spin 1.1s linear infinite; }
.orbit-2 { border-right: 3px solid rgba(255, 82, 82, 0.55); animation: spin 1.5s linear infinite reverse; }
.orbit-3 { border-bottom: 3px solid rgba(255, 82, 82, 0.25); animation: spin 2s linear infinite; }
.core { position: absolute; top: 50%; left: 50%; width: 12px; height: 12px; margin: -6px 0 0 -6px; background: #ff5252; border-radius: 50%; }
.light-theme .orbit-1 { border-top-color: #2c2825; }
.light-theme .core { background: #2c2825; }
@keyframes spin { to { transform: rotate(360deg); } }

.kpi-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 18px; }
.kpi-card { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; }
.light-theme .kpi-card { background: #faf7f1; border-color: #e2ddd4; }
.kpi-label { font-size: 0.72rem; text-transform: uppercase; color: #94a3b8; font-weight: 700; }
.kpi-val { font-size: 1.05rem; font-weight: 800; }
.kpi-val.highlight { color: #10b981; }
.kpi-sub { font-size: 0.75rem; color: #71717a; }

.operations-log-wrap { background: rgba(0, 0, 0, 0.25); border: 1px solid rgba(255, 255, 255, 0.06); border-radius: 10px; padding: 14px; }
.light-theme .operations-log-wrap { background: #faf7f1; border-color: #e2ddd4; }
.log-title { font-size: 0.85rem; margin: 0 0 10px; display: flex; align-items: center; gap: 7px; }
.operations-list { display: flex; flex-direction: column; gap: 8px; }
.operation-item { display: flex; align-items: center; gap: 10px; font-size: 0.8rem; }
.op-badge { background: rgba(16, 185, 129, 0.16); color: #10b981; padding: 2px 8px; border-radius: 6px; font-size: 0.72rem; font-weight: 700; min-width: 74px; text-align: center; }
.op-desc { color: #d4d4d8; }
.light-theme .op-desc { color: #3d3833; }
</style>
