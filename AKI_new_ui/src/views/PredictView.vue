<template>
  <div class="predict-container" :class="{ 'desktop-collapsed': isCollapsed, 'light-theme': !isDarkTheme }">

    <!-- ─── Processing Overlay ───────────────────────────────────────────── -->
    <transition name="fade-overlay">
      <div v-if="isLoading" class="processing-overlay">
        <div class="processing-card">
          <div class="orbit-spinner">
            <div class="orbit orbit-1"></div>
            <div class="orbit orbit-2"></div>
            <div class="orbit orbit-3"></div>
            <div class="core"></div>
          </div>
          <div class="processing-label">{{ statusMessage || 'Running prediction...' }}</div>
          <div class="processing-dots"><span></span><span></span><span></span></div>
        </div>
      </div>
    </transition>

    <div 
      class="mobile-overlay" 
      :class="{ active: showMobileSidebar }"
      @click="closeMobileSidebar"
    ></div>

    <nav class="sidebar" :class="{ 'mobile-open': showMobileSidebar }">
      <div class="logo-container">
        <ion-icon name="bulb-outline" style="font-size: 1.5rem; color: var(--aki-primary); vertical-align: middle;"></ion-icon>
        <span class="logo-text hide-on-collapse" style="margin-left: 10px;">AKI PREDICT</span>
        
        <button class="mobile-close-btn" @click="closeMobileSidebar">
          <ion-icon name="close-outline"></ion-icon>
        </button>
      </div>

      <div class="tools-wrapper">
        <div class="info-box hide-on-collapse">
          <div class="info-title">Target Column:</div>
          <div class="info-value">{{ targetColumn || 'Not Selected' }}</div>
        </div>

        <div class="info-box hide-on-collapse">
          <div class="info-title">Features ({{ dynamicFeatures.length }}):</div>
          <div class="info-value features-list" :title="featuresList">{{ featuresList || 'None' }}</div>
        </div>

        <div class="info-box hide-on-collapse">
          <div class="info-title">Deployed Model:</div>
          <div class="info-value">{{ deployedModel || (selectedDeployModel ? selectedDeployModel + ' (Ready to Deploy)' : 'None') }}</div>
        </div>

        <button class="btn-sidebar-deploy hide-on-collapse" @click="showDeployModal = true">
          <ion-icon name="rocket-outline"></ion-icon>
          <span>{{ deployedModel ? 'Change Deployed Model' : 'Deploy a Model' }}</span>
        </button>

        <div class="download-section hide-on-collapse" v-if="deployedModel">
          <h3 class="download-title">Download Deployed Model</h3>
          <label class="format-label">Select Format</label>
          <div class="custom-select-wrapper">
            <select class="f-input" v-model="downloadFormat">
              <option value="pickle">Pickle (.pkl)</option>
              <option value="joblib">Joblib (.joblib)</option>
              <option value="onnx">ONNX (.onnx)</option>
            </select>
            <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
          </div>
          <button class="download-btn" @click="downloadModel">Download Model</button>
        </div>

      </div>

      <div class="sidebar-footer">
        <button class="nav-prev" @click="goToPrevious">
          <ion-icon name="arrow-back-outline"></ion-icon>
          <span>Previous</span>
        </button>
        <button class="nav-next" @click="goToNext">
          <span>Deploy</span>
          <ion-icon name="arrow-forward-outline"></ion-icon>
        </button>
      </div>
    </nav>

    <main class="main-view">
      
      <header class="top-header">
        <div class="header-left">
          <button class="menu-toggle" @click="toggleSidebar" title="Toggle Sidebar" aria-label="Open tools menu">
            <span class="hamburger-line"></span>
            <span class="hamburger-line"></span>
            <span class="hamburger-line"></span>
          </button>
        </div>

        <div class="header-center">
          <div class="pipeline-scroll">
            <div class="pipeline">
              <div class="step">CLEANING</div>
              <div class="step">FILTERING</div>
              <div class="step">PREPROCESSING</div>
              <div class="step">TRAINING</div>
              <div class="step active">PREDICT</div>
            </div>
          </div>
        </div>

        <div class="header-right">
          <button class="theme-toggle-btn" @click="toggleTheme" :title="isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'">
            <ion-icon :name="isDarkTheme ? 'sunny-outline' : 'moon-outline'"></ion-icon>
            <span class="desktop-text">{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>
          <button class="top-nav-btn icon-only-mobile" @click="goHome" aria-label="Home" title="Home">
            <ion-icon name="home-outline"></ion-icon>
            <span class="desktop-text">Home</span>
          </button>
          <button class="top-nav-btn logout icon-only-mobile" @click="logout" aria-label="Logout" title="Logout">
            <ion-icon name="log-out-outline"></ion-icon>
            <span class="desktop-text">Logout</span>
          </button>
        </div>
      </header>

      <div class="content-grid">
        
        <div class="glass-panel">
          <div class="panel-head">
            <span class="panel-label">Input Features</span>
            <div style="display: flex; gap: 8px;">
              <button class="deploy-action-pill" :style="{ background: isAutoFilled ? 'rgba(255, 42, 109, 0.1)' : 'rgba(0, 240, 255, 0.1)', color: isAutoFilled ? '#ff2a6d' : 'var(--aki-primary)', borderColor: isAutoFilled ? '#ff2a6d' : 'var(--aki-primary)' }" @click="toggleAutoFill" v-if="dynamicFeatures.length > 0">
                <ion-icon :name="isAutoFilled ? 'close-circle-outline' : 'color-wand-outline'"></ion-icon>
                <span>{{ isAutoFilled ? 'Clear Features' : 'Auto Fill' }}</span>
              </button>
              <button class="deploy-action-pill" @click="showDeployModal = true">
                <ion-icon name="rocket-outline"></ion-icon>
                <span>{{ deployedModel ? 'Switch Deployed Model' : 'Deploy a Model' }}</span>
              </button>
            </div>
          </div>

          <div class="features-grid">
            <div v-for="feat in dynamicFeatures" :key="feat" class="feature-input">
              <label class="feature-label" :title="feat">{{ feat }}</label>
              <input type="text" class="f-input" v-model="inputFeatures[feat]" :placeholder="'Enter ' + feat">
            </div>
            <div v-if="!dynamicFeatures.length" class="no-features-banner">
              <ion-icon name="alert-circle-outline" class="banner-icon"></ion-icon>
              <div class="banner-text">
                <h4>No features or model loaded</h4>
                <p>Deploy a trained model to automatically populate feature inputs for prediction.</p>
              </div>
              <button class="banner-deploy-btn" @click="showDeployModal = true">
                <ion-icon name="rocket-outline"></ion-icon>
                <span>Deploy a Model Now</span>
              </button>
            </div>
          </div>

          <div class="upload-section">
            <label class="upload-label">Upload a CSV or Excel file</label>
            <div class="upload-info">
              <ion-icon name="help-circle-outline"></ion-icon>
            </div>
            <div class="upload-area" @dragover.prevent @drop.prevent="handleFileDrop">
              <p class="drag-text">Drag and drop file here</p>
              <p class="file-limit">Limit 200MB per file • CSV, XLSX</p>
              <button class="browse-btn" @click="triggerFileInput">Browse files</button>
              <input type="file" ref="fileInput" @change="handleFileSelect" accept=".csv,.xlsx" style="display: none;">
            </div>
          </div>

        </div>

        <div class="glass-panel prediction-result-panel">
          <div class="panel-head">
            <div class="result-header">
              <div style="display: flex; align-items: center; gap: 10px;">
                <span class="panel-label">Prediction Result</span>
                <span v-if="deployedModel" class="model-pill" :title="'Active Model: ' + deployedModel">{{ deployedModel }}</span>
                <span v-if="showResults" class="status-pill ready">Predicted</span>
              </div>
              <button class="predict-btn-top" :disabled="isLoading" @click="runPrediction">
                <ion-icon name="flash-outline" style="vertical-align: -2px; margin-right: 4px;"></ion-icon>
                {{ showResults ? 'Re-Predict' : 'Predict' }}
              </button>
            </div>
          </div>

          <!-- Pre-Prediction / Empty State -->
          <div class="result-container" v-if="!showResults">
            <div class="pre-predict-card">
              <div class="pre-icon-wrap">
                <ion-icon name="analytics-outline"></ion-icon>
              </div>
              <div>
                <h3 class="pre-title">Model Ready for Inference</h3>
                <p class="pre-desc">
                  Enter feature values on the left and click <strong>Predict</strong> to generate real-time predictions, class probabilities, and diagnostic plots.
                </p>
              </div>
              <div class="pre-summary-chips" v-if="deployedModel || targetColumn">
                <span class="pre-chip" v-if="deployedModel">Model: <strong>{{ deployedModel }}</strong></span>
                <span class="pre-chip" v-if="targetColumn">Target: <strong>{{ targetColumn }}</strong></span>
                <span class="pre-chip">Task: <strong>{{ problemType }}</strong></span>
                <span class="pre-chip">Features: <strong>{{ dynamicFeatures.length }}</strong></span>
              </div>
            </div>
          </div>

          <!-- Post-Prediction State -->
          <div class="result-container" v-else>
            <div class="result-content-wrap">
              
              <!-- Hero Output Card -->
              <div class="prediction-hero-card">
                <div class="hero-target-label">Predicted {{ targetColumn || 'Outcome' }}</div>
                <div class="hero-value">{{ formattedPredictionValue }}</div>
                <div class="hero-meta-row">
                  <span v-if="isClassification && topConfidence" class="confidence-badge">
                    <ion-icon name="shield-checkmark-outline" style="vertical-align: -2px; margin-right: 4px;"></ion-icon>
                    {{ topConfidence }}% Confidence
                  </span>
                  <span v-if="!isClassification && targetMin !== null && targetMax !== null" class="range-badge">
                    <ion-icon name="git-commit-outline" style="vertical-align: -2px; margin-right: 4px;"></ion-icon>
                    Dataset Range: {{ targetMin }} – {{ targetMax }}
                  </span>
                  <span class="type-pill">{{ problemType }}</span>
                </div>
              </div>

              <!-- Quick Info Grid -->
              <div class="info-stats-grid">
                <div class="stat-card">
                  <div class="stat-title">Deployed Model</div>
                  <div class="stat-val" :title="deployedModel">{{ deployedModel || 'Active' }}</div>
                </div>
                <div class="stat-card">
                  <div class="stat-title">Target Column</div>
                  <div class="stat-val" :title="targetColumn">{{ targetColumn || 'N/A' }}</div>
                </div>
                <div class="stat-card">
                  <div class="stat-title">Evaluated Features</div>
                  <div class="stat-val">{{ dynamicFeatures.length }} inputs</div>
                </div>
                <div class="stat-card">
                  <div class="stat-title">Inference Status</div>
                  <div class="stat-val" style="color: #00ff88;">Ready & Valid</div>
                </div>
              </div>

              <!-- Visual Sub Tabs -->
              <div class="result-sub-tabs">
                <span class="res-tab" :class="{ active: resultTab === 'distribution' }" @click="resultTab = 'distribution'">
                  <ion-icon :name="isClassification ? 'bar-chart-outline' : 'speedometer-outline'" style="vertical-align: -1px; margin-right: 4px;"></ion-icon>
                  {{ isClassification ? 'Class Probabilities' : 'Target Gauge' }}
                </span>
                <span v-if="!isClassification && hasRegressionStats" class="res-tab" :class="{ active: resultTab === 'actual_vs_pred' }" @click="resultTab = 'actual_vs_pred'">
                  <ion-icon name="git-network-outline" style="vertical-align: -1px; margin-right: 4px;"></ion-icon>
                  Actual vs. Predicted
                </span>
                <span class="res-tab" :class="{ active: resultTab === 'features' }" @click="resultTab = 'features'">
                  <ion-icon name="options-outline" style="vertical-align: -1px; margin-right: 4px;"></ion-icon>
                  Feature Profile
                </span>
                <span class="res-tab" :class="{ active: resultTab === 'summary' }" @click="resultTab = 'summary'">
                  <ion-icon name="list-outline" style="vertical-align: -1px; margin-right: 4px;"></ion-icon>
                  Input Values
                </span>
              </div>

              <!-- Interactive Plotly Chart Area -->
              <div v-show="resultTab !== 'summary'" class="plot-area-wrapper">
                <div ref="predictionChartRef" class="prediction-chart-canvas"></div>
              </div>

              <!-- Input Summary Chips -->
              <div v-if="resultTab === 'summary'" class="inputs-chips-wrapper">
                <div v-for="feat in dynamicFeatures" :key="feat" class="input-chip">
                  <span class="input-chip-name">{{ feat }}:</span>
                  <span class="input-chip-val">{{ inputFeatures[feat] !== null && inputFeatures[feat] !== '' ? inputFeatures[feat] : '0 (default)' }}</span>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

      <!-- ─── Regression Diagnostics: Prediction Statistics & Actual vs. Predicted ──── -->
      <div class="regression-diagnostics-section" v-if="hasRegressionStats">
        <div class="glass-panel regression-panel">
          <div class="panel-head">
            <div class="section-title-wrap">
              <ion-icon name="speedometer-outline" class="section-icon"></ion-icon>
              <div>
                <span class="panel-label">Regression Analysis & Model Diagnostics</span>
                <span class="section-sub-text">Calculated on test dataset samples ({{ regressionStats.sample_count }} test samples)</span>
              </div>
            </div>
            <div class="section-actions">
              <div class="diag-selectors-wrap" v-if="availableRuns.length > 0">
                <div class="diag-select-item">
                  <span class="diag-select-label">Run:</span>
                  <div class="custom-select-wrapper compact-select">
                    <select class="f-input" v-model="selectedDiagRun" @change="onDiagRunChange">
                      <option v-for="r in availableRuns" :key="r" :value="r">{{ r }}</option>
                    </select>
                    <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                  </div>
                </div>

                <div class="diag-select-item" v-if="diagAvailableModels.length > 0">
                  <span class="diag-select-label">Model:</span>
                  <div class="custom-select-wrapper compact-select">
                    <select class="f-input" v-model="selectedDiagModel" @change="onDiagModelChange">
                      <option v-for="m in diagAvailableModels" :key="m" :value="m">{{ m }}</option>
                    </select>
                    <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                  </div>
                </div>
              </div>

              <span class="model-tag-pill" v-if="deployedModel && regressionStats.model_name === deployedModel">
                <ion-icon name="checkmark-circle" style="color: #00ff88; margin-right: 4px;"></ion-icon>
                Active Deployed
              </span>
              <button class="stats-refresh-btn" @click="() => loadPredictionStats()" :disabled="isLoadingStats" title="Recalculate Stats">
                <ion-icon name="refresh-outline" :class="{ 'spin-anim': isLoadingStats }"></ion-icon>
                <span>{{ isLoadingStats ? 'Updating...' : 'Recalculate' }}</span>
              </button>
            </div>
          </div>

          <div class="regression-grid">
            <!-- 1. Prediction Statistics Table Card -->
            <div class="diagnostics-card stats-card">
              <div class="card-inner-header">
                <div class="card-title-group">
                  <ion-icon name="calculator-outline" class="card-header-icon"></ion-icon>
                  <div>
                    <h3 class="card-heading">Prediction Statistics Table</h3>
                    <p class="card-subheading">Comprehensive error and central tendency metrics</p>
                  </div>
                </div>
                <span class="card-badge">Test Set Evaluation</span>
              </div>

              <div class="table-wrap">
                <table class="prediction-stats-table">
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th style="text-align: right;">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td class="metric-name-cell">
                        <div class="metric-primary-name">Mean Actual</div>
                        <div class="metric-desc">Average ground truth value in test samples</div>
                      </td>
                      <td class="metric-val-cell">{{ formatNum(regressionStats.metrics.mean_actual, 4) }}</td>
                    </tr>
                    <tr>
                      <td class="metric-name-cell">
                        <div class="metric-primary-name">Mean Predicted</div>
                        <div class="metric-desc">Average model predicted value in test samples</div>
                      </td>
                      <td class="metric-val-cell">{{ formatNum(regressionStats.metrics.mean_predicted, 4) }}</td>
                    </tr>
                    <tr class="highlight-cyan-row">
                      <td class="metric-name-cell">
                        <div class="metric-primary-name accent-cyan">Mean Absolute Error (MAE)</div>
                        <div class="metric-desc">Average magnitude of absolute prediction errors</div>
                      </td>
                      <td class="metric-val-cell accent-cyan-val">{{ formatNum(regressionStats.metrics.mae, 4) }}</td>
                    </tr>
                    <tr>
                      <td class="metric-name-cell">
                        <div class="metric-primary-name">Median Absolute Error</div>
                        <div class="metric-desc">Median error magnitude (robust to extreme outliers)</div>
                      </td>
                      <td class="metric-val-cell">{{ formatNum(regressionStats.metrics.median_absolute_error, 4) }}</td>
                    </tr>
                    <tr class="highlight-magenta-row">
                      <td class="metric-name-cell">
                        <div class="metric-primary-name accent-magenta">Maximum Absolute Error</div>
                        <div class="metric-desc">Peak observed single-sample absolute error</div>
                      </td>
                      <td class="metric-val-cell accent-magenta-val">{{ formatNum(regressionStats.metrics.max_error, 4) }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Quick Insight Badges Footer -->
              <div class="stats-insights-row" v-if="regressionStats.metrics.mean_actual !== undefined && regressionStats.metrics.mean_predicted !== undefined">
                <div class="insight-badge">
                  <span class="insight-label">Mean Prediction Bias:</span>
                  <span class="insight-value" :class="{ 'pos-bias': (regressionStats.metrics.mean_predicted - regressionStats.metrics.mean_actual) >= 0, 'neg-bias': (regressionStats.metrics.mean_predicted - regressionStats.metrics.mean_actual) < 0 }">
                    {{ (regressionStats.metrics.mean_predicted - regressionStats.metrics.mean_actual) >= 0 ? '+' : '' }}{{ formatNum(regressionStats.metrics.mean_predicted - regressionStats.metrics.mean_actual, 4) }}
                  </span>
                </div>
                <div class="insight-badge" v-if="regressionStats.metrics.r2 !== null && regressionStats.metrics.r2 !== undefined">
                  <span class="insight-label">R² Score:</span>
                  <span class="insight-value highlight">{{ formatNum(regressionStats.metrics.r2, 4) }}</span>
                </div>
                <div class="insight-badge" v-if="regressionStats.metrics.rmse !== null && regressionStats.metrics.rmse !== undefined">
                  <span class="insight-label">RMSE:</span>
                  <span class="insight-value">{{ formatNum(regressionStats.metrics.rmse, 4) }}</span>
                </div>
              </div>
            </div>

            <!-- 2. Actual vs. Predicted Visualization Card -->
            <div class="diagnostics-card plot-card">
              <div class="card-inner-header">
                <div class="card-title-group">
                  <ion-icon name="analytics-outline" class="card-header-icon"></ion-icon>
                  <div>
                    <h3 class="card-heading">Actual vs. Predicted Visualization</h3>
                    <p class="card-subheading">Regression scatter plot comparing actual and predicted values</p>
                  </div>
                </div>
                <div class="header-plot-actions">
                  <span class="card-badge live-indicator">
                    <span class="dot"></span>
                    {{ regressionStats.sample_count }} Samples
                  </span>
                  <button class="plot-download-btn" @click="downloadActualVsPredPlot" title="Download High-Resolution Plot (PNG)">
                    <ion-icon name="download-outline"></ion-icon>
                    <span>Download Plot</span>
                  </button>
                </div>
              </div>

              <div class="actual-vs-pred-plot-area">
                <div ref="actualVsPredChartRef" class="actual-vs-pred-canvas"></div>
              </div>

              <div class="plot-legend-bar">
                <div class="legend-items-group">
                  <div class="legend-item">
                    <span class="legend-swatch cyan-dot"></span>
                    <span>Test Samples (Actual, Predicted)</span>
                  </div>
                  <div class="legend-item">
                    <span class="legend-swatch magenta-dash"></span>
                    <span>Perfect Prediction Line (y = x)</span>
                  </div>
                </div>
                <div class="plot-chips-group" v-if="regressionStats.metrics">
                  <span class="plot-stat-chip" v-if="regressionStats.metrics.r2 !== null && regressionStats.metrics.r2 !== undefined" title="R² Coefficient of Determination">
                    <span class="chip-k">R²:</span>
                    <span class="chip-v highlight">{{ formatNum(regressionStats.metrics.r2, 4) }}</span>
                  </span>
                  <span class="plot-stat-chip" v-if="regressionStats.metrics.mae !== null && regressionStats.metrics.mae !== undefined" title="Mean Absolute Error">
                    <span class="chip-k">MAE:</span>
                    <span class="chip-v">{{ formatNum(regressionStats.metrics.mae, 4) }}</span>
                  </span>
                  <span class="plot-stat-chip" v-if="regressionStats.metrics.rmse !== null && regressionStats.metrics.rmse !== undefined" title="Root Mean Squared Error">
                    <span class="chip-k">RMSE:</span>
                    <span class="chip-v">{{ formatNum(regressionStats.metrics.rmse, 4) }}</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ─── Dataset Info / Features / Describe ─────────────────────────── -->
      <div class="dataset-info-section">
        <div class="glass-panel dataset-info-panel">
          <div class="panel-head">
            <span class="panel-label">Dataset Overview</span>
            <span style="font-size: 0.75rem; color: #666;" v-if="dataTotal > 0">{{ dataTotal }} rows · {{ dataHeaders.length }} columns</span>
          </div>

          <div class="sub-tabs">
            <span class="tab" :class="{ active: activeInfoTab === 'info' }" @click="activeInfoTab = 'info'">Info</span>
            <span class="tab" :class="{ active: activeInfoTab === 'features' }" @click="activeInfoTab = 'features'">Features</span>
            <span class="tab" :class="{ active: activeInfoTab === 'describe' }" @click="activeInfoTab = 'describe'">Describe</span>
          </div>

          <!-- Info Tab -->
          <div class="tab-content-panel" v-if="activeInfoTab === 'info'">
            <div class="info-summary-row" v-if="dataTotal > 0">
              <strong>Total Rows:</strong> {{ dataTotal }} &nbsp;|&nbsp; <strong>Total Columns:</strong> {{ dataHeaders.length }}
            </div>
            <div v-if="!columnInfo.length" class="empty-info">No dataset loaded.</div>
            <div class="table-wrap" v-else>
              <table class="info-table">
                <thead><tr><th>Column</th><th>Data Type</th><th>Nulls</th><th>Unique</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td>{{ col.type || col.dtype }}</td>
                    <td>{{ col.null_count !== undefined ? col.null_count : '?' }}</td>
                    <td>{{ col.unique_count !== undefined ? col.unique_count : (col.unique_values ? col.unique_values.length : '?') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Features Tab -->
          <div class="tab-content-panel" v-if="activeInfoTab === 'features'">
            <div v-if="!columnInfo.length" class="empty-info">No dataset loaded.</div>
            <div class="table-wrap" v-else>
              <table class="info-table">
                <thead><tr><th>Feature Name</th><th>Type</th><th>Sample Values</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td><span class="type-badge">{{ col.type || col.dtype }}</span></td>
                    <td class="sample-vals">{{ (col.unique_values || []).slice(0, 8).join(', ') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Describe Tab -->
          <div class="tab-content-panel" v-if="activeInfoTab === 'describe'">
            <div v-if="!columnInfo.length" class="empty-info">No dataset loaded.</div>
            <div class="table-wrap" v-else-if="!columnInfo.some(c => c.type === 'numeric' || c.dtype === 'numeric')">
              <p class="empty-info">No numerical columns found.</p>
            </div>
            <div class="table-wrap" v-else>
              <table class="info-table">
                <thead><tr><th>Column</th><th>Min</th><th>Max</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo.filter(c => c.type === 'numeric' || c.dtype === 'numeric')" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td>{{ col.min !== null && col.min !== undefined ? Number(col.min).toFixed(4) : 'N/A' }}</td>
                    <td>{{ col.max !== null && col.max !== undefined ? Number(col.max).toFixed(4) : 'N/A' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

    </main>

    <!-- Deploy Modal -->
    <transition name="fade">
      <div v-if="showDeployModal" class="modal-backdrop" @click="closeDeployModal">
        <div class="modal-window" @click.stop>
          <div class="modal-header">
            <h2 class="modal-title">Which Model you want to Deploy?</h2>
            <button class="close-btn modal-exit-btn" @click="closeDeployModal">Exit</button>
          </div>
          <div class="modal-body">
            <div class="modal-filters">
              <div class="filter-group">
                <label>Which Run?</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="deployRun">
                    <option v-for="run in availableRuns" :key="run" :value="run">{{ run }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="filter-group">
                <label>Which Model?</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="selectedDeployModel">
                    <option v-if="deployRun && projectRuns[deployRun]" v-for="(modelData, modelName) in projectRuns[deployRun].results" :key="modelName" :value="modelName">{{ modelName }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
            </div>

            <div class="deployment-info">
              <p>Model will be deployed using <span class="highlight">{{ selectedDeployModel || 'None' }}</span> from <span class="highlight">{{ deployRun || 'None' }}</span>.</p>
            </div>

            <div class="metrics-table-wrap">
              <table class="metrics-table">
                <thead>
                  <tr v-if="isDeployRunClassification">
                    <th>Run</th>
                    <th>Model</th>
                    <th>Accuracy</th>
                    <th>Precision</th>
                    <th>Recall</th>
                    <th>F1 Score</th>
                    <th>AUC</th>
                  </tr>
                  <tr v-else>
                    <th>Run</th>
                    <th>Model</th>
                    <th>MSE</th>
                    <th>RMSE</th>
                    <th>MAE</th>
                    <th>R²</th>
                    <th>MSLE</th>
                    <th>RMSLE</th>
                    <th>MAPE</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="!deployModalModels.length">
                    <td :colspan="isDeployRunClassification ? 7 : 9" style="text-align: center; color: #888; padding: 20px;">
                      No model results available for this run.
                    </td>
                  </tr>
                  <tr 
                    v-for="item in deployModalModels" 
                    :key="item.name"
                    :class="{ 'highlighted': selectedDeployModel === item.name }"
                    @click="selectedDeployModel = item.name"
                    style="cursor: pointer;"
                  >
                    <td>{{ deployRun }}</td>
                    <td style="font-weight: 600;">
                      <span v-if="selectedDeployModel === item.name" style="margin-right: 4px; color: var(--aki-primary);">✓</span>
                      {{ item.name }}
                    </td>
                    <template v-if="isDeployRunClassification">
                      <td>{{ formatPercent(item.metrics.accuracy) }}</td>
                      <td>{{ formatPercent(item.metrics.precision) }}</td>
                      <td>{{ formatPercent(item.metrics.recall) }}</td>
                      <td>{{ formatPercent(item.metrics.f1) }}</td>
                      <td>{{ formatNum(item.metrics.auc, 4) }}</td>
                    </template>
                    <template v-else>
                      <td>{{ formatNum(item.metrics.mse, 4) }}</td>
                      <td>{{ formatNum(item.metrics.rmse, 4) }}</td>
                      <td>{{ formatNum(item.metrics.mae, 4) }}</td>
                      <td>{{ formatNum(item.metrics.r2, 4) }}</td>
                      <td>{{ formatNum(item.metrics.msle, 4) }}</td>
                      <td>{{ formatNum(item.metrics.rmsle, 4) }}</td>
                      <td>{{ item.metrics.mape !== undefined && item.metrics.mape !== null ? (typeof item.metrics.mape === 'number' ? item.metrics.mape.toFixed(2) + '%' : item.metrics.mape) : 'N/A' }}</td>
                    </template>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="modal-actions">
              <button class="deploy-btn" :disabled="!selectedDeployModel || isLoading" @click="deployModel">
                Deploy (using {{ selectedDeployModel || 'selected model' }})
              </button>
              <button class="continue-btn" @click="continuePrevious">Continue with previously saved model</button>
            </div>
          </div>
        </div>
      </div>
    </transition>

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { useRouter } from 'vue-router';
import * as Plotly from 'plotly.js-dist';
import { predictSingle, predictBatch, getPredictionStats, getProjectId, getProject, createJob, pollJob, applyJob, getDataInfo } from '../api.js';


const router = useRouter();

// State
const isCollapsed = ref(false);
const showMobileSidebar = ref(false);
const showDeployModal = ref(false);
const showResults = ref(false);
const isDarkTheme = ref(true);
const isLoading = ref(false);
const statusMessage = ref('');
const isAutoFilled = ref(false);

const targetColumn = ref('');
const deployedModel = ref('');
const problemType = ref('Classification');
const resultTab = ref('distribution'); // 'distribution' | 'actual_vs_pred' | 'features' | 'summary'
const predictionChartRef = ref(null);
const actualVsPredChartRef = ref(null);
const regressionStats = ref(null);
const isLoadingStats = ref(false);
const statsError = ref('');
const featuresList = ref('');
const dynamicFeatures = ref([]);
const projectRuns = ref({});
const availableRuns = ref([]);

const downloadFormat = ref('pickle');
const deployRun = ref('');
const selectedDeployModel = ref('Random Forest');

const selectedDiagRun = ref('');
const selectedDiagModel = ref('');

const inputFeatures = reactive({});

// Dataset info state
const columnInfo = ref([]);
const activeInfoTab = ref('info');
const dataTotal = ref(0);
const dataHeaders = ref([]);

const predictionResult = reactive({
  value: null,
  rawValue: null,
  probabilities: null
});

const fileInput = ref(null);

// Computed properties
const isClassification = computed(() => problemType.value === 'Classification');

const hasRegressionStats = computed(() => {
  return !!(regressionStats.value && regressionStats.value.metrics && !regressionStats.value.error);
});

const diagAvailableModels = computed(() => {
  const runKey = selectedDiagRun.value || deployRun.value;
  if (!runKey || !projectRuns.value || !projectRuns.value[runKey]?.results) return [];
  return Object.keys(projectRuns.value[runKey].results).filter(m => !projectRuns.value[runKey].results[m]?.error);
});

const onDiagRunChange = () => {
  if (diagAvailableModels.value.length > 0) {
    if (!diagAvailableModels.value.includes(selectedDiagModel.value)) {
      selectedDiagModel.value = diagAvailableModels.value[0];
    }
  }
  loadPredictionStats({ run: selectedDiagRun.value, modelName: selectedDiagModel.value });
};

const onDiagModelChange = () => {
  loadPredictionStats({ run: selectedDiagRun.value, modelName: selectedDiagModel.value });
};

const deployRunData = computed(() => {
  if (!deployRun.value || !projectRuns.value) return null;
  return projectRuns.value[deployRun.value] || null;
});

const isDeployRunClassification = computed(() => {
  if (deployRunData.value?.problem_type) {
    return deployRunData.value.problem_type === 'Classification';
  }
  return isClassification.value;
});

const deployModalModels = computed(() => {
  if (!deployRunData.value || !deployRunData.value.results) return [];
  const res = deployRunData.value.results;
  const list = [];
  for (const [mName, mVal] of Object.entries(res)) {
    if (!mVal || mVal.error) continue;
    const metrics = mVal.results || mVal;
    list.push({
      name: mName,
      metrics,
      parameters: mVal.parameters || {}
    });
  }
  return list;
});

const formatPercent = (val) => {
  if (val === undefined || val === null) return 'N/A';
  const num = Number(val);
  if (isNaN(num)) return String(val);
  return (num <= 1 ? num * 100 : num).toFixed(2) + '%';
};

const formatNum = (val, digits = 4) => {
  if (val === undefined || val === null) return 'N/A';
  const num = Number(val);
  if (isNaN(num)) return String(val);
  return num.toFixed(digits);
};

// Auto update selectedDeployModel when deployRun changes
watch(deployRun, (newRun) => {
  if (newRun && projectRuns.value[newRun]?.results) {
    const models = Object.keys(projectRuns.value[newRun].results).filter(m => !projectRuns.value[newRun].results[m]?.error);
    if (models.length > 0 && !models.includes(selectedDeployModel.value)) {
      selectedDeployModel.value = models[0];
    }
  }
});

const targetStats = computed(() => {
  if (!targetColumn.value || !columnInfo.value.length) return null;
  return columnInfo.value.find(c => c.column === targetColumn.value) || null;
});

const topConfidence = computed(() => {
  if (!predictionResult.probabilities) return null;
  const vals = Object.values(predictionResult.probabilities).map(Number);
  if (vals.length === 0) return null;
  const max = Math.max(...vals);
  return (max <= 1 ? max * 100 : max).toFixed(1);
});

const targetMin = computed(() => {
  if (targetStats.value && targetStats.value.min !== null && targetStats.value.min !== undefined) {
    return Number(targetStats.value.min).toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return null;
});

const targetMax = computed(() => {
  if (targetStats.value && targetStats.value.max !== null && targetStats.value.max !== undefined) {
    return Number(targetStats.value.max).toLocaleString(undefined, { maximumFractionDigits: 2 });
  }
  return null;
});

const formattedPredictionValue = computed(() => {
  const val = predictionResult.value;
  if (val === null || val === undefined) return '--';
  const num = Number(val);
  if (!isNaN(num) && !isClassification.value) {
    return num.toLocaleString(undefined, { maximumFractionDigits: 4 });
  }
  return String(val);
});

const autoFillFeatures = () => {
  if (!columnInfo.value || columnInfo.value.length === 0) {
    // If columnInfo is not loaded yet, just use a dummy value
    dynamicFeatures.value.forEach(f => {
      if (inputFeatures[f] === null || inputFeatures[f] === '') {
        inputFeatures[f] = 0;
      }
    });
    isAutoFilled.value = true;
    return;
  }
  
  dynamicFeatures.value.forEach(feat => {
    const colStats = columnInfo.value.find(c => c.column === feat);
    if (colStats) {
      if (colStats.mean !== undefined && colStats.mean !== null && !isNaN(Number(colStats.mean))) {
        inputFeatures[feat] = Number(colStats.mean).toFixed(4);
      } else if (colStats.median !== undefined && colStats.median !== null && !isNaN(Number(colStats.median))) {
        inputFeatures[feat] = Number(colStats.median).toFixed(4);
      } else if (colStats.most_frequent !== undefined && colStats.most_frequent !== null) {
        inputFeatures[feat] = colStats.most_frequent;
      } else if (colStats.min !== undefined && colStats.min !== null && !isNaN(Number(colStats.min))) {
        inputFeatures[feat] = Number(colStats.min).toFixed(4);
      } else if (colStats.unique_values && colStats.unique_values.length > 0) {
        inputFeatures[feat] = colStats.unique_values[0];
      } else {
        inputFeatures[feat] = 0;
      }
    } else {
      inputFeatures[feat] = 0;
    }
  });
  isAutoFilled.value = true;
};

const toggleAutoFill = () => {
  if (isAutoFilled.value) {
    dynamicFeatures.value.forEach(feat => {
      inputFeatures[feat] = null;
    });
    isAutoFilled.value = false;
  } else {
    autoFillFeatures();
  }
};

// Functions
const toggleTheme = () => {
  isDarkTheme.value = !isDarkTheme.value;
  localStorage.setItem('aki-theme-v3', isDarkTheme.value ? 'dark' : 'light');
};

const toggleSidebar = () => {
  if (window.innerWidth <= 1024) {
    showMobileSidebar.value = !showMobileSidebar.value;
  } else {
    isCollapsed.value = !isCollapsed.value;
  }
};

const closeMobileSidebar = () => {
  showMobileSidebar.value = false;
};

const downloadModel = async () => {
  console.log(`Downloading model in ${downloadFormat.value} format`);
  const projectId = getProjectId();
  if (!projectId) {
    alert("Project ID not found.");
    return;
  }
  
  try {
    const token = localStorage.getItem('aki_token');
    const response = await fetch(`http://localhost:5001/api/projects/${projectId}/model/download`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      alert(`Failed to download model: ${errData.message || response.statusText}`);
      return;
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `deployed_model.${downloadFormat.value === 'pickle' ? 'pkl' : downloadFormat.value}`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (error) {
    console.error('Download error:', error);
    alert('An error occurred while downloading the model.');
  }
};

const triggerFileInput = () => {
  fileInput.value?.click();
};

const handleFileSelect = (event) => {
  const files = event.target.files;
  if (files && files.length > 0) {
    runBatchPrediction(files[0]);
  }
};

const handleFileDrop = (event) => {
  const files = event.dataTransfer.files;
  if (files && files.length > 0) {
    runBatchPrediction(files[0]);
  }
};

const runBatchPrediction = async (file) => {
  if (!file) return;
  if (!file.name.endsWith('.csv')) {
    alert('Please upload a CSV file for batch prediction.');
    return;
  }

  if (!deployedModel.value) {
    const success = await executeDeploy(false);
    if (!success) {
      alert('Please deploy a model first before running batch prediction.');
      return;
    }
  }

  isLoading.value = true;
  statusMessage.value = `Running batch prediction on ${file.name}...`;

  try {
    const projectId = getProjectId();
    if (!projectId) throw new Error("No project selected.");

    const text = await file.text();
    const resultCsv = await predictBatch(projectId, deployedModel.value, text);

    if (resultCsv) {
      const blob = new Blob([resultCsv], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `predicted_${file.name}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      alert(`Batch prediction complete! Downloaded predicted_${file.name}`);
      statusMessage.value = 'Batch prediction completed!';
    } else {
      throw new Error('No prediction output received from worker.');
    }
  } catch (err) {
    console.error("Batch prediction failed:", err);
    alert(err.message || 'Batch prediction failed');
    statusMessage.value = 'Batch prediction failed';
  } finally {
    setTimeout(() => {
      isLoading.value = false;
      statusMessage.value = '';
    }, 600);
    if (fileInput.value) fileInput.value.value = '';
  }
};

const runPrediction = async () => {
  const hasInputs = Object.values(inputFeatures).some(val => val !== null && val !== '');
  if (!hasInputs) {
    alert('Please enter at least one feature');
    return;
  }

  if (!deployedModel.value) {
    const success = await executeDeploy(false);
    if (!success) return;
  }

  isLoading.value = true;
  statusMessage.value = 'Processing prediction...';

  try {
    const projectId = getProjectId();
    if (!projectId) throw new Error("No project selected.");

    const res = await predictSingle(projectId, deployedModel.value, inputFeatures);
    
    predictionResult.value = res.prediction;
    predictionResult.rawValue = res.raw_value !== undefined ? res.raw_value : res.prediction;
    predictionResult.probabilities = res.probabilities || null;
    showResults.value = true;
    statusMessage.value = 'Prediction completed!';

    await nextTick();
    setTimeout(() => renderPredictionChart(), 80);
  } catch (err) {
    console.error("Prediction failed:", err);
    alert(err.message || 'Prediction failed');
    statusMessage.value = 'Prediction failed';
  } finally {
    setTimeout(() => {
      isLoading.value = false;
      statusMessage.value = '';
    }, 500);
  }
};

const renderPredictionChart = () => {
  const container = predictionChartRef.value;
  if (!container) return;

  const textColor = isDarkTheme.value ? '#ccc' : '#2c3e50';
  const gridColor = isDarkTheme.value ? 'rgba(255,255,255,0.06)' : '#e2e8f0';
  const bgColor = 'rgba(0,0,0,0)';

  let data = [];
  let layout = {
    paper_bgcolor: bgColor,
    plot_bgcolor: bgColor,
    font: { color: textColor, family: 'sans-serif' },
    autosize: true,
    showlegend: false
  };

  if (resultTab.value === 'distribution') {
    if (problemType.value === 'Classification' && predictionResult.probabilities) {
      // Classification: Probabilities Bar Chart
      const classes = Object.keys(predictionResult.probabilities);
      const rawProbas = classes.map(c => Number(predictionResult.probabilities[c]) || 0);
      const probaPercents = rawProbas.map(p => (p <= 1 ? p * 100 : p));

      const colors = ['#00f0ff', '#ff007f', '#00ff88', '#ffb700', '#a855f7', '#38bdf8'];

      data = [{
        type: 'bar',
        x: probaPercents,
        y: classes.map(c => `Class ${c}`),
        orientation: 'h',
        marker: {
          color: classes.map((_, i) => colors[i % colors.length]),
          line: { color: 'rgba(255,255,255,0.15)', width: 1 }
        },
        text: probaPercents.map(p => p.toFixed(1) + '%'),
        textposition: 'outside',
        textfont: { color: textColor, size: 12, weight: 600 },
        width: Math.min(0.4, 1 / (classes.length + 1)),
        hovertemplate: '<b>%{y}</b>: %{x:.2f}%<extra></extra>'
      }];

      layout.xaxis = {
        range: [0, 115],
        gridcolor: gridColor,
        tickfont: { color: isDarkTheme.value ? '#aaa' : '#666', size: 11 },
        ticksuffix: '%',
        automargin: true
      };
      layout.yaxis = {
        gridcolor: gridColor,
        tickfont: { color: isDarkTheme.value ? '#ddd' : '#333', size: 12 },
        automargin: true
      };
      layout.height = Math.max(180, classes.length * 45 + 50);
      layout.margin = { t: 20, r: 40, b: 35, l: 80 };

    } else if (problemType.value === 'Regression') {
      // Regression: Gauge Chart
      const predNum = typeof predictionResult.rawValue === 'number' 
        ? predictionResult.rawValue 
        : parseFloat(predictionResult.value) || 0;

      const stats = targetStats.value;
      const minVal = stats && stats.min !== null && stats.min !== undefined ? Number(stats.min) : 0;
      const maxVal = stats && stats.max !== null && stats.max !== undefined ? Number(stats.max) : Math.max(predNum * 1.5, predNum + 10);
      const span = maxVal - minVal || 100;

      data = [{
        type: "indicator",
        mode: "gauge+number",
        value: predNum,
        number: { font: { color: '#00f0ff', size: 28, weight: 800 } },
        gauge: {
          axis: { range: [minVal, maxVal], tickwidth: 1, tickcolor: textColor, tickfont: { size: 10, color: '#888' } },
          bar: { color: "#00f0ff", thickness: 0.28 },
          bgcolor: isDarkTheme.value ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)",
          borderwidth: 1,
          bordercolor: gridColor,
          steps: [
            { range: [minVal, minVal + span * 0.33], color: isDarkTheme.value ? "rgba(0, 240, 255, 0.12)" : "rgba(0, 240, 255, 0.18)" },
            { range: [minVal + span * 0.33, minVal + span * 0.66], color: isDarkTheme.value ? "rgba(255, 183, 0, 0.12)" : "rgba(255, 183, 0, 0.18)" },
            { range: [minVal + span * 0.66, maxVal], color: isDarkTheme.value ? "rgba(255, 42, 109, 0.12)" : "rgba(255, 42, 109, 0.18)" }
          ],
          threshold: {
            line: { color: "#ff007f", width: 3 },
            thickness: 0.75,
            value: predNum
          }
        }
      }];

      layout.height = 200;
      layout.margin = { t: 25, r: 35, b: 20, l: 35 };

    } else {
      // Classification without probabilities: Clean Outcome Bar
      data = [{
        type: 'bar',
        x: [100],
        y: [String(predictionResult.value)],
        orientation: 'h',
        marker: { color: '#00f0ff' },
        text: ['Predicted Class'],
        textposition: 'inside',
        textfont: { color: '#000', size: 13, weight: 700 }
      }];
      layout.xaxis = { visible: false };
      layout.yaxis = { tickfont: { color: textColor, size: 13 } };
      layout.height = 140;
      layout.margin = { t: 20, r: 25, b: 25, l: 80 };
    }

  } else if (resultTab.value === 'features') {
    // Feature Profile: Horizontal bar of entered numerical values
    const featEntries = Object.entries(inputFeatures).filter(([_, val]) => val !== null && val !== '' && !isNaN(Number(val)));
    if (featEntries.length === 0) {
      layout.annotations = [{
        text: 'No numeric feature inputs to visualize.',
        xref: 'paper', yref: 'paper', showarrow: false,
        font: { size: 13, color: '#888' }
      }];
      layout.xaxis = { visible: false };
      layout.yaxis = { visible: false };
      layout.height = 180;
    } else {
      const yNames = featEntries.map(([k]) => k);
      const xVals = featEntries.map(([_, v]) => Number(v));

      data = [{
        type: 'bar',
        x: xVals,
        y: yNames,
        orientation: 'h',
        marker: {
          color: xVals.map((_, i) => ['#00f0ff', '#ff007f', '#00ff88', '#ffb700', '#a855f7', '#38bdf8'][i % 6]),
          line: { color: 'rgba(255,255,255,0.15)', width: 1 }
        },
        text: xVals.map(v => v.toLocaleString()),
        textposition: 'outside',
        textfont: { color: textColor, size: 11, weight: 600 },
        width: Math.min(0.4, 1 / (yNames.length + 1)),
        hovertemplate: '<b>%{y}</b>: %{x}<extra></extra>'
      }];

      layout.height = Math.max(180, yNames.length * 36 + 45);
      layout.margin = { t: 20, r: 45, b: 35, l: 110 };
      layout.xaxis = { gridcolor: gridColor, tickfont: { color: '#888', size: 10 }, automargin: true };
      layout.yaxis = { gridcolor: gridColor, tickfont: { color: textColor, size: 11 }, automargin: true };
    }
  } else if (resultTab.value === 'actual_vs_pred') {
    if (regressionStats.value?.scatter) {
      const { actual, predicted, min_val, max_val } = regressionStats.value.scatter;
      const allVals = [...actual, ...predicted];
      const dataMin = min_val !== undefined ? Number(min_val) : Math.min(...allVals);
      const dataMax = max_val !== undefined ? Number(max_val) : Math.max(...allVals);
      const pad = (dataMax - dataMin) * 0.05 || 1;
      const lineMin = Number((dataMin - pad).toFixed(4));
      const lineMax = Number((dataMax + pad).toFixed(4));

      data = [
        {
          x: actual,
          y: predicted,
          mode: 'markers',
          name: 'Test Samples',
          type: 'scatter',
          marker: {
            color: '#00f0ff',
            size: 6,
            opacity: 0.75,
            line: { color: isDarkTheme.value ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.3)', width: 1 }
          },
          hovertemplate: '<b>Actual:</b> %{x:.4f}<br><b>Predicted:</b> %{y:.4f}<extra></extra>'
        },
        {
          x: [lineMin, lineMax],
          y: [lineMin, lineMax],
          mode: 'lines',
          name: 'Perfect Prediction Line (y = x)',
          line: { color: '#ff2a6d', width: 2, dash: 'dash' },
          hoverinfo: 'name'
        }
      ];

      layout.showlegend = true;
      layout.legend = { orientation: 'h', x: 0, y: 1.15, font: { size: 10, color: textColor } };
      layout.height = 220;
      layout.margin = { t: 30, r: 25, b: 40, l: 50 };
      layout.xaxis = { title: { text: 'Actual', font: { size: 11, color: textColor } }, gridcolor: gridColor, range: [lineMin, lineMax], automargin: true };
      layout.yaxis = { title: { text: 'Predicted', font: { size: 11, color: textColor } }, gridcolor: gridColor, range: [lineMin, lineMax], automargin: true };
    }
  }

  Plotly.newPlot(container, data, layout, { responsive: true, displayModeBar: false });
};

const loadPredictionStats = async (options = {}) => {
  try {
    const projectId = getProjectId();
    if (!projectId) return;

    isLoadingStats.value = true;
    statsError.value = '';

    const run = options.run || selectedDiagRun.value || deployRun.value;
    const modelName = options.modelName || selectedDiagModel.value || deployedModel.value || selectedDeployModel.value;

    const res = await getPredictionStats(projectId, { modelName, run });
    if (res && res.success && res.result) {
      regressionStats.value = res.result;
      if (res.result.model_name) selectedDiagModel.value = res.result.model_name;
      if (res.result.run_name) selectedDiagRun.value = res.result.run_name;
      await nextTick();
      setTimeout(() => {
        renderActualVsPredChart();
      }, 100);
    } else if (res && res.metrics) {
      regressionStats.value = res;
      await nextTick();
      setTimeout(() => {
        renderActualVsPredChart();
      }, 100);
    } else {
      statsError.value = res?.message || 'Unable to load test predictions';
    }
  } catch (err) {
    console.warn('Failed to load prediction stats:', err.message);
    statsError.value = err.message;
  } finally {
    isLoadingStats.value = false;
  }
};

const downloadActualVsPredPlot = async () => {
  const container = actualVsPredChartRef.value;
  if (!container || !Plotly) return;
  const mName = regressionStats.value?.model_name || selectedDiagModel.value || deployedModel.value || 'Model';
  const rName = regressionStats.value?.run_name || selectedDiagRun.value || deployRun.value || 'Run';
  const cleanM = mName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanR = rName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `actual_vs_predicted_${cleanM}_${cleanR}`;

  try {
    await Plotly.downloadImage(container, {
      format: 'png',
      width: 1200,
      height: 700,
      filename: filename
    });
  } catch (err) {
    console.error('Download plot error:', err);
    alert('Failed to download plot: ' + (err.message || 'Unknown error'));
  }
};

const renderActualVsPredChart = () => {
  const container = actualVsPredChartRef.value;
  if (!container || !regressionStats.value?.scatter) return;

  const { actual, predicted, min_val, max_val } = regressionStats.value.scatter;
  if (!actual || !predicted || actual.length === 0) return;

  const isDark = isDarkTheme.value;
  const textColor = isDark ? '#e2e8f0' : '#1e293b';
  const mutedText = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.07)';
  const zeroLineColor = isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.15)';
  const bgColor = 'rgba(0,0,0,0)';

  const allVals = [...actual, ...predicted];
  const dataMin = min_val !== undefined ? Number(min_val) : Math.min(...allVals);
  const dataMax = max_val !== undefined ? Number(max_val) : Math.max(...allVals);
  const padding = (dataMax - dataMin) * 0.06 || 1;
  const lineMin = Number((dataMin - padding).toFixed(4));
  const lineMax = Number((dataMax + padding).toFixed(4));

  // Perfect Prediction Line (y = x)
  const lineTrace = {
    x: [lineMin, lineMax],
    y: [lineMin, lineMax],
    mode: 'lines',
    name: 'Perfect Prediction Line (y = x)',
    line: {
      color: '#ff2a6d',
      width: 2.5,
      dash: 'dash'
    },
    hoverinfo: 'name'
  };

  // Compute point size dynamically
  const ptSize = actual.length > 800 ? 5 : (actual.length > 300 ? 6 : 7.5);

  // Test Samples Scatter Points
  const scatterTrace = {
    x: actual,
    y: predicted,
    mode: 'markers',
    name: 'Test Samples',
    type: 'scatter',
    marker: {
      color: '#00f0ff',
      size: ptSize,
      opacity: 0.8,
      line: {
        color: isDark ? 'rgba(255, 255, 255, 0.55)' : 'rgba(0, 30, 60, 0.4)',
        width: 1
      }
    },
    hovertemplate:
      '<b>Actual:</b> %{x:.4f}<br>' +
      '<b>Predicted:</b> %{y:.4f}<br>' +
      '<b>Abs Error:</b> %{customdata[0]:.4f}<br>' +
      '<b>Rel Error:</b> %{customdata[1]:.2f}%<extra></extra>',
    customdata: actual.map((a, i) => {
      const p = predicted[i];
      const absErr = Math.abs(a - p);
      const relErr = a !== 0 ? (absErr / Math.abs(a)) * 100 : 0;
      return [absErr, relErr];
    })
  };

  const tgt = regressionStats.value.target_column || targetColumn.value || 'Target';
  const mName = regressionStats.value.model_name || 'Model';

  const layout = {
    paper_bgcolor: bgColor,
    plot_bgcolor: bgColor,
    font: { color: textColor, family: 'Inter, system-ui, -apple-system, sans-serif' },
    autosize: true,
    showlegend: true,
    legend: {
      orientation: 'h',
      x: 0,
      y: 1.15,
      font: { size: 11, color: mutedText },
      bgcolor: 'rgba(0,0,0,0)'
    },
    annotations: [
      {
        x: lineMax - padding * 0.4,
        y: lineMax - padding * 0.4,
        text: 'y = x',
        showarrow: false,
        font: { size: 11, color: '#ff2a6d', weight: 700 },
        xanchor: 'right',
        yanchor: 'bottom'
      }
    ],
    height: 350,
    margin: { t: 40, r: 25, b: 50, l: 65 },
    xaxis: {
      title: { text: `Actual (${tgt})`, font: { size: 12, color: textColor, weight: 600 } },
      gridcolor: gridColor,
      zerolinecolor: zeroLineColor,
      tickfont: { color: mutedText, size: 10 },
      range: [lineMin, lineMax],
      automargin: true
    },
    yaxis: {
      title: { text: `Predicted (${tgt})`, font: { size: 12, color: textColor, weight: 600 } },
      gridcolor: gridColor,
      zerolinecolor: zeroLineColor,
      tickfont: { color: mutedText, size: 10 },
      range: [lineMin, lineMax],
      automargin: true
    }
  };

  const cleanM = mName.replace(/[^a-zA-Z0-9_-]/g, '_');
  const config = {
    responsive: true,
    displayModeBar: true,
    displaylogo: false,
    modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    toImageButtonOptions: {
      format: 'png',
      filename: `actual_vs_predicted_${cleanM}`,
      height: 700,
      width: 1200,
      scale: 2
    }
  };

  Plotly.newPlot(container, [scatterTrace, lineTrace], layout, config);
};

const executeDeploy = async (showAlert = true) => {
  isLoading.value = true;
  statusMessage.value = 'Deploying model...';
  try {
    const projectId = getProjectId();
    if (!projectId) throw new Error("No project selected.");
    
    let runData = projectRuns.value[deployRun.value];
    if (!runData && availableRuns.value.length > 0) {
      deployRun.value = availableRuns.value[availableRuns.value.length - 1];
      runData = projectRuns.value[deployRun.value];
    }
    if (!runData) throw new Error("No training run found to deploy. Please train a model first.");
    
    const target_column = runData.target_column || targetColumn.value;
    const selected_features = runData.selected_features || dynamicFeatures.value;
    
    let modelName = selectedDeployModel.value;
    if (!modelName || !runData.results || !runData.results[modelName]) {
      const availableModels = Object.keys(runData.results || {}).filter(m => !runData.results[m]?.error);
      if (availableModels.length > 0) {
        modelName = availableModels[0];
        selectedDeployModel.value = modelName;
      } else {
        throw new Error("No valid trained model found in selected run.");
      }
    }
    
    const modelResult = runData.results[modelName];
    const params = modelResult?.parameters || {};
    
    const { project } = await getProject(projectId);
    
    // Support modified_dataset_path, raw_dataset_path, or dataset_path
    const dataset_path = project.modified_dataset_path || project.raw_dataset_path || project.dataset_path;
    if (!dataset_path) throw new Error("No dataset found for this project. Please re-upload your dataset.");

    const payload = {
      action: 'train',
      deploy: true,
      deploy_model: modelName,
      from_run: deployRun.value,
      test_size: runData.test_size || 20,
      selected_models: { [modelName]: params },
      target_column,
      selected_features,
      problem_type: project.problem_type || runData.problem_type || problemType.value,
      dataset_path
    };
    
    const { job_id } = await createJob('train', projectId, payload);
    await pollJob(job_id, { onProgress: (j) => { statusMessage.value = `Deploying: ${j.progress || 0}%`; }});
    try { await applyJob(job_id); } catch(e) { console.warn('applyJob warning:', e.message); }
    
    deployedModel.value = modelName;
    selectedDiagModel.value = modelName;
    selectedDiagRun.value = deployRun.value;
    targetColumn.value = target_column;
    problemType.value = project.problem_type || runData.problem_type || problemType.value;
    dynamicFeatures.value = selected_features || [];
    featuresList.value = dynamicFeatures.value.join(', ');
    
    const existingVals = { ...inputFeatures };
    for (const key in inputFeatures) delete inputFeatures[key];
    dynamicFeatures.value.forEach(f => {
      inputFeatures[f] = existingVals[f] !== undefined && existingVals[f] !== null ? existingVals[f] : null;
    });
    
    // Automatically suggest features
    setTimeout(() => {
      autoFillFeatures();
    }, 100);
    
    if (showAlert) {
      alert(`Model "${modelName}" deployed successfully!`);
    }
    closeDeployModal();

    // Reload prediction stats for newly deployed model
    setTimeout(() => {
      loadPredictionStats({ modelName, run: deployRun.value });
    }, 200);

    return true;
  } catch (err) {
    console.error("Deploy error:", err);
    alert(err.message || 'Deployment failed');
    return false;
  } finally {
    isLoading.value = false;
    statusMessage.value = '';
  }
};

const deployModel = async () => {
  await executeDeploy(true);
};

const continuePrevious = () => {
  console.log('Continuing with previously saved model');
  closeDeployModal();
};

const closeDeployModal = () => {
  showDeployModal.value = false;
};

const goHome = () => {
  router.push('/');
};

const logout = () => {
  router.push('/login');
};

const goToPrevious = () => {
  router.push('/training');
};

const goToNext = () => {
  showDeployModal.value = true;
};

onMounted(async () => {
  const saved = localStorage.getItem('aki-theme-v3');
  if (saved !== null) isDarkTheme.value = saved === 'dark';

  try {
    const projectId = getProjectId();
    if (!projectId) return;
    const { project } = await getProject(projectId);
    if (project) {
      if (project.problem_type) {
        problemType.value = project.problem_type;
      }
      
      // Load runs for deploy modal
      if (project.runs) {
        projectRuns.value = project.runs;
        availableRuns.value = Object.keys(project.runs);
        if (availableRuns.value.length > 0) {
          deployRun.value = availableRuns.value[availableRuns.value.length - 1];
          selectedDiagRun.value = deployRun.value;
          const latestRun = project.runs[deployRun.value];
          if (latestRun) {
            if (!project.problem_type && latestRun.problem_type) {
              problemType.value = latestRun.problem_type;
            }
            const models = Object.keys(latestRun.results || {}).filter(m => !latestRun.results[m]?.error);
            if (models.length > 0) {
              selectedDeployModel.value = models[0];
              selectedDiagModel.value = models[0];
            }
          }
        }
      }

      if (project.deployed_model) {
        const dm = project.deployed_model;
        deployedModel.value = dm.model_name;
        if (dm.model_name) selectedDiagModel.value = dm.model_name;
        if (dm.run_name) selectedDiagRun.value = dm.run_name;
        targetColumn.value = dm.target_column || '';
        dynamicFeatures.value = dm.selected_features || [];
        featuresList.value = dynamicFeatures.value.join(', ');
        
        dynamicFeatures.value.forEach(f => {
          inputFeatures[f] = null;
        });
      } else if (availableRuns.value.length > 0) {
        // Fallback: Populate features and target from latest training run so user isn't stranded
        const latestRun = project.runs[deployRun.value];
        if (latestRun) {
          targetColumn.value = latestRun.target_column || '';
          dynamicFeatures.value = latestRun.selected_features || [];
          featuresList.value = dynamicFeatures.value.join(', ');
          dynamicFeatures.value.forEach(f => {
            inputFeatures[f] = null;
          });
        }
      }
    }

    // Load dataset column info for Info/Features/Describe tabs
    try {
      const info = await getDataInfo(projectId);
      if (info) {
        columnInfo.value = info.info || [];
        dataTotal.value = info.total_rows || 0;
        dataHeaders.value = info.columns || [];
        
        // Auto-fill features
        if (dynamicFeatures.value.length > 0) {
          autoFillFeatures();
        }
      }
    } catch (infoErr) {
      console.warn('Failed to load dataset info:', infoErr);
    }

    // Load prediction statistics & test visualization data
    await loadPredictionStats({ run: selectedDiagRun.value, modelName: selectedDiagModel.value || deployedModel.value });
  } catch (err) {
    console.error("Failed to load project details:", err);
  }

  window.addEventListener('resize', handleResize);
});

const handleResize = () => {
  if (predictionChartRef.value) {
    Plotly.Plots.resize(predictionChartRef.value);
  }
  if (actualVsPredChartRef.value) {
    Plotly.Plots.resize(actualVsPredChartRef.value);
  }
};

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  if (predictionChartRef.value) {
    Plotly.purge(predictionChartRef.value);
  }
  if (actualVsPredChartRef.value) {
    Plotly.purge(actualVsPredChartRef.value);
  }
});

watch([resultTab, isDarkTheme], () => {
  if (showResults.value) {
    setTimeout(() => renderPredictionChart(), 80);
  }
  if (hasRegressionStats.value) {
    setTimeout(() => renderActualVsPredChart(), 100);
  }
});

watch(deployRun, (newRun) => {
  if (newRun && projectRuns.value[newRun]?.results) {
    const models = Object.keys(projectRuns.value[newRun].results);
    if (models.length > 0 && !models.includes(selectedDeployModel.value)) {
      selectedDeployModel.value = models[0];
    }
    loadPredictionStats({ run: newRun, modelName: selectedDeployModel.value });
  }
});
</script>

<style scoped>
/* Design tokens — defined on the page root (a scoped `:root` rule never matches) */
.predict-container {
  --aki-primary: #00f0ff;
  --aki-primary-dim: rgba(0, 240, 255, 0.1);
  --aki-danger: #ff2a6d;
  --border-glass: rgba(255, 255, 255, 0.05);
  --input-bg: #14151a;
  --input-border: #333;
}

/* ─── Processing Overlay ───────────────────────────────────────────── */
.processing-overlay {
  position: fixed; inset: 0;
  background: rgba(5, 5, 15, 0.85);
  backdrop-filter: blur(8px);
  z-index: 2000;
  display: flex; align-items: center; justify-content: center;
}
.processing-card {
  display: flex; flex-direction: column; align-items: center; gap: 20px;
  background: rgba(0, 240, 255, 0.04);
  border: 1px solid rgba(0, 240, 255, 0.15);
  border-radius: 20px;
  padding: 48px 64px;
  box-shadow: 0 0 60px rgba(0, 240, 255, 0.12);
}
.orbit-spinner { position: relative; width: 80px; height: 80px; }
.orbit-spinner .core {
  position: absolute; inset: 30px;
  background: #00f0ff; border-radius: 50%;
  box-shadow: 0 0 20px #00f0ff;
}
.orbit {
  position: absolute; inset: 0; border-radius: 50%;
  border: 2px solid transparent;
  animation: spin linear infinite;
}
.orbit-1 { border-top-color: #00f0ff; animation-duration: 1s; }
.orbit-2 { inset: 8px; border-right-color: rgba(0,240,255,0.5); animation-duration: 1.5s; animation-direction: reverse; }
.orbit-3 { inset: 16px; border-bottom-color: rgba(0,240,255,0.25); animation-duration: 2.2s; }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.processing-label { color: #00f0ff; font-size: 1rem; font-weight: 500; letter-spacing: 0.05em; text-align: center; max-width: 260px; }
.processing-dots { display: flex; gap: 8px; }
.processing-dots span {
  display: block; width: 8px; height: 8px; border-radius: 50%; background: #00f0ff;
  animation: bounce 1.2s ease-in-out infinite; opacity: 0.4;
}
.processing-dots span:nth-child(1) { animation-delay: 0s; }
.processing-dots span:nth-child(2) { animation-delay: 0.2s; }
.processing-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes bounce { 0%,80%,100% { transform: scale(0.6); opacity:0.3; } 40% { transform: scale(1); opacity:1; } }
.fade-overlay-enter-active, .fade-overlay-leave-active { transition: opacity 0.3s ease; }
.fade-overlay-enter-from, .fade-overlay-leave-to { opacity: 0; }

/* ===== LIGHT THEME — EDITORIAL / JOURNAL QUALITY ===== */
.predict-container.light-theme {
  --aki-primary: #2c2825;
  --aki-primary-dim: rgba(20, 17, 15, 0.08);
  --aki-danger: #c0392b;
  --border-glass: rgba(0, 0, 0, 0.08);
  background: #f5f1ea;
  font-family: 'Georgia', 'Times New Roman', serif;
}

/* Sidebar */
.predict-container.light-theme .sidebar {
  background: #ffffff;
  border-right: 2px solid #2c2825;
  box-shadow: 2px 0 16px rgba(0,0,0,0.06);
}

.predict-container.light-theme .logo-container {
  background: #2c2825;
  border-bottom: none;
  padding: 22px 16px;
}

.predict-container.light-theme .logo-container ion-icon {
  color: #ffffff !important;
}

.predict-container.light-theme .logo-text {
  color: #ffffff;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 2px;
  font-size: 0.85rem;
}

.predict-container.light-theme .mobile-close-btn {
  color: #fff !important;
}

.predict-container.light-theme .section-title {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.65rem;
  letter-spacing: 2px;
  padding: 16px 16px 8px;
  border-bottom: 1px solid #e8e3da;
  margin-bottom: 4px;
}

.predict-container.light-theme .info-box {
  background: rgba(20, 17, 15, 0.05);
  border: 1px solid #d8d0c0;
}

.predict-container.light-theme .info-title {
  color: #2c2825;
}

.predict-container.light-theme .info-value {
  color: #2c2825;
}

.predict-container.light-theme .features-list {
  color: #58514c;
}

.predict-container.light-theme .download-title {
  color: #2c2825;
}

.predict-container.light-theme .format-label {
  color: #2c2825;
}

.predict-container.light-theme .custom-select-wrapper {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  border-radius: 4px;
}

.predict-container.light-theme .custom-select-wrapper:hover {
  border-color: #2c2825;
}

.predict-container.light-theme .custom-select-wrapper select {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.predict-container.light-theme select.f-input option {
  background: #fff;
  color: #2c2825;
}

.predict-container.light-theme .select-icon { color: #8a8070; }
.predict-container.light-theme .custom-select-wrapper:hover .select-icon { color: #2c2825; }

.predict-container.light-theme .f-input {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.predict-container.light-theme .f-input:hover {
  border-color: #2c2825;
  background: #fdfdfc;
}

.predict-container.light-theme .f-input:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 2px rgba(20, 17, 15, 0.12);
}

.predict-container.light-theme .download-btn {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 1px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.18);
}

.predict-container.light-theme .download-btn:hover {
  background: #14110f;
  box-shadow: 0 4px 12px rgba(20, 17, 15,0.28);
}

.predict-container.light-theme .sidebar-footer {
  border-top: 2px solid #e8e3da;
  background: #fbf9f5;
}

.predict-container.light-theme .nav-prev {
  background: transparent;
  border: 1px solid #c8c0b0;
  color: #58514c;
}

.predict-container.light-theme .nav-prev:hover {
  border-color: #c0392b;
  color: #c0392b;
}

.predict-container.light-theme .nav-next {
  background: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 2px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.2);
}

/* Header */
.predict-container.light-theme .top-header {
  background: #ffffff;
  border-bottom: 2px solid #2c2825;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
}

.predict-container.light-theme .menu-toggle {
  background: #f1ece3;
  border: 1px solid #ccc;
}

.predict-container.light-theme .menu-toggle:hover {
  background: #e2ddd4;
  border-color: #aaa;
}

.predict-container.light-theme .hamburger-line {
  background: #1a1a1a;
}

.predict-container.light-theme .pipeline {
  background: #f0ece4;
  border: 1px solid #d8d0c0;
  border-radius: 6px;
  padding: 4px 6px;
}

.predict-container.light-theme .step {
  color: #a09080;
  font-family: 'Georgia', serif;
  font-size: 0.68rem;
  letter-spacing: 1.5px;
}

.predict-container.light-theme .step.active {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
}

.predict-container.light-theme .top-nav-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  font-family: 'Georgia', serif;
  font-size: 0.78rem;
}

.predict-container.light-theme .top-nav-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

.predict-container.light-theme .user-avatar { color: #b0a898; }

/* Content Panels */
.predict-container.light-theme .content-grid {
  background: #f5f1ea;
}

.predict-container.light-theme .glass-panel {
  background: #ffffff;
  border: 1px solid #d8d0c0;
  border-radius: 8px;
  box-shadow: 0 2px 16px rgba(0,0,0,0.06);
}

.predict-container.light-theme .panel-head {
  background: #f5f1ea;
  border-bottom: 1px solid #e8e3da;
}

.predict-container.light-theme .panel-label {
  color: #2c2825 !important;
  font-family: 'Georgia', serif;
  font-weight: 700;
}

.predict-container.light-theme .feature-label {
  color: #2c2825;
}

.predict-container.light-theme .upload-section {
  border-bottom: 1px solid #e8e3da;
}

.predict-container.light-theme .upload-label {
  color: #2c2825;
}

.predict-container.light-theme .upload-area {
  border: 1px dashed #c8c0b0;
  background: #fbf9f5;
}

.predict-container.light-theme .upload-area:hover {
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.03);
}

.predict-container.light-theme .drag-text {
  color: #2c2825;
}

.predict-container.light-theme .file-limit {
  color: #8a8178;
}

.predict-container.light-theme .browse-btn {
  border: 1px solid #c8c0b0;
  color: #58514c;
}

.predict-container.light-theme .browse-btn:hover {
  border-color: #2c2825;
  color: #2c2825;
}

.predict-container.light-theme .predict-btn-top {
  background: #c0392b;
}

.predict-container.light-theme .empty-state {
  color: #8a8070;
}

.predict-container.light-theme .result-value {
  color: #2c2825;
}

.predict-container.light-theme .result-label {
  color: #8a8178;
}

.predict-container.light-theme .theme-toggle-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  background: transparent;
}

.predict-container.light-theme .theme-toggle-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

/* Modal */
.predict-container.light-theme .modal-window {
  background: #ffffff;
  border: 1px solid #d0c8b8;
}

.predict-container.light-theme .modal-header {
  background: #f5f1ea;
  border-bottom: 1px solid #e8e3da;
}

.predict-container.light-theme .modal-title {
  color: #2c2825;
}

.predict-container.light-theme .close-btn {
  color: #8a8070;
}

.predict-container.light-theme .close-btn:hover {
  color: #c0392b;
}

.predict-container.light-theme .filter-group label {
  color: #2c2825;
}

.predict-container.light-theme .deployment-info {
  background: rgba(20, 17, 15, 0.05);
  border: 1px solid #d8d0c0;
  color: #58514c;
}

.predict-container.light-theme .highlight {
  color: #2c2825;
}

.predict-container.light-theme .metrics-table th {
  background: #f0ece4;
  color: #2c2825;
  border-bottom: 1px solid #d8d0c0;
}

.predict-container.light-theme .metrics-table td {
  border-bottom: 1px solid #e8e3da;
  color: #2c2825;
}

.predict-container.light-theme .metrics-table tr.highlighted {
  background: rgba(20, 17, 15, 0.03);
}

.predict-container.light-theme .deploy-btn {
  background: #2c2825;
}

.predict-container.light-theme .deploy-btn:hover {
  background: #14110f;
}

.predict-container.light-theme .continue-btn {
  border: 1px solid #c8c0b0;
  color: #58514c;
}

.predict-container.light-theme .continue-btn:hover {
  border-color: #2c2825;
  color: #2c2825;
}

* { margin: 0; padding: 0; box-sizing: border-box; }

/* ===== THEME TOGGLE BUTTON (dark mode base) ===== */
.theme-toggle-btn {
  background: transparent;
  border: 1px solid rgba(255,255,255,0.12);
  color: #aaa;
  padding: 6px 14px;
  border-radius: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  transition: 0.2s;
  font-family: inherit;
}

.theme-toggle-btn:hover { color: white; border-color: #666; }

body {
  background: #0a0a0a;
  color: #ccc;
  font-family: 'Segoe UI', sans-serif;
}

/* =================================================================
   1. CONTAINER & SIDEBAR
================================================================= */
.predict-container {
  display: flex; height: 100vh; height: 100dvh; background: #0a0a0a;
  transition: padding-left 0.3s ease;
}

.sidebar {
  width: 280px; background: rgba(10, 10, 10, 0.95);
  border-right: 1px solid var(--border-glass);
  display: flex; flex-direction: column;
  padding-top: 0; overflow-y: auto; z-index: 100;
  transition: all 0.3s ease;
}

.mobile-overlay {
  display: none; position: fixed; top: 0; left: 0;
  width: 100vw; height: 100vh; height: 100dvh; background: rgba(0, 0, 0, 0.5);
  z-index: 999;
}
.mobile-overlay.active { display: block; }

.mobile-close-btn { display: none; }

@media (max-width: 1024px) {
  .sidebar.mobile-open { transform: translateX(0); }
  .sidebar {
    position: fixed; left: 0; top: 0; height: 100%;
    transform: translateX(-100%); width: 280px;
    box-shadow: 10px 0 30px rgba(0, 0, 0, 0.8);
    border-right: 1px solid #333; z-index: 1000;
  }
  .mobile-close-btn { display: flex; }
}

.logo-container {
  padding: 20px 16px; display: flex; align-items: center;
  gap: 8px; border-bottom: 1px solid var(--border-glass);
  background: rgba(0, 240, 255, 0.05);
  position: relative;
}

.logo-text { font-weight: 800; color: var(--aki-primary); font-size: 0.9rem; letter-spacing: 1px; }

.hide-on-collapse {
  transition: opacity 0.2s ease;
}

.predict-container.desktop-collapsed .sidebar { width: 80px; }
.predict-container.desktop-collapsed .hide-on-collapse { opacity: 0; display: none; }

.tools-wrapper {
  flex: 1; overflow-y: auto; padding: 12px 0; display: flex; flex-direction: column; gap: 12px;
}

.info-box {
  background: rgba(0, 200, 240, 0.08);
  border: 1px solid rgba(0, 240, 255, 0.2);
  border-radius: 6px;
  padding: 12px 16px;
  margin: 0 12px;
}

.info-title {
  font-size: 0.75rem; color: #888; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;
}

.info-value {
  font-size: 0.9rem; color: #fff; font-weight: 600; line-height: 1.4;
}

.features-list {
  font-size: 0.8rem; color: #aaa; white-space: pre-wrap; word-break: break-word;
}

.download-section {
  padding: 12px 16px; margin: 0 12px;
  border-top: 1px solid var(--border-glass);
}

.download-title {
  font-size: 0.9rem; color: #fff; margin-bottom: 12px; font-weight: 700;
}

.format-label {
  display: block; font-size: 0.75rem; color: #888; font-weight: 700;
  text-transform: uppercase; margin-bottom: 6px;
}

.custom-select-wrapper {
  position: relative; background: #14151a; border: 1px solid #333;
  border-radius: 6px; overflow: hidden; transition: 0.2s; margin-bottom: 10px;
}

.custom-select-wrapper:hover { border-color: #555; }

.custom-select-wrapper select {
  width: 100%; background: transparent; border: none; color: #fff;
  padding: 10px 35px 10px 12px; font-size: 0.85rem;
  appearance: none; cursor: pointer; outline: none; z-index: 2; position: relative;
}

.f-input {
  width: 100%; background: #14151a; border: 1px solid #333;
  color: #fff; padding: 10px 12px; border-radius: 6px;
  font-size: 0.85rem; appearance: none; cursor: pointer; transition: all 0.2s ease;
}

select.f-input option { background-color: #1a1a1a; color: white; padding: 10px; }

.f-input:hover { border-color: #777; background-color: #25252b; }
.f-input:focus {
  border-color: var(--aki-primary);
  box-shadow: 0 0 0 2px rgba(0, 240, 255, 0.15);
  outline: none;
}

.select-icon {
  position: absolute; right: 12px; top: 50%;
  transform: translateY(-50%); color: #888;
  pointer-events: none; font-size: 0.9rem;
}

.custom-select-wrapper:hover .select-icon { color: white; }

.download-btn {
  width: 100%; padding: 10px; background: #FFFFFF;
  color: #000000; border: none; border-radius: 6px;
  cursor: pointer; font-weight: 700; font-size: 0.8rem;
  transition: 0.2s;
}

.download-btn:hover { background: #e6e6e6; }

/* Sidebar Footer */
.sidebar-footer { margin-top: auto; padding: 15px 12px; border-top: 1px solid var(--border-glass); display: flex; gap: 10px; }

.nav-prev {
  flex: 1; background: transparent; color: #aaa;
  padding: 12px; border: 1px solid #333; border-radius: 6px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  gap: 6px; font-weight: 700; font-size: 0.8rem; transition: 0.2s;
}

.nav-prev:hover { border-color: var(--aki-danger); color: var(--aki-danger); }

.nav-next {
  flex: 1; background: var(--aki-danger); color: white;
  padding: 12px; border: none; border-radius: 6px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  gap: 6px; font-weight: 700; font-size: 0.8rem; box-shadow: 0 4px 15px rgba(255, 42, 109, 0.2);
}

.predict-container.desktop-collapsed .nav-next span,
.predict-container.desktop-collapsed .nav-prev span { display: none; }

/* =================================================================
   2. MAIN VIEW & HEADER
================================================================= */
.main-view {
  flex: 1; display: flex; flex-direction: column;
  position: relative; overflow-y: auto; overflow-x: hidden; width: 100%;
}

.top-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 15px 20px; border-bottom: 1px solid var(--border-glass);
  background: rgba(5, 5, 5, 0.8); z-index: 50;
  flex-wrap: wrap; gap: 10px;
}

.menu-toggle {
  background: #0d1117;
  border: 1px solid #2a2a2a;
  cursor: pointer;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 5px;
  transition: all 0.2s ease;
  flex-shrink: 0;
}
.menu-toggle:hover { background: #161b22; border-color: #444; }
.hamburger-line {
  display: block;
  width: 18px;
  height: 2px;
  background: #ffffff;
  border-radius: 2px;
}

.header-center { flex: 1; display: flex; justify-content: center; overflow: hidden; }

.pipeline-scroll { width: 100%; overflow-x: auto; display: flex; justify-content: center; }

.pipeline {
  display: flex; gap: 4px; background: #0a0a0a;
  padding: 4px; border-radius: 50px; border: 1px solid #222;
  white-space: nowrap;
}

.step {
  padding: 6px 16px; border-radius: 40px; font-size: 0.7rem;
  font-weight: 600; color: #555;
}

.step.active { background: #1f1f1f; color: var(--aki-primary); border: 1px solid #333; }

.header-right { display: flex; align-items: center; gap: 10px; }

.top-nav-btn {
  background: transparent; border: 1px solid var(--border-glass);
  color: #aaa; padding: 6px 14px; border-radius: 20px;
  cursor: pointer; display: flex; align-items: center; gap: 6px;
  font-size: 0.8rem; transition: 0.2s;
}

.top-nav-btn:hover { color: white; border-color: #666; }

.user-avatar { font-size: 2rem; color: #444; margin-left: 5px; }

/* =================================================================
   3. CONTENT GRID
================================================================= */
.content-grid {
  flex-shrink: 0; padding: 20px;
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 20px; overflow-x: hidden;
}

/* ─── Dataset Info Section ─────────────────────────────────────── */
.dataset-info-section {
  padding: 0 20px 20px;
  flex-shrink: 0;
}

.dataset-info-panel {
  min-height: unset !important;
  max-height: 380px;
}

.sub-tabs {
  display: flex;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid var(--border-glass);
  overflow-x: auto;
}

.tab {
  flex: 1; text-align: center; padding: 12px 0;
  font-size: 0.75rem; font-weight: 700; text-transform: uppercase;
  color: #666; cursor: pointer; white-space: nowrap; min-width: 80px;
  transition: 0.2s;
}

.tab.active {
  color: var(--aki-primary);
  border-bottom: 2px solid var(--aki-primary);
  background: linear-gradient(to top, rgba(0, 240, 255, 0.05), transparent);
}

.tab-content-panel {
  flex: 1;
  overflow: auto;
  display: flex;
  flex-direction: column;
  max-height: 300px;
}

.info-summary-row {
  padding: 10px 16px;
  color: var(--aki-primary);
  font-size: 0.85rem;
  border-bottom: 1px solid var(--border-glass);
  flex-shrink: 0;
}

.empty-info {
  padding: 20px;
  text-align: center;
  color: #555;
  font-size: 0.85rem;
}

.table-wrap {
  flex: 1;
  overflow: auto;
}

.info-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.78rem;
  white-space: nowrap;
}

.info-table thead th {
  position: sticky; top: 0;
  background: #141414; color: #888;
  text-align: left; padding: 10px 14px;
  border-bottom: 1px solid #333;
  font-weight: 700; text-transform: uppercase; font-size: 0.7rem; letter-spacing: 0.5px;
  z-index: 5;
}

.info-table tbody td {
  padding: 9px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.03);
  color: #ccc;
}

.info-table tbody tr:hover td {
  background: rgba(0,240,255,0.03);
}

.type-badge {
  background: rgba(0, 240, 255, 0.1);
  color: var(--aki-primary);
  padding: 3px 8px;
  border-radius: 4px;
  font-size: 0.75rem;
  font-weight: 600;
}

.sample-vals {
  color: #888;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Light theme overrides for info panel */
.predict-container.light-theme .sub-tabs {
  background: #f5f1ea;
  border-bottom: 1px solid #e8e3da;
}

.predict-container.light-theme .tab {
  color: #a09080;
  font-family: 'Georgia', serif;
}

.predict-container.light-theme .tab.active {
  color: #2c2825;
  border-bottom-color: #2c2825;
  background: linear-gradient(to top, rgba(20, 17, 15,0.05), transparent);
}

.predict-container.light-theme .info-summary-row {
  color: #2c2825;
  border-bottom-color: #e8e3da;
}

.predict-container.light-theme .info-table thead th {
  background: #f0ece4;
  color: #2c2825;
  border-bottom-color: #d8d0c0;
}

.predict-container.light-theme .info-table tbody td {
  color: #2c2825;
  border-bottom-color: #ede8de;
}

.predict-container.light-theme .info-table tbody tr:hover td {
  background: #f3ede3;
}

.predict-container.light-theme .type-badge {
  background: rgba(20, 17, 15,0.1);
  color: #2c2825;
}

.predict-container.light-theme .sample-vals {
  color: #6a7a8a;
}

.predict-container.light-theme .dataset-info-panel {
  background: #ffffff;
  border: 1px solid #d8d0c0;
  box-shadow: 0 2px 16px rgba(0,0,0,0.06);
}

.predict-container.light-theme .table-wrap::-webkit-scrollbar-track { background: #f0ece4; }
.predict-container.light-theme .table-wrap::-webkit-scrollbar-thumb { background: #c8c0b0; }
.predict-container.light-theme .table-wrap::-webkit-scrollbar-thumb:hover { background: #2c2825; }


.glass-panel {
  background: rgba(15, 15, 17, 0.6);
  border: 1px solid var(--border-glass);
  border-radius: 12px;
  display: flex; flex-direction: column;
  overflow: hidden; min-height: 400px;
}

.panel-head {
  padding: 12px 18px; border-bottom: 1px solid var(--border-glass);
  display: flex; justify-content: space-between; align-items: center;
}

.panel-label { font-size: 1rem; font-weight: 700; color: #ddd; }

.result-header {
  display: flex; justify-content: space-between; align-items: center; width: 100%;
}

.predict-btn-top {
  padding: 8px 16px; background: #ff2a6d;
  color: white; border: none; border-radius: 6px;
  cursor: pointer; font-weight: 700; font-size: 0.8rem;
  transition: 0.2s;
}

.predict-btn-top:hover { background: #ff1a5d; }

.features-grid {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 15px; padding: 20px; border-bottom: 1px solid var(--border-glass);
}

.feature-input {
  display: flex; flex-direction: column; gap: 6px;
}

.feature-label {
  font-size: 0.75rem; color: #888; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.5px;
}

.upload-section {
  padding: 20px; border-bottom: 1px solid var(--border-glass);
}

.upload-label {
  display: block; font-size: 0.85rem; color: #aaa; font-weight: 700; margin-bottom: 8px;
}

.upload-info {
  display: inline-block; margin-left: 8px; cursor: help;
}

.upload-info ion-icon {
  font-size: 1rem; color: #666;
}

.upload-area {
  border: 1px dashed #333; border-radius: 8px;
  padding: 30px 20px; text-align: center;
  margin: 15px 0; transition: all 0.2s;
  background: rgba(0, 0, 0, 0.2);
}

.upload-area:hover {
  border-color: var(--aki-primary);
  background: rgba(0, 240, 255, 0.05);
}

.drag-text {
  font-weight: 600; color: #ddd; margin-bottom: 6px;
}

.file-limit {
  font-size: 0.75rem; color: #888; margin-bottom: 15px;
}

.browse-btn {
  padding: 8px 16px; background: transparent;
  border: 1px solid #333; color: #aaa;
  border-radius: 6px; cursor: pointer; font-size: 0.8rem;
  transition: 0.2s;
}

.browse-btn:hover {
  border-color: #555; color: white;
}

/* Prediction Result Panel Enhancements */
.prediction-result-panel {
  display: flex;
  flex-direction: column;
}

.model-pill {
  background: rgba(0, 240, 255, 0.1);
  color: var(--aki-primary);
  border: 1px solid rgba(0, 240, 255, 0.25);
  padding: 3px 10px;
  border-radius: 12px;
  font-size: 0.75rem;
  font-weight: 600;
}

.status-pill.ready {
  background: rgba(0, 255, 136, 0.1);
  color: #00ff88;
  border: 1px solid rgba(0, 255, 136, 0.3);
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 0.72rem;
  font-weight: 600;
}

.result-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 14px;
  overflow-y: auto;
}

.result-content-wrap {
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
}

.prediction-hero-card {
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.08), rgba(112, 0, 255, 0.04));
  border: 1px solid rgba(0, 240, 255, 0.25);
  border-radius: 14px;
  padding: 18px 20px;
  text-align: center;
  box-shadow: 0 0 25px rgba(0, 240, 255, 0.08);
}

.hero-target-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: #888;
  font-weight: 700;
  margin-bottom: 4px;
}

.hero-value {
  font-size: 2.6rem;
  font-weight: 800;
  color: var(--aki-primary);
  text-shadow: 0 0 25px rgba(0, 240, 255, 0.35);
  margin-bottom: 6px;
  line-height: 1.1;
  word-break: break-word;
}

.hero-meta-row {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.confidence-badge {
  background: rgba(0, 255, 136, 0.15);
  color: #00ff88;
  border: 1px solid rgba(0, 255, 136, 0.3);
  padding: 3px 12px;
  border-radius: 20px;
  font-size: 0.78rem;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
}

.range-badge {
  background: rgba(255, 183, 0, 0.12);
  color: #ffb700;
  border: 1px solid rgba(255, 183, 0, 0.3);
  padding: 3px 12px;
  border-radius: 20px;
  font-size: 0.78rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
}

.type-pill {
  background: rgba(255, 255, 255, 0.05);
  color: #aaa;
  border: 1px solid var(--border-glass);
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 0.75rem;
  font-weight: 600;
}

.info-stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid var(--border-glass);
  border-radius: 10px;
  padding: 10px 12px;
  text-align: left;
}

.stat-title {
  font-size: 0.7rem;
  color: #777;
  font-weight: 600;
  text-transform: uppercase;
  margin-bottom: 2px;
}

.stat-val {
  font-size: 0.92rem;
  font-weight: 700;
  color: #eee;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.result-sub-tabs {
  display: flex;
  gap: 8px;
  border-bottom: 1px solid var(--border-glass);
  padding-bottom: 8px;
  flex-wrap: wrap;
}

.res-tab {
  font-size: 0.8rem;
  font-weight: 600;
  color: #888;
  cursor: pointer;
  padding: 5px 12px;
  border-radius: 6px;
  transition: all 0.2s;
  display: inline-flex;
  align-items: center;
}

.res-tab:hover {
  color: #ccc;
}

.res-tab.active {
  color: var(--aki-primary);
  background: rgba(0, 240, 255, 0.1);
  border: 1px solid rgba(0, 240, 255, 0.2);
}

.plot-area-wrapper {
  min-height: 220px;
  width: 100%;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.01);
  border: 1px solid var(--border-glass);
  overflow: hidden;
  padding: 4px;
}

.prediction-chart-canvas {
  width: 100%;
  min-height: 200px;
}

.inputs-chips-wrapper {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 220px;
  overflow-y: auto;
  padding: 10px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.01);
  border: 1px solid var(--border-glass);
}

.input-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-glass);
  border-radius: 6px;
  padding: 5px 10px;
  font-size: 0.78rem;
}

.input-chip-name {
  color: #888;
  font-weight: 600;
}

.input-chip-val {
  color: var(--aki-primary);
  font-weight: 700;
}

/* Pre-predict Empty State */
.pre-predict-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 30px 20px;
  text-align: center;
  width: 100%;
}

.pre-icon-wrap {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: rgba(0, 240, 255, 0.06);
  border: 1px solid rgba(0, 240, 255, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  color: var(--aki-primary);
  box-shadow: 0 0 20px rgba(0, 240, 255, 0.1);
}

.pre-title {
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
  margin-bottom: 4px;
}

.pre-desc {
  font-size: 0.82rem;
  color: #888;
  max-width: 380px;
  line-height: 1.5;
  margin: 0 auto;
}

.pre-summary-chips {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 8px;
}

.pre-chip {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--border-glass);
  border-radius: 20px;
  padding: 4px 12px;
  font-size: 0.75rem;
  color: #aaa;
}

.pre-chip strong {
  color: var(--aki-primary);
}

/* Light Theme support for Prediction Result */
.predict-container.light-theme .prediction-hero-card {
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.06), rgba(255, 255, 255, 0.8));
  border-color: rgba(0, 240, 255, 0.35);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
}

.predict-container.light-theme .hero-value {
  color: #2c2825;
  text-shadow: none;
}

.predict-container.light-theme .pre-title {
  color: #2c2825;
}

.predict-container.light-theme .stat-card {
  background: rgba(0, 0, 0, 0.02);
}

.predict-container.light-theme .stat-val {
  color: #2c2825;
}

.predict-container.light-theme .type-pill {
  background: rgba(0, 0, 0, 0.04);
  color: #555;
}

.predict-container.light-theme .pre-chip {
  background: rgba(0, 0, 0, 0.03);
  color: #4f4842;
}

.predict-container.light-theme .input-chip {
  background: rgba(0, 0, 0, 0.03);
}

.predict-container.light-theme .input-chip-val {
  color: #2c2825;
}

/* Modal */
.modal-backdrop {
  position: fixed; top: 0; left: 0;
  width: 100vw; height: 100vh; height: 100dvh;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(5px);
  z-index: 2000; display: flex;
  align-items: center; justify-content: center;
}

.modal-window {
  width: 700px; background: #0b0c10;
  border: 1px solid var(--border-glass); border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
  display: flex; flex-direction: column; overflow: hidden;
  max-height: 90vh; overflow-y: auto;
}

.modal-header {
  padding: 15px 20px; background: rgba(255, 255, 255, 0.03);
  border-bottom: 1px solid var(--border-glass);
  display: flex; justify-content: space-between; align-items: center;
}

.modal-title { font-weight: 700; color: #fff; font-size: 1rem; letter-spacing: 0.5px; }

.close-btn {
  background: none; border: none; color: #888;
  cursor: pointer; font-size: 1.2rem; transition: 0.2s;
}

.close-btn:hover { color: var(--aki-danger); }

.modal-body { padding: 25px; }

.modal-filters {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 15px; margin-bottom: 20px;
}

.filter-group {
  display: flex; flex-direction: column; gap: 6px;
}

.filter-group label {
  font-size: 0.75rem; color: #888; font-weight: 700;
  text-transform: uppercase;
}

.deployment-info {
  background: rgba(0, 200, 240, 0.1);
  border: 1px solid rgba(0, 240, 255, 0.2);
  border-radius: 6px;
  padding: 12px;
  margin: 15px 0; font-size: 0.85rem; color: #aaa;
}

.highlight {
  color: var(--aki-primary); font-weight: 700;
}

.modal-exit-btn {
  background: #dc2626 !important;
  color: #ffffff !important;
  border: 1px solid #dc2626 !important;
  border-radius: 6px !important;
  padding: 6px 16px !important;
  font-weight: 600 !important;
  font-size: 13px !important;
  cursor: pointer !important;
  transition: none !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
}

.modal-exit-btn:hover {
  background: #dc2626 !important;
  color: #ffffff !important;
  border-color: #dc2626 !important;
}

.metrics-table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--border-glass);
  border-radius: 8px;
  margin: 15px 0;
  max-height: 280px;
  overflow-y: auto;
}

.metrics-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
  min-width: 600px;
}

.metrics-table th {
  background: #141414;
  color: #888;
  font-weight: 600;
  padding: 10px 14px;
  text-align: left;
  border-bottom: 1px solid #333;
  position: sticky;
  top: 0;
  z-index: 2;
}

.metrics-table td {
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  color: #ccc;
  transition: background 0.15s ease;
}

.metrics-table tr:hover td {
  background: rgba(0, 240, 255, 0.06);
}

.metrics-table tr.highlighted td {
  background: rgba(0, 240, 255, 0.12);
  color: #00f0ff;
  font-weight: 600;
}

.btn-sidebar-deploy {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 10px 14px;
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.15), rgba(0, 240, 255, 0.05));
  border: 1px solid rgba(0, 240, 255, 0.3);
  border-radius: 8px;
  color: var(--aki-primary);
  font-weight: 600;
  font-size: 0.82rem;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-top: 10px;
}

.btn-sidebar-deploy:hover {
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.25), rgba(0, 240, 255, 0.1));
  box-shadow: 0 0 15px rgba(0, 240, 255, 0.2);
}

.deploy-action-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  background: rgba(0, 240, 255, 0.1);
  border: 1px solid rgba(0, 240, 255, 0.3);
  border-radius: 20px;
  color: var(--aki-primary);
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}

.deploy-action-pill:hover {
  background: rgba(0, 240, 255, 0.2);
  border-color: var(--aki-primary);
}

.no-features-banner {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 30px 20px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px dashed var(--border-glass);
  border-radius: 10px;
  text-align: center;
}

.no-features-banner .banner-icon {
  font-size: 2.2rem;
  color: var(--aki-primary);
}

.no-features-banner .banner-text h4 {
  font-size: 0.95rem;
  color: #fff;
  margin-bottom: 4px;
}

.no-features-banner .banner-text p {
  font-size: 0.8rem;
  color: #888;
  max-width: 360px;
}

.banner-deploy-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 18px;
  background: var(--aki-primary);
  color: #000;
  border: none;
  border-radius: 6px;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
  transition: 0.2s;
}

.banner-deploy-btn:hover {
  opacity: 0.9;
  transform: translateY(-1px);
}

.modal-actions {
  display: flex; flex-direction: column; gap: 10px; margin-top: 20px;
}

.deploy-btn {
  padding: 12px; background: #ff2a6d;
  color: white; border: none; border-radius: 6px;
  cursor: pointer; font-weight: 700; font-size: 0.9rem;
  transition: 0.2s;
}

.deploy-btn:hover { background: #ff1a5d; }
.deploy-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.continue-btn {
  padding: 12px; background: transparent;
  border: 1px solid #333; color: #aaa;
  border-radius: 6px; cursor: pointer; font-weight: 700; font-size: 0.9rem;
  transition: 0.2s;
}

.continue-btn:hover {
  border-color: #555; color: white;
}

/* Light Theme overrides for Predict and Modal */
.predict-container.light-theme .metrics-table-wrap {
  border-color: #d8d0c0;
}

.predict-container.light-theme .metrics-table th {
  background: #f0ece4;
  color: #2c2825;
  border-bottom: 1px solid #d8d0c0;
}

.predict-container.light-theme .metrics-table td {
  border-bottom: 1px solid #e8e3da;
  color: #2c2825;
}

.predict-container.light-theme .metrics-table tr:hover td {
  background: rgba(20, 17, 15, 0.05);
}

.predict-container.light-theme .metrics-table tr.highlighted td {
  background: rgba(20, 17, 15, 0.12);
  color: #2c2825;
  font-weight: 700;
}

.predict-container.light-theme .btn-sidebar-deploy {
  background: rgba(20, 17, 15, 0.08);
  border-color: rgba(20, 17, 15, 0.25);
  color: #2c2825;
}

.predict-container.light-theme .deploy-action-pill {
  background: rgba(20, 17, 15, 0.08);
  border-color: rgba(20, 17, 15, 0.25);
  color: #2c2825;
}

.predict-container.light-theme .no-features-banner {
  background: rgba(0, 0, 0, 0.02);
  border-color: #d8d0c0;
}

.predict-container.light-theme .no-features-banner .banner-text h4 {
  color: #2c2825;
}

.predict-container.light-theme .banner-deploy-btn {
  background: #2c2825;
  color: #fff;
}

.predict-container.light-theme .modal-window {
  background: #ffffff;
  border-color: #d8d0c0;
}

.predict-container.light-theme .modal-header {
  background: #faf7f1;
  border-color: #e2ddd4;
}

.predict-container.light-theme .modal-title {
  color: #2c2825;
}

.predict-container.light-theme .modal-exit-btn {
  background: #dc2626 !important;
  color: #ffffff !important;
}

/* Animations */
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* Responsive */
@media screen and (max-width: 1024px) {
  .content-grid { grid-template-columns: 1fr; padding: 15px; }
  .header-center { order: 3; width: 100%; margin-top: 10px; justify-content: flex-start; }
  .pipeline-scroll { justify-content: flex-start; padding-bottom: 5px; }
  .top-header { padding: 10px 15px; }
  .features-grid { grid-template-columns: 1fr; }
  .modal-window { width: 90vw; }
  .modal-filters { grid-template-columns: 1fr; }
}

@media screen and (max-width: 480px) {
  .logo-text { display: block; font-size: 0.8rem; }
  .icon-only-mobile .desktop-text { display: none; }
  .top-nav-btn { padding: 8px; border-radius: 50%; }
  .pipeline { width: 100%; justify-content: space-between; }
  .glass-panel { min-height: 300px; }
  .sidebar-footer { flex-direction: column; }
}

/* ─── Regression Diagnostics Section ───────────────────────────── */
.regression-diagnostics-section {
  padding: 0 30px 20px 30px;
  animation: fadeIn 0.4s ease-out;
}

.regression-panel {
  background: rgba(13, 17, 28, 0.7);
  border: 1px solid rgba(0, 240, 255, 0.18);
  border-radius: 16px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(14px);
  padding: 24px;
}

.section-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.section-icon {
  font-size: 1.5rem;
  color: var(--aki-primary);
  background: rgba(0, 240, 255, 0.1);
  padding: 8px;
  border-radius: 10px;
  border: 1px solid rgba(0, 240, 255, 0.25);
}

.section-sub-text {
  display: block;
  font-size: 0.78rem;
  color: #8892b0;
  margin-top: 2px;
}

.section-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.model-tag-pill {
  display: inline-flex;
  align-items: center;
  font-size: 0.78rem;
  font-weight: 600;
  padding: 5px 12px;
  border-radius: 20px;
  background: rgba(0, 255, 136, 0.08);
  border: 1px solid rgba(0, 255, 136, 0.25);
  color: #00ff88;
}

.stats-refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 240, 255, 0.08);
  border: 1px solid rgba(0, 240, 255, 0.25);
  color: var(--aki-primary);
  padding: 6px 14px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.stats-refresh-btn:hover:not(:disabled) {
  background: rgba(0, 240, 255, 0.18);
  border-color: var(--aki-primary);
  box-shadow: 0 0 15px rgba(0, 240, 255, 0.25);
}

.stats-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.spin-anim {
  animation: spin 1s linear infinite;
}

.regression-grid {
  display: grid;
  grid-template-columns: 1fr 1.3fr;
  gap: 22px;
  margin-top: 20px;
}

.diagnostics-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 14px;
  padding: 20px;
  display: flex;
  flex-direction: column;
}

.card-inner-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.card-title-group {
  display: flex;
  align-items: center;
  gap: 10px;
}

.card-header-icon {
  font-size: 1.3rem;
  color: var(--aki-primary);
}

.card-heading {
  font-size: 0.95rem;
  font-weight: 700;
  color: #f1f5f9;
  letter-spacing: 0.02em;
}

.card-subheading {
  font-size: 0.75rem;
  color: #94a3b8;
  margin-top: 2px;
}

.card-badge {
  font-size: 0.72rem;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: #94a3b8;
}

.card-badge.live-indicator {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--aki-primary);
  background: rgba(0, 240, 255, 0.08);
  border-color: rgba(0, 240, 255, 0.25);
}

.live-indicator .dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--aki-primary);
  box-shadow: 0 0 8px var(--aki-primary);
}

/* Prediction Statistics Table */
.prediction-stats-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.86rem;
}

.prediction-stats-table thead th {
  text-align: left;
  padding: 8px 12px;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.prediction-stats-table tbody tr {
  border-bottom: 1px solid rgba(255, 255, 255, 0.04);
  transition: background 0.15s ease;
}

.prediction-stats-table tbody tr:hover {
  background: rgba(255, 255, 255, 0.03);
}

.metric-name-cell {
  padding: 11px 12px;
}

.metric-primary-name {
  font-weight: 600;
  color: #e2e8f0;
}

.metric-desc {
  font-size: 0.73rem;
  color: #64748b;
  margin-top: 2px;
}

.metric-val-cell {
  padding: 11px 12px;
  text-align: right;
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.92rem;
  color: #f8fafc;
}

.highlight-cyan-row {
  background: rgba(0, 240, 255, 0.03);
}

.highlight-magenta-row {
  background: rgba(255, 42, 109, 0.03);
}

.accent-cyan {
  color: var(--aki-primary) !important;
}

.accent-cyan-val {
  color: var(--aki-primary) !important;
  text-shadow: 0 0 12px rgba(0, 240, 255, 0.4);
}

.accent-magenta {
  color: #ff2a6d !important;
}

.accent-magenta-val {
  color: #ff2a6d !important;
  text-shadow: 0 0 12px rgba(255, 42, 109, 0.4);
}

/* Insights row below table */
.stats-insights-row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
}

.insight-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 0.75rem;
}

.insight-label {
  color: #94a3b8;
}

.insight-value {
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  color: #e2e8f0;
}

.insight-value.highlight {
  color: var(--aki-primary);
}

.insight-value.pos-bias {
  color: #ffb700;
}

.insight-value.neg-bias {
  color: #38bdf8;
}

/* Diag Selectors in Section Header */
.diag-selectors-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.diag-select-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.diag-select-label {
  font-size: 0.78rem;
  color: #94a3b8;
  font-weight: 600;
}

.custom-select-wrapper.compact-select {
  position: relative;
  width: 140px;
}

.custom-select-wrapper.compact-select .f-input {
  padding: 5px 26px 5px 10px;
  font-size: 0.78rem;
  height: 30px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #00f0ff;
  font-weight: 600;
  cursor: pointer;
}

.custom-select-wrapper.compact-select .select-icon {
  font-size: 0.8rem;
  right: 8px;
  color: #94a3b8;
}

/* Header Plot Actions & Download Button */
.header-plot-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.plot-download-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 8px;
  font-size: 0.76rem;
  font-weight: 600;
  background: rgba(0, 240, 255, 0.08);
  border: 1px solid rgba(0, 240, 255, 0.3);
  color: #00f0ff;
  cursor: pointer;
  transition: all 0.2s ease;
}

.plot-download-btn:hover {
  background: rgba(0, 240, 255, 0.18);
  border-color: #00f0ff;
  box-shadow: 0 0 12px rgba(0, 240, 255, 0.35);
  transform: translateY(-1px);
}

.plot-download-btn ion-icon {
  font-size: 0.95rem;
}

/* Actual vs Predicted Plot Area */
.actual-vs-pred-plot-area {
  flex: 1;
  min-height: 350px;
  position: relative;
}

.actual-vs-pred-canvas {
  width: 100%;
  height: 350px;
}

.plot-legend-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 10px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 0.75rem;
  color: #94a3b8;
}

.legend-items-group {
  display: flex;
  align-items: center;
  gap: 16px;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.legend-swatch {
  display: inline-block;
}

.legend-swatch.cyan-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #00f0ff;
  box-shadow: 0 0 6px #00f0ff;
}

.legend-swatch.magenta-dash {
  width: 16px;
  height: 3px;
  background: #ff2a6d;
  border-radius: 2px;
}

.plot-chips-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.plot-stat-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-size: 0.72rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.plot-stat-chip .chip-k {
  color: #64748b;
  font-weight: 600;
}

.plot-stat-chip .chip-v {
  color: #f1f5f9;
  font-weight: 700;
}

.plot-stat-chip .chip-v.highlight {
  color: #00f0ff;
}

/* Light Theme Overrides */
.predict-container.light-theme .regression-diagnostics-section {
  color: #2c2825;
}

.predict-container.light-theme .regression-panel {
  background: #ffffff;
  border-color: #d8d0c0;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
}

.predict-container.light-theme .section-icon {
  background: rgba(20, 17, 15, 0.1);
  border-color: rgba(20, 17, 15, 0.25);
  color: #2c2825;
}

.predict-container.light-theme .section-sub-text {
  color: #6b635c;
}

.predict-container.light-theme .stats-refresh-btn {
  background: rgba(20, 17, 15, 0.08);
  border-color: rgba(20, 17, 15, 0.3);
  color: #2c2825;
}

.predict-container.light-theme .stats-refresh-btn:hover:not(:disabled) {
  background: rgba(20, 17, 15, 0.15);
  box-shadow: 0 0 10px rgba(20, 17, 15, 0.2);
}

.predict-container.light-theme .diagnostics-card {
  background: #faf7f1;
  border-color: #e2ddd4;
}

.predict-container.light-theme .card-inner-header {
  border-color: #e2ddd4;
}

.predict-container.light-theme .card-heading {
  color: #2c2825;
}

.predict-container.light-theme .card-subheading {
  color: #6b635c;
}

.predict-container.light-theme .card-badge {
  background: #e2ddd4;
  border-color: #d3cdc1;
  color: #4f4842;
}

.predict-container.light-theme .card-badge.live-indicator {
  background: rgba(20, 17, 15, 0.1);
  border-color: rgba(20, 17, 15, 0.25);
  color: #2c2825;
}

.predict-container.light-theme .live-indicator .dot {
  background: #2c2825;
  box-shadow: 0 0 6px #2c2825;
}

.predict-container.light-theme .prediction-stats-table thead th {
  color: #6b635c;
  border-color: #e2ddd4;
}

.predict-container.light-theme .prediction-stats-table tbody tr {
  border-color: #e2ddd4;
}

.predict-container.light-theme .prediction-stats-table tbody tr:hover {
  background: #f1ece3;
}

.predict-container.light-theme .metric-primary-name {
  color: #2c2825;
}

.predict-container.light-theme .metric-desc {
  color: #6b635c;
}

.predict-container.light-theme .metric-val-cell {
  color: #14110f;
}

.predict-container.light-theme .accent-cyan,
.predict-container.light-theme .accent-cyan-val {
  color: #2c2825 !important;
  text-shadow: none;
}

.predict-container.light-theme .accent-magenta,
.predict-container.light-theme .accent-magenta-val {
  color: #e11d48 !important;
  text-shadow: none;
}

.predict-container.light-theme .stats-insights-row,
.predict-container.light-theme .plot-legend-bar {
  border-color: #e2ddd4;
}

.predict-container.light-theme .insight-badge {
  background: #ffffff;
  border-color: #e2ddd4;
}

.predict-container.light-theme .insight-label {
  color: #6b635c;
}

.predict-container.light-theme .insight-value {
  color: #2c2825;
}

.predict-container.light-theme .insight-value.highlight {
  color: #2c2825;
}

.predict-container.light-theme .diag-select-label {
  color: #6b635c;
}

.predict-container.light-theme .custom-select-wrapper.compact-select .f-input {
  background: #ffffff;
  border-color: #d3cdc1;
  color: #2c2825;
}

.predict-container.light-theme .plot-download-btn {
  background: rgba(20, 17, 15, 0.08);
  border-color: rgba(20, 17, 15, 0.3);
  color: #2c2825;
}

.predict-container.light-theme .plot-download-btn:hover {
  background: rgba(20, 17, 15, 0.16);
  border-color: #2c2825;
  box-shadow: 0 0 10px rgba(20, 17, 15, 0.25);
}

.predict-container.light-theme .plot-stat-chip {
  background: #ffffff;
  border-color: #d3cdc1;
}

.predict-container.light-theme .plot-stat-chip .chip-k {
  color: #6b635c;
}

.predict-container.light-theme .plot-stat-chip .chip-v {
  color: #2c2825;
}

.predict-container.light-theme .plot-stat-chip .chip-v.highlight {
  color: #2c2825;
}

@media screen and (max-width: 1024px) {
  .regression-grid {
    grid-template-columns: 1fr;
  }
  .regression-diagnostics-section {
    padding: 0 15px 15px 15px;
  }
}

::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: #0a0a0a; }
::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: #555; }
</style>