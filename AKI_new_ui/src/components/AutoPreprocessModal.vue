<template>
  <div class="auto-preprocess-modal-overlay" @click.self="onBackdropClick">
    <div class="auto-preprocess-modal" :class="{ 'light-theme': !isDarkTheme }">
      
      <!-- Close button (disabled during execution) -->
      <button 
        class="modal-close-btn" 
        @click="closeModal" 
        :disabled="isRunning" 
        title="Close"
      >
        <i class="fa-solid fa-xmark"></i>
      </button>

      <!-- ─── STATE 1: CONFIRMATION / CONFIGURATION ────────────────────────── -->
      <div v-if="!isRunning && !summary" class="modal-view config-view">
        <div class="modal-header">
          <div class="modal-icon-wrap">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
          </div>
          <div class="header-titles">
            <h2>Automatic Preprocessing</h2>
            <p class="subtitle">End-to-End Automated Data Analysis, Cleaning, Filtering &amp; Preprocessing</p>
          </div>
        </div>

        <div class="modal-body">
          <div class="info-banner">
            <i class="fa-solid fa-circle-info"></i>
            <span>
              The intelligent AutoML engine will automatically analyze data quality, remove duplicates, impute missing values, filter non-predictive columns, and apply suitable encoding and scaling.
            </span>
          </div>

          <div class="pipeline-features-list">
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-chart-line"></i></div>
              <div class="feat-text">
                <strong>Dataset Analysis:</strong> Detects data types, missing rates, duplicates &amp; statistical outliers.
              </div>
            </div>
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-broom"></i></div>
              <div class="feat-text">
                <strong>Automatic Cleaning:</strong> Imputes missing values, strips inconsistent tokens &amp; deduplicates records.
              </div>
            </div>
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-filter"></i></div>
              <div class="feat-text">
                <strong>Smart Filtering:</strong> Drops constant/zero-variance columns &amp; non-predictive ID fields.
              </div>
            </div>
            <div class="feature-item">
              <div class="feat-icon"><i class="fa-solid fa-gears"></i></div>
              <div class="feat-text">
                <strong>Leakage-Free Preprocessing:</strong> Safely isolates target column and encodes &amp; normalizes features.
              </div>
            </div>
          </div>

          <div class="config-grid">
            <div class="config-group">
              <label><i class="fa-solid fa-bullseye"></i> Target Column (Preserved &amp; Isolated)</label>
              <div class="select-wrapper">
                <select v-model="selectedTarget">
                  <option value="" disabled>-- Select Target Column --</option>
                  <option v-for="col in availableColumns" :key="col" :value="col">{{ col }}</option>
                </select>
                <i class="fa-solid fa-chevron-down select-chevron"></i>
              </div>
              <small class="helper-text">Target column is strictly isolated to prevent data leakage.</small>
            </div>

            <div class="config-group">
              <label><i class="fa-solid fa-diagram-project"></i> Machine Learning Task</label>
              <div class="select-wrapper">
                <select v-model="selectedProblemType">
                  <option value="Classification">Classification</option>
                  <option value="Regression">Regression</option>
                </select>
                <i class="fa-solid fa-chevron-down select-chevron"></i>
              </div>
              <small class="helper-text">Optimizes encoding and scaling strategies based on ML task.</small>
            </div>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" @click="closeModal">Cancel</button>
          <button class="btn-primary-gradient" @click="startAutoPreprocess" :disabled="!selectedTarget">
            <i class="fa-solid fa-bolt"></i>
            <span>Run Auto Preprocess</span>
          </button>
        </div>
      </div>

      <!-- ─── STATE 2: RUNNING PROGRESS OVERLAY ────────────────────────────── -->
      <div v-else-if="isRunning" class="modal-view running-view">
        <div class="orbit-spinner">
          <div class="orbit orbit-1"></div>
          <div class="orbit orbit-2"></div>
          <div class="orbit orbit-3"></div>
          <div class="core"></div>
        </div>

        <h3 class="running-title">Autonomous Preprocessing in Progress</h3>
        <p class="running-status">{{ currentStatusMessage }}</p>

        <div class="progress-bar-wrap">
          <div class="progress-bar-fill" :style="{ width: progressPercentage + '%' }"></div>
        </div>
        <span class="progress-pct">{{ progressPercentage }}%</span>
      </div>

      <!-- ─── STATE 3: COMPLETION SUMMARY ─────────────────────────────────── -->
      <div v-else-if="summary" class="modal-view summary-view">
        <div class="modal-header summary-header">
          <div class="success-icon-wrap">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <div class="header-titles">
            <h2>Automatic Preprocessing Complete</h2>
            <p class="subtitle">Clean, validated dataset ready for Model Training</p>
          </div>
        </div>

        <div class="modal-body summary-body">
          <!-- 4 KPI Cards -->
          <div class="kpi-grid">
            <div class="kpi-card">
              <span class="kpi-label">Rows</span>
              <span class="kpi-val">{{ summary.rows_before }} ➔ {{ summary.rows_after }}</span>
              <span class="kpi-sub">{{ summary.rows_before - summary.rows_after }} duplicate/null rows removed</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Features</span>
              <span class="kpi-val">{{ summary.cols_before }} ➔ {{ summary.cols_after }}</span>
              <span class="kpi-sub">{{ summary.dropped_columns ? summary.dropped_columns.length : 0 }} non-predictive dropped</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Missing Values</span>
              <span class="kpi-val">{{ summary.analysis ? summary.analysis.missing_values_detected : 0 }} Handled</span>
              <span class="kpi-sub">Median &amp; Mode Imputation</span>
            </div>
            <div class="kpi-card">
              <span class="kpi-label">Target Preserved</span>
              <span class="kpi-val highlight">{{ summary.target_column }}</span>
              <span class="kpi-sub">Zero data leakage</span>
            </div>
          </div>

          <!-- Operations Breakdown Log -->
          <div class="operations-log-wrap">
            <h4 class="log-title"><i class="fa-solid fa-list-check"></i> Operations Performed</h4>
            <div class="operations-list">
              <div 
                v-for="(op, idx) in (summary.operations || [])" 
                :key="idx" 
                class="operation-item"
              >
                <span class="op-badge" :class="'badge-' + (op.category || '').toLowerCase()">
                  {{ op.category }}
                </span>
                <span class="op-desc">{{ op.operation }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="modal-footer summary-footer">
          <button class="btn-secondary-action" @click="finishReview">
            <i class="fa-solid fa-table"></i>
            <span>Review Transformed Data</span>
          </button>
          <button class="btn-primary-gradient" @click="goToTraining">
            <span>Proceed to Training</span>
            <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script>
import { 
  getDataInfo, 
  getProject, 
  runAutoPreprocess, 
  setActiveDataset 
} from '../api.js'

export default {
  name: 'AutoPreprocessModal',
  props: {
    projectId: {
      type: String,
      required: true
    }
  },
  emits: ['close', 'completed', 'navigate-training'],
  data() {
    return {
      isDarkTheme: true,
      isRunning: false,
      currentStatusMessage: 'Initializing automated pipeline...',
      progressPercentage: 15,
      availableColumns: [],
      selectedTarget: '',
      selectedProblemType: 'Classification',
      summary: null,
      error: null
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3');
    if (saved !== null) this.isDarkTheme = saved === 'dark';

    await this.loadProjectMetadata();
  },
  methods: {
    async loadProjectMetadata() {
      try {
        const [infoRes, projRes] = await Promise.all([
          getDataInfo(this.projectId).catch(() => ({ columns: [] })),
          getProject(this.projectId).catch(() => ({ project: {} }))
        ]);

        this.availableColumns = infoRes.columns || [];

        const proj = projRes.project || {};
        if (proj.problem_type) {
          this.selectedProblemType = proj.problem_type;
        }

        const savedTarget = localStorage.getItem('targetColumn') || 
                            localStorage.getItem('aki_target_' + this.projectId) ||
                            (proj.deployed_model && proj.deployed_model.target_column);

        if (savedTarget && this.availableColumns.includes(savedTarget)) {
          this.selectedTarget = savedTarget;
        } else if (this.availableColumns.length > 0) {
          // Heuristic default to last column or AKI-related
          const akiCandidate = this.availableColumns.find(c => /aki|stage|target|label/i.test(c));
          this.selectedTarget = akiCandidate || this.availableColumns[this.availableColumns.length - 1];
        }
      } catch (err) {
        console.error('Failed to load metadata for auto-preprocess:', err);
      }
    },
    async startAutoPreprocess() {
      if (!this.selectedTarget) {
        alert('Please select a target column to isolate.');
        return;
      }

      this.isRunning = true;
      this.error = null;
      this.summary = null;
      this.progressPercentage = 20;
      this.currentStatusMessage = 'Analyzing dataset distributions, nulls, and outliers...';

      // Save target preference
      localStorage.setItem('targetColumn', this.selectedTarget);
      localStorage.setItem('aki_target_' + this.projectId, this.selectedTarget);

      const statusTimer = setInterval(() => {
        if (this.progressPercentage < 85) {
          this.progressPercentage += 12;
          if (this.progressPercentage >= 40 && this.progressPercentage < 65) {
            this.currentStatusMessage = 'Cleaning missing values, trimming tokens & handling duplicates...';
          } else if (this.progressPercentage >= 65 && this.progressPercentage < 80) {
            this.currentStatusMessage = 'Filtering zero-variance columns & non-predictive IDs...';
          } else if (this.progressPercentage >= 80) {
            this.currentStatusMessage = 'Encoding categoricals & standardizing features for model readiness...';
          }
        }
      }, 700);

      try {
        const payload = {
          target_column: this.selectedTarget,
          problem_type: this.selectedProblemType
        };

        const job = await runAutoPreprocess(this.projectId, payload, (update) => {
          if (update && update.progress) {
            this.progressPercentage = Math.max(this.progressPercentage, update.progress);
          }
        });

        clearInterval(statusTimer);
        this.progressPercentage = 100;
        this.currentStatusMessage = 'Pipeline completed!';

        if (job.result && job.result.summary) {
          this.summary = job.result.summary;
        } else {
          this.summary = {
            target_column: this.selectedTarget,
            problem_type: this.selectedProblemType,
            rows_before: job.result.total_rows || 'N/A',
            rows_after: job.result.total_rows || 'N/A',
            cols_before: (job.result.columns || []).length,
            cols_after: (job.result.columns || []).length,
            operations: [
              { category: 'Completed', operation: 'Automated preprocessing executed and applied.' }
            ]
          };
        }

        // Set active dataset state to 'modified' in sync
        setActiveDataset(this.projectId, 'modified');
        this.$emit('completed', this.summary);
      } catch (err) {
        clearInterval(statusTimer);
        alert('Automatic Preprocessing failed: ' + (err.message || err));
      } finally {
        this.isRunning = false;
      }
    },
    onBackdropClick() {
      if (!this.isRunning) {
        this.closeModal();
      }
    },
    closeModal() {
      if (this.isRunning) return;
      this.$emit('close');
    },
    finishReview() {
      this.$emit('completed', this.summary);
      this.closeModal();
    },
    goToTraining() {
      this.$emit('completed', this.summary);
      this.$router.push('/training');
    }
  }
}
</script>

<style scoped>
.auto-preprocess-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  z-index: 99999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  animation: fadeInOverlay 0.25s ease-out;
}

@keyframes fadeInOverlay {
  from { opacity: 0; }
  to { opacity: 1; }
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
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  animation: scaleUpModal 0.25s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes scaleUpModal {
  from { transform: scale(0.95); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

/* Light Theme Overrides */
.auto-preprocess-modal.light-theme {
  background: #ffffff;
  border-color: #d3cdc1;
  color: #2c2825;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25), 0 0 25px rgba(20, 17, 15, 0.15);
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
  transition: all 0.2s ease;
  z-index: 10;
}
.modal-close-btn:hover:not(:disabled) {
  background: rgba(229, 57, 53, 0.2);
  color: #ff5252;
}
.light-theme .modal-close-btn {
  background: #f1f2f4;
  color: #58514c;
}
.light-theme .modal-close-btn:hover:not(:disabled) {
  background: #e2ddd4;
  color: #2c2825;
}

/* Modal Header */
.modal-header {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px 28px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.light-theme .modal-header {
  border-bottom-color: #e2ddd4;
}

.modal-icon-wrap {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(229, 57, 53, 0.2) 0%, rgba(255, 82, 82, 0.35) 100%);
  border: 1px solid rgba(229, 57, 53, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.4rem;
  color: #ff5252;
  flex-shrink: 0;
}
.light-theme .modal-icon-wrap {
  background: linear-gradient(135deg, rgba(20, 17, 15, 0.15) 0%, rgba(20, 17, 15, 0.25) 100%);
  border-color: rgba(20, 17, 15, 0.3);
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
  font-size: 1.6rem;
  color: #10b981;
  flex-shrink: 0;
}

.header-titles h2 {
  font-size: 1.25rem;
  font-weight: 700;
  margin: 0 0 4px;
}
.header-titles .subtitle {
  font-size: 0.85rem;
  color: #a1a1aa;
  margin: 0;
}
.light-theme .header-titles .subtitle {
  color: #58514c;
}

/* Modal Body */
.modal-body {
  padding: 20px 28px;
  max-height: 60vh;
  overflow-y: auto;
}

.info-banner {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  background: rgba(229, 57, 53, 0.08);
  border: 1px solid rgba(229, 57, 53, 0.2);
  border-radius: 8px;
  font-size: 0.85rem;
  line-height: 1.45;
  color: #e4e4e7;
  margin-bottom: 20px;
}
.info-banner i {
  color: #ff5252;
  margin-top: 2px;
  flex-shrink: 0;
}
.light-theme .info-banner {
  background: rgba(20, 17, 15, 0.08);
  border-color: rgba(20, 17, 15, 0.2);
  color: #2c2825;
}
.light-theme .info-banner i {
  color: #2c2825;
}

.pipeline-features-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-bottom: 22px;
}
.feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
}
.light-theme .feature-item {
  background: #f5f1ea;
  border-color: #e2ddd4;
}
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
  flex-shrink: 0;
}
.light-theme .feat-icon {
  background: rgba(20, 17, 15, 0.15);
  color: #2c2825;
}
.feat-text {
  font-size: 0.82rem;
  color: #d4d4d8;
  line-height: 1.4;
}
.light-theme .feat-text {
  color: #333333;
}
.feat-text strong {
  color: #ffffff;
}
.light-theme .feat-text strong {
  color: #2c2825;
}

/* Config Grid */
.config-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;
}
.config-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.config-group label {
  font-size: 0.82rem;
  font-weight: 600;
  color: #d4d4d8;
  display: flex;
  align-items: center;
  gap: 6px;
}
.light-theme .config-group label {
  color: #2c2825;
}
.select-wrapper {
  position: relative;
}
.select-wrapper select {
  width: 100%;
  padding: 9px 32px 9px 12px;
  background: #1f1f1f;
  border: 1px solid #333333;
  border-radius: 8px;
  color: #ffffff;
  font-size: 0.85rem;
  appearance: none;
  cursor: pointer;
  outline: none;
  transition: border-color 0.2s ease;
}
.select-wrapper select:focus {
  border-color: #ff5252;
}
.light-theme .select-wrapper select {
  background: #ffffff;
  border-color: #d3cdc1;
  color: #2c2825;
}
.light-theme .select-wrapper select:focus {
  border-color: #2c2825;
}
.select-chevron {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  color: #71717a;
  font-size: 0.75rem;
}
.helper-text {
  font-size: 0.74rem;
  color: #71717a;
}

/* Modal Footer */
.modal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 28px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}
.light-theme .modal-footer {
  background: #f5f1ea;
  border-top-color: #e2ddd4;
}

.btn-cancel, .btn-secondary-action {
  padding: 9px 18px;
  border-radius: 8px;
  border: 1px solid #333;
  background: #1f1f1f;
  color: #d4d4d8;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}
.btn-cancel:hover, .btn-secondary-action:hover {
  background: #2a2a2a;
  color: #ffffff;
}
.light-theme .btn-cancel, .light-theme .btn-secondary-action {
  background: #ffffff;
  border-color: #d3cdc1;
  color: #2c2825;
}
.light-theme .btn-cancel:hover, .light-theme .btn-secondary-action:hover {
  background: #f1ece3;
}

.btn-primary-gradient {
  padding: 9px 22px;
  border-radius: 8px;
  border: none;
  background: linear-gradient(135deg, #d32f2f 0%, #ff5252 100%);
  box-shadow: 0 4px 15px rgba(229, 57, 53, 0.4);
  color: #ffffff;
  font-size: 0.85rem;
  font-weight: 700;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  transition: all 0.2s ease;
}
.btn-primary-gradient:hover:not(:disabled) {
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(229, 57, 53, 0.6);
}
.btn-primary-gradient:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.light-theme .btn-primary-gradient {
  background: linear-gradient(135deg, #2c2825 0%, #4f4842 100%);
  box-shadow: 0 4px 15px rgba(20, 17, 15, 0.35);
}

/* ─── RUNNING VIEW ─── */
.running-view {
  padding: 60px 30px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}
.running-title {
  font-size: 1.25rem;
  font-weight: 700;
  margin: 24px 0 8px;
}
.running-status {
  font-size: 0.9rem;
  color: #a1a1aa;
  margin: 0 0 24px;
  min-height: 24px;
}
.light-theme .running-status {
  color: #58514c;
}

.progress-bar-wrap {
  width: 100%;
  max-width: 440px;
  height: 8px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  overflow: hidden;
  margin-bottom: 8px;
}
.light-theme .progress-bar-wrap {
  background: #e2ddd4;
}
.progress-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, #d32f2f, #ff5252);
  transition: width 0.4s ease;
}
.light-theme .progress-bar-fill {
  background: linear-gradient(90deg, #2c2825, #4f4842);
}
.progress-pct {
  font-size: 0.8rem;
  font-weight: 600;
  color: #ff5252;
}
.light-theme .progress-pct {
  color: #2c2825;
}

/* Spinner */
.orbit-spinner {
  position: relative;
  width: 64px;
  height: 64px;
  border-radius: 50%;
}
.orbit {
  position: absolute;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  border-radius: 50%;
}
.orbit-1 {
  border-top: 3px solid #ff5252;
  animation: spin1 1.2s linear infinite;
}
.orbit-2 {
  border-right: 3px solid rgba(255, 82, 82, 0.6);
  animation: spin2 1.2s linear infinite;
}
.orbit-3 {
  border-bottom: 3px solid rgba(255, 82, 82, 0.3);
  animation: spin3 1.2s linear infinite;
}
.core {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 12px;
  height: 12px;
  margin: -6px 0 0 -6px;
  background: #ff5252;
  border-radius: 50%;
  box-shadow: 0 0 10px #ff5252;
}
.light-theme .orbit-1 { border-top-color: #2c2825; }
.light-theme .orbit-2 { border-right-color: rgba(20, 17, 15, 0.6); }
.light-theme .orbit-3 { border-bottom-color: rgba(20, 17, 15, 0.3); }
.light-theme .core { background: #2c2825; box-shadow: 0 0 10px #2c2825; }

@keyframes spin1 { 0% { transform: rotateX(35deg) rotateY(-45deg) rotateZ(0deg); } 100% { transform: rotateX(35deg) rotateY(-45deg) rotateZ(360deg); } }
@keyframes spin2 { 0% { transform: rotateX(50deg) rotateY(10deg) rotateZ(0deg); } 100% { transform: rotateX(50deg) rotateY(10deg) rotateZ(360deg); } }
@keyframes spin3 { 0% { transform: rotateX(35deg) rotateY(55deg) rotateZ(0deg); } 100% { transform: rotateX(35deg) rotateY(55deg) rotateZ(360deg); } }

/* ─── SUMMARY VIEW ─── */
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin-bottom: 20px;
}
.kpi-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.light-theme .kpi-card {
  background: #f5f1ea;
  border-color: #e2ddd4;
}
.kpi-label {
  font-size: 0.72rem;
  color: #a1a1aa;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  font-weight: 600;
}
.light-theme .kpi-label { color: #58514c; }
.kpi-val {
  font-size: 1.05rem;
  font-weight: 700;
  color: #ffffff;
}
.light-theme .kpi-val { color: #2c2825; }
.kpi-val.highlight {
  color: #ff5252;
}
.light-theme .kpi-val.highlight {
  color: #2c2825;
}
.kpi-sub {
  font-size: 0.7rem;
  color: #71717a;
}
.light-theme .kpi-sub { color: #8a8178; }

.operations-log-wrap {
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 10px;
  padding: 14px;
}
.light-theme .operations-log-wrap {
  background: #f5f1ea;
  border-color: #e2ddd4;
}
.log-title {
  font-size: 0.85rem;
  font-weight: 700;
  margin: 0 0 10px;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #d4d4d8;
}
.light-theme .log-title { color: #2c2825; }
.operations-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
  padding-right: 4px;
}
.operation-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 0.82rem;
  line-height: 1.4;
}
.op-badge {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  flex-shrink: 0;
}
.badge-analysis { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
.badge-cleaning { background: rgba(16, 185, 129, 0.2); color: #34d399; }
.badge-filtering { background: rgba(245, 158, 11, 0.2); color: #fbbf24; }
.badge-preprocessing { background: rgba(168, 85, 247, 0.2); color: #c084fc; }
.badge-readiness, .badge-completed { background: rgba(229, 57, 53, 0.2); color: #ff5252; }

.light-theme .badge-analysis { background: #dbeafe; color: #1e40af; }
.light-theme .badge-cleaning { background: #d1fae5; color: #065f46; }
.light-theme .badge-filtering { background: #fef3c7; color: #92400e; }
.light-theme .badge-preprocessing { background: #ede9fe; color: #5b21b6; }
.light-theme .badge-readiness, .light-theme .badge-completed { background: #fee2e2; color: #991b1b; }

.op-desc {
  color: #d4d4d8;
}
.light-theme .op-desc {
  color: #2c2825;
}

@media (max-width: 600px) {
  .config-grid { grid-template-columns: 1fr; }
  .kpi-grid { grid-template-columns: 1fr 1fr; }
}
</style>
