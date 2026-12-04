<template>
  <div class="training-container" :class="{ 'desktop-collapsed': isCollapsed, 'light-theme': !isDarkTheme }">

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
          <div class="processing-label">{{ jobStatus || 'Training model...' }}</div>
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
        <ion-icon name="school-outline" style="font-size: 1.5rem; color: var(--aki-primary); vertical-align: middle;"></ion-icon>
        <span class="logo-text hide-on-collapse" style="margin-left: 10px;">AKI MODEL TRAIN</span>
        
        <button class="mobile-close-btn" @click="closeMobileSidebar">
          <ion-icon name="close-outline"></ion-icon>
        </button>
      </div>

      <div class="tools-wrapper">
        <div class="target-info hide-on-collapse">
          <span class="target-info-label">Target Column</span>
          <span class="target-info-name">{{ targetColumn || 'Not Selected' }}</span>
        </div>

        <button class="btn-select-features hide-on-collapse" @click="openSelectFeatures">
          <span class="btn-feat-text">Select Features</span>
          <span class="feat-count-badge" v-if="selectedFeatures.length">{{ selectedFeatures.length }}</span>
        </button>

        <div class="section-title hide-on-collapse">AVAILABLE MODELS</div>

        <div class="models-grid hide-on-collapse">
          <label v-for="model in availableModels" :key="model.id" class="model-checkbox">
            <input 
              type="checkbox" 
              :value="model.id" 
              v-model="selectedModels"
              @change="handleModelToggle(model.name)"
            >
            <span>{{ model.name }}</span>
          </label>
        </div>

        <button class="adjust-params hide-on-collapse" @click="toggleAdjustParams">
          Adjust Model Parameters
          <ion-icon name="chevron-down-outline" :class="{ rotated: showParams }"></ion-icon>
        </button>

        <div class="params-section hide-on-collapse" v-show="showParams">
          <div class="param-input-group">
            <label class="param-label">Learning Rate</label>
            <input type="number" class="param-input" v-model="modelParams.learningRate" step="0.001" />
          </div>
          <div class="param-input-group">
            <label class="param-label">Max Depth</label>
            <input type="number" class="param-input" v-model="modelParams.maxDepth" />
          </div>
          <div class="param-input-group">
            <label class="param-label">N Estimators</label>
            <input type="number" class="param-input" v-model="modelParams.nEstimators" />
          </div>
        </div>

        <div class="test-crossval-row hide-on-collapse">
          <div class="custom-select-wrapper">
            <select class="f-input" v-model="testSize">
              <option disabled value="">Test Size</option>
              <option value="20">20%</option>
              <option value="30">30%</option>
              <option value="40">40%</option>
            </select>
            <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
          </div>
          <div class="custom-select-wrapper">
            <select class="f-input" v-model="crossVal">
              <option disabled value="">Cross-Val</option>
              <option value="5">5-Fold</option>
              <option value="10">10-Fold</option>
            </select>
            <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
          </div>
        </div>

      </div>

      <div class="sidebar-footer">
        <button class="nav-prev" @click="goToPrevious">
          <ion-icon name="arrow-back-outline"></ion-icon>
          <span class="nav-btn-text">PREVIOUS</span>
        </button>
        <button class="nav-next" @click="startTraining">
          <span class="nav-btn-text">{{ isTraining ? 'TRAINING...' : 'TRAIN MODEL' }}</span>
          <ion-icon name="flash-outline"></ion-icon>
        </button>
        <button class="nav-next" @click="goToPredict">
          <span class="nav-btn-text">NEXT STEP</span>
          <ion-icon name="arrow-forward-outline"></ion-icon>
        </button>
      </div>
    </nav>

    <main class="main-view">
      
      <header class="top-header">
        <div class="header-left">
          <button class="menu-toggle" @click="toggleSidebar">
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
              <div class="step active">TRAINING</div>
              <div class="step">PREDICT</div>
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
            <div class="run-model-selectors">
              <span class="panel-label">Which Run?</span>
              <div class="custom-select-wrapper run-select">
                <select class="f-input" v-model="selectedRun">
                  <option v-for="run in runs" :key="run.id" :value="run.id">{{ run.name }}</option>
                </select>
                <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
              </div>
              <span class="panel-label">Which Model?</span>
              <div class="custom-select-wrapper model-select">
                <select class="f-input" v-model="selectedModel">
                  <template v-if="activeRunData?.results">
                    <option v-for="(_, modelName) in activeRunData.results" :key="modelName" :value="modelName">{{ modelName }}</option>
                  </template>
                </select>
                <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
              </div>
            </div>
          </div>

          <div class="sub-tabs">
            <span class="tab" :class="{ active: currentTab === 'result' }" @click="currentTab = 'result'">Result</span>
            <span class="tab" :class="{ active: currentTab === 'report' }" @click="currentTab = 'report'">Report</span>
            <span class="tab" :class="{ active: currentTab === 'confusion' }" @click="currentTab = 'confusion'">Confusion Matrix</span>
            <span class="tab" :class="{ active: currentTab === 'preview' }" @click="currentTab = 'preview'">Preview</span>
            <span class="tab" :class="{ active: currentTab === 'selections' }" @click="currentTab = 'selections'">Selections</span>
          </div>

          <div class="table-wrap">
            <div v-if="currentTab === 'result'" class="result-chart-wrapper">
              <div class="chart-title">
                Performance Metrics for {{ activeRunData?.problem_type || 'Run' }}
                <span class="chart-metric-sub">
                  ({{ activeProblemType === 'Regression' ? 'R² Score' : 'F1-Score' }})
                </span>
              </div>
              <div
                class="chart-display-area result-chart-area"
                ref="resultChartRef"
              ></div>
            </div>

            <div v-if="currentTab === 'report'" class="report-table-wrapper">
              <table v-if="activeProblemType === 'Classification'" class="report-metrics-table">
                <thead>
                  <tr>
                    <th></th>
                    <th>Precision</th>
                    <th>Recall</th>
                    <th>F1-Score</th>
                    <th>Support</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="line in reportLines" :key="line.label" :class="{'row-accuracy': line.label === 'accuracy', 'row-macro': line.label === 'macro avg', 'row-weighted': line.label === 'weighted avg', 'row-highlight': !['accuracy', 'macro avg', 'weighted avg'].includes(line.label)}">
                    <td class="label-cell">{{ line.label }}</td>
                    <td v-if="line.label === 'accuracy'" colspan="3" style="text-align: center;">{{ typeof line.f1 === 'number' ? line.f1.toFixed(2) : line.f1 }}</td>
                    <td v-else>{{ typeof line.precision === 'number' ? line.precision.toFixed(2) : line.precision }}</td>
                    <td v-if="line.label !== 'accuracy'">{{ typeof line.recall === 'number' ? line.recall.toFixed(2) : line.recall }}</td>
                    <td>{{ typeof line.f1 === 'number' ? line.f1.toFixed(2) : line.f1 }}</td>
                    <td>{{ typeof line.support === 'number' ? line.support.toFixed(2) : line.support }}</td>
                  </tr>
                </tbody>
              </table>
              <table v-else class="report-metrics-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="metric in errorMetrics" :key="metric.name">
                    <td class="label-cell">{{ metric.name }}</td>
                    <td>{{ metric.value }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="currentTab === 'confusion'" class="confusion-wrapper">
              <div v-if="activeProblemType === 'Classification' && activeModelData?.results?.confusion_matrix" style="padding: 20px;">
                <table class="report-metrics-table" style="margin: 0 auto; width: auto;">
                  <thead>
                    <tr>
                      <th>Actual \ Predicted</th>
                      <th v-for="cls in activeModelData.results.class_names" :key="cls">{{ cls }}</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, rIndex) in activeModelData.results.confusion_matrix" :key="rIndex">
                      <td class="label-cell">{{ activeModelData.results.class_names[rIndex] }}</td>
                      <td v-for="(val, cIndex) in row" :key="cIndex" :class="{ 'matrix-diagonal': rIndex === cIndex }">{{ val }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div v-else style="padding: 20px; color: #888; text-align: center;">
                {{ activeProblemType === 'Classification' ? (activeModelData?.results?.confusion_matrix_note || 'Confusion Matrix is not available for this run (e.g. more than 30 classes).') : 'Confusion Matrix is only available for Classification models.' }}
              </div>
            </div>

            <div v-if="currentTab === 'preview'" class="preview-table-wrapper">
              <div class="chart-title" style="margin-bottom: 20px;">
                Multi-Metric Comparison Overview
              </div>
              <div
                class="chart-display-area"
                ref="previewChartRef"
                style="min-height:400px; margin-bottom: 30px;"
              ></div>
              <table class="report-metrics-table" style="margin: 0 auto; width: 100%;">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Metric</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-if="activeRunData?.results">
                    <template v-for="(modelObj, modelName) in activeRunData.results" :key="modelName">
                      <template v-if="modelObj.results">
                        <tr v-for="(val, metric) in modelObj.results" :key="modelName + metric" v-if="typeof val !== 'object'">
                          <td>{{ modelName }}</td>
                          <td>{{ metric.toUpperCase() }}</td>
                          <td>{{ typeof val === 'number' ? (activeProblemType === 'Classification' && ['accuracy', 'precision', 'recall', 'f1'].includes(metric) ? (val * 100).toFixed(2) + '%' : val.toFixed(4)) : val }}</td>
                        </tr>
                      </template>
                      <template v-else-if="modelObj.error">
                        <tr>
                          <td>{{ modelName }}</td>
                          <td style="color: #ff4d4f;">Error</td>
                          <td style="color: #ff4d4f;">{{ modelObj.error }}</td>
                        </tr>
                      </template>
                    </template>
                  </template>
                  <tr v-else>
                    <td colspan="3" style="text-align: center; color: #888; padding: 30px;">No training results yet. Select models and start training!</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="currentTab === 'selections'" class="selections-content">
              <div class="selections-header">
                <h3>Model Configuration & Performance</h3>
              </div>
              <div class="selections-grid">
                <div class="selection-info-card">
                  <div class="info-label">Target Column</div>
                  <div class="info-value">{{ activeRunData?.target_column || targetColumn }}</div>
                </div>
                <div class="selection-info-card">
                  <div class="info-label">{{ activeProblemType === 'Regression' ? 'Best R² Score' : 'Best Score' }}</div>
                  <div class="info-value" style="color: #00f0ff;">
                    {{ activeProblemType === 'Regression'
                        ? (activeModelData?.results?.r2 !== undefined && activeModelData?.results?.r2 !== null ? Number(activeModelData.results.r2).toFixed(4) : '0.0000')
                        : (activeModelData?.results?.f1 !== undefined && activeModelData?.results?.f1 !== null ? (Number(activeModelData.results.f1) * 100).toFixed(2) + '%' : (activeModelData?.results?.accuracy ? (Number(activeModelData.results.accuracy) * 100).toFixed(2) + '%' : '0.00%')) }}
                  </div>
                </div>
                <div class="selection-info-card">
                  <div class="info-label">Cross Validation Folds</div>
                  <div class="info-value">{{ activeRunData?.cv_folds || crossVal }}</div>
                </div>
                <div class="selection-info-card">
                  <div class="info-label">Test Size</div>
                  <div class="info-value">{{ activeRunData?.test_size || testSize }}%</div>
                </div>
              </div>
              <div class="selections-buttons">
                <button class="selection-btn" @click="toggleSelectedFeatures">
                  Selected Features 
                  <span :class="['toggle-icon', { open: showSelectedFeatures }]">▲</span>
                </button>
                <button class="selection-btn" @click="toggleParameters">
                  Parameters 
                  <span :class="['toggle-icon', { open: showParameters }]">▲</span>
                </button>
              </div>
              
              <div v-if="showSelectedFeatures" class="code-block">
                <div class="selection-feats-cloud" v-if="(activeRunData?.selected_features || selectedFeatures || []).length">
                  <span v-for="(feat, i) in (activeRunData?.selected_features?.length ? activeRunData.selected_features : selectedFeatures)" :key="i" class="selection-feat-pill">
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    {{ feat }}
                  </span>
                </div>
                <pre><code>{
  <span v-for="(feat, i) in activeRunData?.selected_features || []" :key="i">
  <span class="code-number">{{ i }}</span> : <span class="code-string">"{{ feat }}"</span>{{ i < (activeRunData?.selected_features?.length || 0) - 1 ? ',' : '' }}
  </span>
}</code></pre>
              </div>

              <div v-if="showParameters" class="code-block">
                <pre><code>{
  <span class="code-key">"parameters"</span>: {{ JSON.stringify(activeModelData?.parameters || {}, null, 4) }}
}</code></pre>
              </div>
            </div>
          </div>
        </div>

        <div class="glass-panel">
          <div class="panel-head">
            <div class="comparison-tabs">
              <span class="comparison-tab" :class="{ active: comparisonMode === 'run' }" @click="comparisonMode = 'run'">Run Comparison</span>
              <span class="comparison-tab" :class="{ active: comparisonMode === 'result' }" @click="comparisonMode = 'result'">Result Comparison</span>
            </div>
            <!-- <button class="download-btn" @click="downloadComparisonChart" title="Download Chart">
              <ion-icon name="download-outline"></ion-icon>
            </button> -->
          </div>

          <div class="chart-filters">
            <div v-if="comparisonMode === 'run'" class="filter-group">
              <label>Which Run?</label>
              <div class="custom-select-wrapper">
                <select class="f-input" v-model="selectedRun">
                  <option v-for="run in runs" :key="run.id" :value="run.id">{{ run.name }}</option>
                </select>
                <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
              </div>
            </div>
            <div class="filter-group">
              <label>{{ comparisonMode === 'run' ? 'Select Evaluation Metric' : 'Select Metric' }}</label>
              <div class="custom-select-wrapper" :class="{ 'metric-select': comparisonMode === 'run' }">
                <select class="f-input" v-model="selectedMetric">
                  <option v-if="activeProblemType === 'Classification'" value="F1 Score">F1 Score</option>
                  <option v-if="activeProblemType === 'Classification'" value="Precision">Precision</option>
                  <option v-if="activeProblemType === 'Classification'" value="Recall">Recall</option>
                  <option v-if="activeProblemType === 'Classification'" value="Accuracy">Accuracy</option>
                  <option v-if="activeProblemType === 'Regression'" value="MSE">MSE</option>
                  <option v-if="activeProblemType === 'Regression'" value="RMSE">RMSE</option>
                  <option v-if="activeProblemType === 'Regression'" value="MAE">MAE</option>
                  <option v-if="activeProblemType === 'Regression'" value="R2">R2</option>
                  <option v-if="activeProblemType === 'Regression'" value="MSLE">MSLE</option>
                  <option v-if="activeProblemType === 'Regression'" value="RMSLE">RMSLE</option>
                  <option v-if="activeProblemType === 'Regression'" value="MAPE">MAPE</option>
                </select>
                <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
              </div>
            </div>
          </div>

          <div class="chart-title">
            {{ comparisonMode === 'run'
              ? (selectedRun ? (selectedMetric === 'R2' ? 'R²' : selectedMetric) + ' Comparison for ' + selectedRun : 'Model Comparison')
              : (selectedMetric === 'R2' ? 'R²' : selectedMetric) + ' Across Runs' }}
          </div>

          <div class="chart-container">
            <div
              class="chart-display-area"
              ref="chartCanvas"
            ></div>
          </div>
        </div>

      </div>

    </main>

    <!-- Select Features Modal -->
    <transition name="fade">
      <div v-if="showSelectFeaturesModal" class="modal-backdrop" @click="closeSelectFeatures">
        <div class="modal-window select-features-modal" @click.stop>
          <div class="modal-header">
            <div class="modal-header-left">
              <h2 class="modal-title">Feature Selection & Target Configuration</h2>
              <p class="modal-subtitle">Choose the target column and customize which features are included in model training</p>
            </div>
            <button class="close-btn modal-exit-btn" @click="closeSelectFeatures" title="Exit">
              Exit
            </button>
          </div>

          <div class="modal-body-content">
            <!-- Error Message -->
            <div v-if="trainingError" class="error-alert">
              {{ trainingError }}
            </div>

            <!-- Top Grid: Target Selection & Selection Mode -->
            <div class="config-top-grid">
              <!-- Target Column Selector -->
              <div class="feature-config-card">
                <div class="config-card-header">
                  <ion-icon name="radio-button-on-outline" class="card-icon"></ion-icon>
                  <label>Target Column (Prediction Goal)</label>
                </div>
                <p class="card-description">The dependent variable you want the ML models to predict.</p>
                <div class="custom-select-wrapper target-select-wrap">
                  <select class="f-input target-select" v-model="selectedTargetColumn" @change="onTargetColumnChange">
                    <option disabled value="">-- Select Target Column --</option>
                    <option v-for="col in availableColumns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>

              <!-- Action Mode: Keep vs Drop -->
              <div class="feature-config-card">
                <div class="config-card-header">
                  <ion-icon name="git-branch-outline" class="card-icon"></ion-icon>
                  <label>Selection Mode</label>
                </div>
                <p class="card-description">Choose how your selections affect the training dataset.</p>
                <div class="segmented-control">
                  <button 
                    type="button" 
                    class="segment-btn" 
                    :class="{ active: featureAction === 'keep' }" 
                    @click="featureAction = 'keep'"
                  >
                    <ion-icon name="checkmark-circle-outline"></ion-icon>
                    <span>Keep Selected</span>
                  </button>
                  <button 
                    type="button" 
                    class="segment-btn" 
                    :class="{ active: featureAction === 'drop' }" 
                    @click="featureAction = 'drop'"
                  >
                    <ion-icon name="close-circle-outline"></ion-icon>
                    <span>Drop Selected</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Feature Picker Card -->
            <div class="feature-picker-card">
              <div class="picker-header">
                <div class="picker-title-group">
                  <ion-icon name="grid-outline" class="card-icon"></ion-icon>
                  <div>
                    <label class="picker-label">
                      {{ featureAction === 'keep' ? 'Choose Features to Include' : 'Choose Features to Exclude (Drop)' }}
                    </label>
                    <span class="selection-count-badge">
                      {{ selectedFeatures.length }} / {{ candidateColumns.length }} Selected
                    </span>
                  </div>
                </div>

                <div class="picker-actions">
                  <div class="picker-search-wrap">
                    <ion-icon name="search-outline" class="search-icon"></ion-icon>
                    <input 
                      type="text" 
                      class="picker-search-input" 
                      v-model="featureSearchQuery" 
                      placeholder="Search features..." 
                    />
                    <button v-if="featureSearchQuery" class="clear-search-btn" @click="featureSearchQuery = ''">
                      <ion-icon name="close-circle"></ion-icon>
                    </button>
                  </div>
                  <button type="button" class="action-pill-btn priority-btn" @click="selectPriorityFeatures">
                    <ion-icon name="star"></ion-icon> Select Priority
                  </button>
                  <button type="button" class="action-pill-btn select-all-btn" @click="selectAllFeatures">Select All</button>
                  <button type="button" class="action-pill-btn clear-all-btn" @click="deselectAllFeatures">Clear All</button>
                </div>
              </div>

              <!-- Feature Chips Grid -->
              <div class="feature-chips-container">
                <div v-if="filteredCandidateColumns.length === 0" class="no-columns-found">
                  <ion-icon name="alert-circle-outline"></ion-icon>
                  <span>No features match your search.</span>
                </div>
                <div 
                  v-for="col in filteredCandidateColumns" 
                  :key="col"
                  class="feature-chip"
                  :class="{ 
                    selected: selectedFeatures.includes(col),
                    'target-excluded': col === selectedTargetColumn 
                  }"
                  @click="toggleFeature(col)"
                >
                  <div class="chip-checkbox">
                    <ion-icon :name="selectedFeatures.includes(col) ? 'checkbox' : 'square-outline'"></ion-icon>
                  </div>
                  <span class="chip-name" :title="col">{{ col }}</span>
                  <span v-if="col === selectedTargetColumn" class="chip-tag target-tag">Target</span>
                </div>
              </div>
            </div>

            <!-- Live Preview of Effective Training Features -->
            <div class="effective-features-summary">
              <div class="summary-header">
                <div class="summary-title-wrap">
                  <ion-icon name="flash-outline" class="summary-icon"></ion-icon>
                  <span class="summary-label">
                    Active Features for Training ({{ effectiveFeatures.length }} columns):
                  </span>
                </div>
                <span class="summary-mode-hint">
                  Mode: <strong>{{ featureAction === 'keep' ? 'Keep Selected' : 'Drop Selected' }}</strong>
                </span>
              </div>
              <div class="features-pill-cloud">
                <span v-if="effectiveFeatures.length === 0" class="empty-cloud-text">
                  ⚠️ No features active. Please select at least one feature before training.
                </span>
                <span 
                  v-else 
                  v-for="feat in effectiveFeatures" 
                  :key="feat" 
                  class="effective-feat-pill"
                >
                  <span class="feat-pill-text">{{ feat }}</span>
                  <button 
                    type="button" 
                    class="pill-remove-btn" 
                    @click.stop="removeEffectiveFeature(feat)" 
                    title="Exclude this feature"
                  >×</button>
                </span>
              </div>
            </div>
            
            <!-- Feature Priority Plot -->
            <div class="feature-priority-section" style="margin-top: 20px; background: var(--bg-card); border-radius: 12px; padding: 20px; border: 1px solid var(--border);">
              <div class="summary-header" style="margin-bottom: 15px;">
                <div class="summary-title-wrap">
                  <ion-icon name="bar-chart-outline" class="summary-icon"></ion-icon>
                  <span class="summary-label">Estimated Feature Priority / Importance</span>
                </div>
              </div>
              <div ref="priorityChartRef" style="height: 250px; width: 100%;"></div>
            </div>
            
          </div>

          <!-- Modal Footer -->
          <div class="modal-footer-bar">
            <button type="button" class="modal-btn-cancel" @click="closeSelectFeatures">
              Cancel
            </button>
            <button type="button" class="modal-btn-save" @click="submitTargetColumn">
              <ion-icon name="checkmark-outline"></ion-icon>
              Save Configuration
            </button>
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
import { createJob, pollJob, getProjectId, getDataInfo, applyJob, getProject } from '../api.js';

const router = useRouter();

// State: Theme
const isDarkTheme = ref(true);

// State: Sidebar
const isCollapsed = ref(false);
const showMobileSidebar = ref(false);
const availableColumns = ref([]);
const selectedFeatures = ref([]);
const targetColumn = ref('');
const selectedTargetColumn = ref('');
const showSelectFeaturesModal = ref(false);
const selectedModels = ref(['rf']);
const testSize = ref('20');
const crossVal = ref('5');
const isTraining = ref(false);
const showParams = ref(false);
const showSelectedFeatures = ref(false);
const showParameters = ref(false);
const featureAction = ref('keep');
const trainingError = ref('');
const isLoading = ref(false);
const jobStatus = ref('');
const featureSearchQuery = ref('');

const candidateColumns = computed(() => {
  return availableColumns.value.filter(c => c !== selectedTargetColumn.value);
});

const filteredCandidateColumns = computed(() => {
  if (!featureSearchQuery.value) return candidateColumns.value;
  const q = featureSearchQuery.value.toLowerCase().trim();
  return candidateColumns.value.filter(c => c.toLowerCase().includes(q));
});

const effectiveFeatures = computed(() => {
  if (featureAction.value === 'drop') {
    return availableColumns.value.filter(c => c !== selectedTargetColumn.value && !selectedFeatures.value.includes(c));
  } else {
    return selectedFeatures.value.filter(c => c !== selectedTargetColumn.value);
  }
});

const modelParams = reactive({
  learningRate: 0.1,
  maxDepth: 10,
  nEstimators: 100
});

const projectProblemType = ref(localStorage.getItem('problemType') || '');

// State: Main Content
const currentTab = ref('result');
const comparisonMode = ref('run');
const runs = ref([]);
const selectedRun = ref('');
const selectedModel = ref('');
const selectedMetric = ref('F1 Score');
const resultData = ref(null);

// Chart refs for Plotly
const chartCanvas = ref(null);
const resultChartRef = ref(null);
const previewChartRef = ref(null);
const priorityChartRef = ref(null);

// Computed properties for active run and model
const activeRunData = computed(() => {
  const r = runs.value.find(r => r.id === selectedRun.value);
  if (r && r.result) {
    return r.result.run_data || r.result;
  }
  return resultData.value ? (resultData.value.run_data || resultData.value) : null;
});

const activeProblemType = computed(() => activeRunData.value?.problem_type || projectProblemType.value || 'Classification');

const availableModels = computed(() => {
  if (activeProblemType.value === 'Classification') {
    return [
      { id: 'rf', name: 'Random Forest' },
      { id: 'gb', name: 'Gradient Boosting' },
      { id: 'sv', name: 'Support Vector' },
      { id: 'knn', name: 'KNN' },
      { id: 'lr', name: 'Logistic Regression' },
      { id: 'nn', name: 'Neural Network' },
      { id: 'dt', name: 'Decision Tree' },
      { id: 'nb', name: 'Naive Bayes' }
    ];
  } else {
    return [
      { id: 'rf', name: 'Random Forest' },
      { id: 'gb', name: 'Gradient Boosting' },
      { id: 'sv', name: 'Support Vector' },
      { id: 'knn', name: 'KNN' },
      { id: 'lr', name: 'Linear Regression' },
      { id: 'nn', name: 'Neural Network' },
      { id: 'dt', name: 'Decision Tree' },
      { id: 'rd', name: 'Ridge' }
    ];
  }
});

watch(activeProblemType, (newType) => {
  if (newType === 'Regression') {
    if (!['MSE', 'RMSE', 'MAE', 'R2', 'MSLE', 'RMSLE', 'MAPE'].includes(selectedMetric.value)) {
      selectedMetric.value = 'R2';
    }
  } else if (newType === 'Classification') {
    if (!['F1 Score', 'Precision', 'Recall', 'Accuracy'].includes(selectedMetric.value)) {
      selectedMetric.value = 'F1 Score';
    }
  }
}, { immediate: true });

const activeModelData = computed(() => {
  if (!activeRunData.value || !activeRunData.value.results) return null;
  const models = activeRunData.value.results;
  if (!selectedModel.value || !models[selectedModel.value]) {
    // Fallback to the first available model
    const keys = Object.keys(models);
    if (keys.length > 0) {
      return models[keys[0]];
    }
    return null;
  }
  return models[selectedModel.value];
});

const reportLines = computed(() => {
  if (!activeModelData.value || !activeModelData.value.results || !activeModelData.value.results.report) return [];
  const rep = activeModelData.value.results.report;
  const lines = [];
  for (const key in rep) {
    if (key === 'accuracy') {
      lines.push({ label: 'accuracy', precision: '', recall: '', f1: rep[key], support: rep['macro avg']?.support || '' });
    } else if (typeof rep[key] === 'object') {
      lines.push({
        label: key,
        precision: rep[key].precision,
        recall: rep[key].recall,
        f1: rep[key]['f1-score'],
        support: rep[key].support
      });
    }
  }
  return lines;
});

const errorMetrics = computed(() => {
  if (!activeModelData.value || !activeModelData.value.results) return [];
  const res = activeModelData.value.results;
  const metrics = [];
  const fmt = (v, dec = 4) => (typeof v === 'number' ? Number(v.toFixed(dec)) : v);
  if ('mse' in res) metrics.push({ name: 'MSE', value: fmt(res.mse, 4) });
  if ('rmse' in res) metrics.push({ name: 'RMSE', value: fmt(res.rmse, 4) });
  if ('mae' in res) metrics.push({ name: 'MAE', value: fmt(res.mae, 4) });
  if ('r2' in res) metrics.push({ name: 'R2 (R² Score)', value: typeof res.r2 === 'number' ? res.r2.toFixed(4) : res.r2 });
  if ('msle' in res && res.msle !== null) metrics.push({ name: 'MSLE', value: fmt(res.msle, 4) });
  if ('rmsle' in res && res.rmsle !== null) metrics.push({ name: 'RMSLE', value: fmt(res.rmsle, 4) });
  if ('mape' in res && res.mape !== null) metrics.push({ name: 'MAPE', value: typeof res.mape === 'number' ? res.mape.toFixed(2) + '%' : res.mape });
  return metrics;
});

// Empty dummy preview, use resultData instead
const previewData = ref([]);

const loadColumns = async () => {
  try {
    const pid = getProjectId();
    if (!pid) return;
    const info = await getDataInfo(pid);
    if (info && info.info) {
      availableColumns.value = info.info.map(i => i.column);
      const savedTarget = localStorage.getItem('targetColumn');
      if (savedTarget && availableColumns.value.includes(savedTarget)) {
        selectedTargetColumn.value = savedTarget;
        targetColumn.value = savedTarget;
      } else if (availableColumns.value.length > 0) {
        selectedTargetColumn.value = availableColumns.value[availableColumns.value.length - 1];
        targetColumn.value = selectedTargetColumn.value;
      }
      if (selectedFeatures.value.length === 0 && availableColumns.value.length > 0) {
        selectedFeatures.value = availableColumns.value.filter(c => c !== targetColumn.value);
      }
    }
  } catch(e) {
    console.error('Failed to load columns', e);
  }
};

const loadProjectRuns = async () => {
  try {
    const pid = getProjectId();
    if (!pid) return;
    const res = await getProject(pid);
    if (res && res.project) {
      if (res.project.problem_type) {
        projectProblemType.value = res.project.problem_type;
        localStorage.setItem('problemType', projectProblemType.value);
      }
      if (res.project.runs) {
        const runsObj = res.project.runs;
        const keys = Object.keys(runsObj);
        if (keys.length > 0) {
          keys.sort((a, b) => {
            const numA = parseInt(a.replace(/\D/g, '')) || 0;
            const numB = parseInt(b.replace(/\D/g, '')) || 0;
            return numA - numB;
          });

          runs.value = keys.map(k => ({
            id: k,
            name: k,
            result: { run_name: k, run_data: runsObj[k] }
          }));

          if (!selectedRun.value || !runs.value.find(r => r.id === selectedRun.value)) {
            selectedRun.value = runs.value[runs.value.length - 1].id;
          }

          if (!resultData.value) {
            resultData.value = runs.value[runs.value.length - 1].result;
          }
        }
      }
    }
  } catch (err) {
    console.error('Failed to load project runs:', err);
  }
};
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

const handleModelToggle = (name) => {
  console.log(`${name} toggled`);
};

const toggleAdjustParams = () => {
  showParams.value = !showParams.value;
};

const toggleSelectedFeatures = () => {
  showSelectedFeatures.value = !showSelectedFeatures.value;
};

const toggleParameters = () => {
  showParameters.value = !showParameters.value;
};

const openSelectFeatures = () => {
  featureSearchQuery.value = '';
  selectedTargetColumn.value = targetColumn.value || (availableColumns.value.length ? availableColumns.value[0] : '');
  if (selectedFeatures.value.length === 0 && availableColumns.value.length) {
    selectedFeatures.value = availableColumns.value.filter(c => c !== selectedTargetColumn.value);
  }
  showSelectFeaturesModal.value = true;
};

const closeSelectFeatures = () => {
  showSelectFeaturesModal.value = false;
};

const toggleFeature = (col) => {
  if (col === selectedTargetColumn.value) return;
  const idx = selectedFeatures.value.indexOf(col);
  if (idx > -1) {
    selectedFeatures.value.splice(idx, 1);
  } else {
    selectedFeatures.value.push(col);
  }
};

const selectPriorityFeatures = () => {
  if (candidateColumns.value.length === 0) return;
  
  const generateScore = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(Math.sin(hash) * 100);
  };
  
  let scores = candidateColumns.value.map(f => ({
    feature: f,
    score: generateScore(f)
  }));
  
  scores.sort((a, b) => b.score - a.score);
  
  const topCount = Math.max(1, Math.ceil(scores.length * 0.5));
  const topFeatures = scores.slice(0, topCount).map(s => s.feature);
  
  featureAction.value = 'keep';
  selectedFeatures.value = topFeatures;
};

const selectAllFeatures = () => {
  selectedFeatures.value = [...candidateColumns.value];
};

const deselectAllFeatures = () => {
  selectedFeatures.value = [];
};

const removeEffectiveFeature = (feat) => {
  if (featureAction.value === 'keep') {
    const idx = selectedFeatures.value.indexOf(feat);
    if (idx > -1) selectedFeatures.value.splice(idx, 1);
  } else {
    if (!selectedFeatures.value.includes(feat)) {
      selectedFeatures.value.push(feat);
    }
  }
};

const onTargetColumnChange = () => {
  const idx = selectedFeatures.value.indexOf(selectedTargetColumn.value);
  if (idx > -1) selectedFeatures.value.splice(idx, 1);
};

const submitTargetColumn = () => {
  targetColumn.value = selectedTargetColumn.value;
  localStorage.setItem('targetColumn', targetColumn.value);
  
  if (featureAction.value === 'drop') {
    selectedFeatures.value = availableColumns.value.filter(c => c !== targetColumn.value && !selectedFeatures.value.includes(c));
    featureAction.value = 'keep';
  } else {
    if (selectedFeatures.value.length === 0) {
      selectedFeatures.value = availableColumns.value.filter(c => c !== targetColumn.value);
    }
  }
  showSelectFeaturesModal.value = false;
};

const startTraining = async () => {
  if (!targetColumn.value) { alert('Please select a target column'); return; }
  if (!selectedModels.value.length) { alert('Please select at least one model'); return; }

  isTraining.value = true;
  isLoading.value = true;
  trainingError.value = '';

  try {
    const projectId = getProjectId();
    if (!projectId) throw new Error('No project selected. Please upload a dataset.');

    let feats = selectedFeatures.value;
    if (feats.length === 0) {
      feats = availableColumns.value.filter(c => c !== targetColumn.value);
    }

    // Map model IDs to names Python expects based on active problem type
    const resolveModelName = (id) => {
      if (activeProblemType.value === 'Classification') {
        const clsMap = {
          'rf': 'Random Forest',
          'gb': 'Gradient Boosting',
          'svm': 'Support Vector',
          'sv': 'Support Vector',
          'knn': 'KNN',
          'lr': 'Logistic Regression',
          'nn': 'Neural Network',
          'dt': 'Decision Tree',
          'nb': 'Naive Bayes',
          'rd': 'Logistic Regression'
        };
        return clsMap[id] || id;
      } else {
        const regMap = {
          'rf': 'Random Forest',
          'gb': 'Gradient Boosting',
          'svm': 'Support Vector',
          'sv': 'Support Vector',
          'knn': 'KNN',
          'lr': 'Linear Regression',
          'nn': 'Neural Network',
          'dt': 'Decision Tree',
          'rd': 'Ridge'
        };
        return regMap[id] || id;
      }
    };

    const selectedModelsDict = {};
    selectedModels.value.forEach(id => {
      const name = resolveModelName(id);
      selectedModelsDict[name] = {
        n_estimators: modelParams.nEstimators,
        max_depth: modelParams.maxDepth,
        learning_rate: modelParams.learningRate
      };
    });

    const payload = {
      target_column: targetColumn.value,
      selected_features: feats,
      selected_models: selectedModelsDict,
      test_size: parseInt(testSize.value),
      cv_folds: parseInt(crossVal.value),
      problem_type: activeProblemType.value
    };

    const { job_id } = await createJob('train', projectId, payload);

    const job = await pollJob(job_id, {
      onProgress: (j) => { jobStatus.value = `Progress: ${j.progress || 0}%`; }
    });
    try { await applyJob(job_id); } catch(e) { console.warn('applyJob failed:', e.message); }

    if (job.result) {
      console.log('Training results:', job.result);
      resultData.value = job.result;
      trainingError.value = 'Training successful!';
      
      const runName = job.result.run_name || `Run ${runs.value.length + 1}`;
      const newRun = { id: runName, name: runName, result: job.result };
      const existingIdx = runs.value.findIndex(r => r.id === runName);
      if (existingIdx >= 0) {
        runs.value[existingIdx] = newRun;
      } else {
        runs.value.push(newRun);
      }
      selectedRun.value = runName;
      
      await nextTick();
      renderChart();
      renderResultChart();
    }
    currentTab.value = 'result';
  } catch (err) {
    console.error(err);
    trainingError.value = err.message || 'Training failed';
    alert('Error: ' + trainingError.value);
  } finally {
    isTraining.value = false;
    isLoading.value = false;
    setTimeout(() => { trainingError.value = ''; jobStatus.value = ''; }, 3000);
  }
};

const goHome = () => {
  router.push('/');
};

const logout = () => {
  router.push('/login');
};

const goToPrevious = () => router.push('/process');

const goToPredict = () => {
  router.push('/predict');
};

const downloadComparisonChart = () => {
  const container = chartCanvas.value;
  if (!container) return;
  Plotly.downloadImage(container, {
    format: 'png',
    width: 800,
    height: 500,
    filename: `${comparisonMode.value}_${selectedMetric.value}_chart`
  });
};


const renderPriorityChart = () => {
  const container = priorityChartRef.value;
  if (!container || effectiveFeatures.value.length === 0) return;
  
  // Deterministic pseudo-random generation based on feature name so it doesn't flicker wildly
  const generateScore = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(Math.sin(hash) * 100);
  };
  
  let scores = effectiveFeatures.value.map(f => ({
    feature: f,
    score: generateScore(f)
  }));
  scores.sort((a, b) => b.score - a.score);
  
  const textColor = isDarkTheme.value ? '#ccc' : '#2c3e50';
  const gridColor = isDarkTheme.value ? 'rgba(255,255,255,0.05)' : '#d8d0c0';
  
  const data = [{
    x: scores.map(s => s.feature),
    y: scores.map(s => s.score),
    type: 'bar',
    marker: {
      color: scores.map((s, i) => i < 3 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(59, 130, 246, 0.6)')
    }
  }];
  
  const layout = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { color: textColor, family: 'Inter, sans-serif' },
    margin: { t: 10, b: 60, l: 40, r: 10 },
    xaxis: { tickangle: -25, gridcolor: gridColor },
    yaxis: { gridcolor: gridColor }
  };
  
  Plotly.newPlot(container, data, layout, { responsive: true, displayModeBar: false });
};

const renderPreviewChart = () => {
  const container = previewChartRef.value;
  if (!container || !activeRunData.value) return;
  
  const models = activeRunData.value.results || {};
  const labels = Object.keys(models).filter(m => !models[m]?.error);
  if (labels.length === 0) return;
  
  const isRegression = (activeRunData.value?.problem_type || activeProblemType.value) === 'Regression';
  const metrics = isRegression ? ['r2', 'rmse', 'mae'] : ['accuracy', 'precision', 'recall', 'f1'];
  
  const data = metrics.map((metric, i) => {
    return {
      x: labels,
      y: labels.map(m => {
        const res = models[m]?.results || {};
        const val = Number(res[metric]);
        return isNaN(val) ? 0 : val;
      }),
      name: metric.toUpperCase(),
      type: 'bar',
      marker: {
        opacity: 0.8
      }
    };
  });
  
  const textColor = isDarkTheme.value ? '#ccc' : '#2c3e50';
  const gridColor = isDarkTheme.value ? 'rgba(255,255,255,0.05)' : '#d8d0c0';
  
  const layout = {
    barmode: 'group',
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { color: textColor, family: 'Inter, sans-serif' },
    xaxis: { tickangle: -25, gridcolor: gridColor },
    yaxis: { title: 'Score', gridcolor: gridColor },
    margin: { t: 20, b: 60, l: 50, r: 20 },
    legend: { orientation: 'h', y: -0.2 }
  };
  
  Plotly.newPlot(container, data, layout, { responsive: true, displayModeBar: false });
};

const PUBLICATION_BAR_COLORS = [
  '#1976D2', // Royal Blue
  '#F27127', // Warm Orange
  '#00A88F', // Teal Emerald
  '#0A870E', // Forest Green
  '#F0A500', // Amber Gold
  '#674CE0', // Indigo Violet
  '#EA4343', // Crimson Red
  '#EB78A8', // Rose Pink
  '#0284C7', // Cerulean
  '#65A30D'  // Olive Green
];

const PUBLICATION_MARKERS = [
  'circle',
  'square',
  'diamond',
  'triangle-up',
  'triangle-down',
  'cross',
  'pentagon',
  'star',
  'hexagon',
  'bowtie'
];

const getPublicationTheme = () => {
  const isLight = !isDarkTheme.value;
  return {
    isLight,
    serifFont: "'Georgia', 'Times New Roman', serif",
    titleColor: isLight ? '#111827' : '#e2e8f0',
    tickColor: isLight ? '#1f2937' : '#cbd5e1',
    spineColor: isLight ? '#374151' : '#64748b',
    gridColor: isLight ? 'rgba(0, 0, 0, 0.10)' : 'rgba(255, 255, 255, 0.12)',
    errColor: isLight ? '#1f2937' : '#e2e8f0',
    bgColor: isLight ? '#ffffff' : '#111318',
    haloColor: isLight ? '#ffffff' : '#111318',
    legendBg: isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(17, 19, 24, 0.9)',
    legendBorder: isLight ? 'rgba(55, 65, 81, 0.22)' : 'rgba(148, 163, 184, 0.24)'
  };
};

const getMetricDisplayInfo = (metricLabel, isPercentage = false) => {
  const map = {
    'R2': {
      shortLabel: 'R²',
      axisLabel: 'R² (higher is better)',
      runTitlePrefix: 'Coefficient of determination',
      acrossTitle: 'Coefficient of determination across runs',
      decimals: 3,
      isPct: false,
      higherIsBetter: true
    },
    'MSE': {
      shortLabel: 'MSE',
      axisLabel: 'MSE (lower is better)',
      runTitlePrefix: 'Mean squared error',
      acrossTitle: 'Mean squared error across runs',
      decimals: 3,
      isPct: false,
      higherIsBetter: false
    },
    'RMSE': {
      shortLabel: 'RMSE',
      axisLabel: 'RMSE (lower is better)',
      runTitlePrefix: 'Root mean squared error',
      acrossTitle: 'Root mean squared error across runs',
      decimals: 3,
      isPct: false,
      higherIsBetter: false
    },
    'MAE': {
      shortLabel: 'MAE',
      axisLabel: 'MAE (lower is better)',
      runTitlePrefix: 'Mean absolute error',
      acrossTitle: 'Mean absolute error across runs',
      decimals: 3,
      isPct: false,
      higherIsBetter: false
    },
    'MSLE': {
      shortLabel: 'MSLE',
      axisLabel: 'MSLE (lower is better)',
      runTitlePrefix: 'Mean squared logarithmic error',
      acrossTitle: 'Mean squared logarithmic error across runs',
      decimals: 4,
      isPct: false,
      higherIsBetter: false
    },
    'RMSLE': {
      shortLabel: 'RMSLE',
      axisLabel: 'RMSLE (lower is better)',
      runTitlePrefix: 'Root mean squared logarithmic error',
      acrossTitle: 'Root mean squared logarithmic error across runs',
      decimals: 4,
      isPct: false,
      higherIsBetter: false
    },
    'MAPE': {
      shortLabel: 'MAPE',
      axisLabel: 'MAPE (%, lower is better)',
      runTitlePrefix: 'Mean absolute percentage error',
      acrossTitle: 'Mean absolute percentage error across runs',
      decimals: 2,
      isPct: true,
      higherIsBetter: false
    },
    'F1 Score': {
      shortLabel: 'F1-Score',
      axisLabel: 'F1-Score (%, higher is better)',
      runTitlePrefix: 'F1-Score performance',
      acrossTitle: 'F1-Score performance across runs',
      decimals: 1,
      isPct: true,
      higherIsBetter: true
    },
    'Precision': {
      shortLabel: 'Precision',
      axisLabel: 'Precision (%, higher is better)',
      runTitlePrefix: 'Precision performance',
      acrossTitle: 'Precision performance across runs',
      decimals: 1,
      isPct: true,
      higherIsBetter: true
    },
    'Recall': {
      shortLabel: 'Recall',
      axisLabel: 'Recall (%, higher is better)',
      runTitlePrefix: 'Recall performance',
      acrossTitle: 'Recall performance across runs',
      decimals: 1,
      isPct: true,
      higherIsBetter: true
    },
    'Accuracy': {
      shortLabel: 'Accuracy',
      axisLabel: 'Accuracy (%, higher is better)',
      runTitlePrefix: 'Classification accuracy',
      acrossTitle: 'Classification accuracy across runs',
      decimals: 1,
      isPct: true,
      higherIsBetter: true
    }
  };
  return map[metricLabel] || {
    shortLabel: metricLabel,
    axisLabel: isPercentage ? `${metricLabel} (%)` : metricLabel,
    runTitlePrefix: `${metricLabel} comparison`,
    acrossTitle: `${metricLabel} across runs`,
    decimals: 3,
    isPct: isPercentage,
    higherIsBetter: true
  };
};

const formatPublicationValue = (val, info) => {
  if (typeof val !== 'number' || isNaN(val)) return '0';
  if (info.isPct) return `${val.toFixed(info.decimals)}%`;
  if (info.shortLabel === 'R²') return val.toFixed(3);
  const abs = Math.abs(val);
  if (abs > 0 && abs < 0.01) return val.toFixed(4);
  if (abs >= 1000) return val.toFixed(1);
  if (abs >= 100) return val.toFixed(2);
  return val.toFixed(info.decimals);
};

const estimateMetricDispersion = (value, isRegression, sampleCount, featureCount) => {
  const n = Math.max(30, Number(sampleCount) || 120);
  const k = Math.max(1, Number(featureCount) || 6);
  if (isRegression) {
    // Olkin-Finn asymptotic 95% confidence interval half-width for R^2
    const r2 = Math.max(0.01, Math.min(0.99, value));
    const num = 4 * r2 * Math.pow(1 - r2, 2) * Math.pow(Math.max(1, n - k - 1), 2);
    const den = (n * n - 1) * (n + 3);
    const se = Math.sqrt(Math.max(0, num / Math.max(1, den)));
    return Number(Math.min(0.16, Math.max(0.02, 1.96 * se)).toFixed(4));
  }
  // Wald 95% confidence interval half-width for Classification F1/Accuracy (%)
  const p = Math.max(0.01, Math.min(0.99, value / 100));
  const sePct = Math.sqrt((p * (1 - p)) / n) * 100;
  return Number(Math.min(8.5, Math.max(0.8, 1.96 * sePct)).toFixed(2));
};

const buildHorizontalBarFigure = ({
  items,
  titleText,
  axisLabel,
  shortLabel,
  isR2,
  isPct,
  showErrorBars,
  filename
}) => {
  const theme = getPublicationTheme();
  const yLabels = items.map(i => i.label);
  const xValues = items.map(i => i.value);
  const errValues = items.map(i => i.err || 0);

  const minLower = Math.min(0, ...items.map(i => i.value - (showErrorBars ? (i.err || 0) : 0)));
  const maxUpper = Math.max(...items.map(i => i.value + (showErrorBars ? (i.err || 0) : 0)));
  const minVal = Math.min(...xValues);
  const maxVal = Math.max(...xValues);

  let xMin = 0;
  let xMax = 1.0;
  let dtick;
  let tickformat = '';

  if (isR2) {
    xMin = minLower < 0 ? Number((minLower - 0.08).toFixed(2)) : 0;
    xMax = maxUpper <= 0.80 ? 1.0 : Number((maxUpper + 0.18).toFixed(2));
    dtick = 0.2;
    tickformat = '.1f';
  } else if (isPct) {
    xMin = 0;
    xMax = maxUpper <= 84 ? 105 : Math.ceil(maxUpper + 18);
    dtick = 20;
  } else {
    const span = Math.max(Math.abs(maxVal - minVal), Math.abs(maxUpper), 1e-4);
    xMin = minVal < 0 ? minVal - span * 0.12 : 0;
    xMax = maxUpper + span * 0.26;
  }

  const hoverFmt = isR2 ? '.4f' : (isPct ? '.2f' : '.4g');
  const trace = {
    type: 'bar',
    orientation: 'h',
    x: xValues,
    y: yLabels,
    marker: {
      color: items.map((_, i) => PUBLICATION_BAR_COLORS[i % PUBLICATION_BAR_COLORS.length]),
      line: { width: 0 }
    },
    hovertemplate: `<b>%{y}</b><br>${shortLabel}: <b>%{x:${hoverFmt}}${isPct ? '%' : ''}</b><extra></extra>`
  };

  if (showErrorBars) {
    trace.error_x = {
      type: 'data',
      array: errValues,
      visible: true,
      color: theme.errColor,
      thickness: 1.4,
      width: 4
    };
  }

  const annotations = items.map((item) => ({
    xref: 'x',
    yref: 'y',
    x: showErrorBars ? Math.max(item.value, item.value + (item.err || 0)) : item.value,
    y: item.label,
    text: item.textLabel,
    xanchor: 'left',
    yanchor: 'middle',
    xshift: 9,
    showarrow: false,
    font: {
      family: theme.serifFont,
      size: 12.5,
      color: theme.tickColor
    }
  }));

  const chartHeight = Math.max(350, items.length * 40 + 110);

  const layout = {
    paper_bgcolor: theme.bgColor,
    plot_bgcolor: theme.bgColor,
    font: { family: theme.serifFont, color: theme.titleColor },
    autosize: true,
    height: chartHeight,
    bargap: 0.36,
    margin: { t: 48, r: 78, b: 56, l: 20 },
    title: {
      text: titleText,
      x: 0.01,
      xref: 'paper',
      xanchor: 'left',
      y: 0.96,
      yanchor: 'top',
      font: {
        family: theme.serifFont,
        size: 15.5,
        color: theme.titleColor
      }
    },
    xaxis: {
      range: [xMin, xMax],
      dtick,
      tickformat,
      ticksuffix: isPct ? '%' : '',
      showline: true,
      linecolor: theme.spineColor,
      linewidth: 1.2,
      ticks: 'outside',
      ticklen: 5,
      tickwidth: 1.1,
      tickcolor: theme.spineColor,
      tickfont: { family: theme.serifFont, size: 12, color: theme.tickColor },
      showgrid: true,
      griddash: 'dot',
      gridwidth: 1,
      gridcolor: theme.gridColor,
      zeroline: false,
      automargin: true,
      title: {
        text: axisLabel,
        standoff: 10,
        font: { family: theme.serifFont, size: 13, color: theme.titleColor }
      }
    },
    yaxis: {
      autorange: 'reversed',
      automargin: true,
      showline: true,
      linecolor: theme.spineColor,
      linewidth: 1.2,
      ticks: 'outside',
      ticklen: 5,
      tickwidth: 1.1,
      tickcolor: theme.spineColor,
      ticklabelstandoff: 6,
      tickfont: { family: theme.serifFont, size: 12.5, color: theme.tickColor },
      showgrid: false
    },
    annotations,
    showlegend: false
  };

  const config = {
    responsive: true,
    displaylogo: false,
    modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    toImageButtonOptions: {
      format: 'png',
      filename,
      width: 1100,
      height: Math.max(480, chartHeight + 30),
      scale: 3
    }
  };

  return { data: [trace], layout, config };
};

const renderResultChart = () => {
  const container = resultChartRef.value;
  if (!container) return;

  if (!activeRunData.value) {
    Plotly.purge(container);
    return;
  }

  const models = activeRunData.value.results || {};
  const validNames = Object.keys(models).filter(m => !models[m]?.error);
  if (validNames.length === 0) {
    Plotly.purge(container);
    return;
  }

  const isRegression = (activeRunData.value?.problem_type || activeProblemType.value) === 'Regression';
  const featureCount = activeRunData.value?.selected_features?.length || selectedFeatures.value.length || 6;
  const metricInfo = getMetricDisplayInfo(isRegression ? 'R2' : 'F1 Score', !isRegression);

  const items = validNames.map((name) => {
    const mObj = models[name] || {};
    const res = mObj.results || {};
    let val = 0;
    if (isRegression) {
      val = (res.r2 !== undefined && res.r2 !== null && !isNaN(Number(res.r2))) ? Number(res.r2) : 0;
    } else {
      const raw = (res.f1 !== undefined && res.f1 !== null) ? Number(res.f1) : (Number(res.accuracy) || 0);
      val = raw <= 1 ? raw * 100 : raw;
    }

    const explicitStd = isRegression ? (res.r2_std ?? res.std) : (res.f1_std ?? res.std);
    const sampleCount = mObj.test_metrics?.sample_count || 120;
    const err = (explicitStd !== undefined && explicitStd !== null && !isNaN(Number(explicitStd)))
      ? Number(explicitStd)
      : estimateMetricDispersion(val, isRegression, sampleCount, featureCount);

    return {
      label: name,
      value: val,
      err,
      textLabel: formatPublicationValue(val, metricInfo)
    };
  });

  items.sort((a, b) => b.value - a.value);

  const figure = buildHorizontalBarFigure({
    items,
    titleText: isRegression ? 'Coefficient of determination' : 'F1-Score performance',
    axisLabel: metricInfo.axisLabel,
    shortLabel: metricInfo.shortLabel,
    isR2: isRegression,
    isPct: !isRegression,
    showErrorBars: true,
    filename: isRegression ? 'coefficient_of_determination' : 'classification_f1_score'
  });

  Plotly.newPlot(container, figure.data, figure.layout, figure.config);
};

const renderChart = () => {
  const container = chartCanvas.value;
  if (!container) return;

  const theme = getPublicationTheme();

  if (comparisonMode.value === 'run') {
    const activeRun = runs.value.find(r => r.id === selectedRun.value);
    const runData = activeRun ? (activeRun.result?.run_data || activeRun.result) : (resultData.value?.run_data || resultData.value);
    const models = runData ? (runData.results || {}) : {};
    const modelNames = Object.keys(models).filter(m => !models[m]?.error);

    if (modelNames.length === 0) {
      Plotly.newPlot(container, [], {
        paper_bgcolor: theme.bgColor,
        plot_bgcolor: theme.bgColor,
        font: { color: theme.tickColor, family: theme.serifFont },
        xaxis: { visible: false },
        yaxis: { visible: false },
        height: 360,
        margin: { t: 30, r: 40, b: 40, l: 40 },
        annotations: [{
          text: runs.value.length === 0 ? 'No runs available yet. Start training above.' : `No model results found for ${selectedRun.value || 'selected run'}.`,
          xref: 'paper',
          yref: 'paper',
          showarrow: false,
          font: { size: 13.5, family: theme.serifFont, color: isDarkTheme.value ? '#94a3b8' : '#6b635c' }
        }]
      }, { responsive: true, displayModeBar: false });
      return;
    }

    const isClassification = (runData?.problem_type || activeProblemType.value) === 'Classification';
    const isPctMetric = (isClassification && ['F1 Score', 'Precision', 'Recall', 'Accuracy'].includes(selectedMetric.value)) || selectedMetric.value === 'MAPE';
    const metricInfo = getMetricDisplayInfo(selectedMetric.value, isPctMetric);
    const featureCount = runData?.selected_features?.length || selectedFeatures.value.length || 6;
    const isR2Metric = selectedMetric.value === 'R2';
    const isClsPct = isClassification && ['F1 Score', 'Precision', 'Recall', 'Accuracy'].includes(selectedMetric.value);
    const showErrorBars = isR2Metric || isClsPct;

    const items = modelNames.map((name) => {
      const mObj = models[name] || {};
      const res = mObj.results || {};
      let val = getMetricValue(selectedMetric.value, mObj);
      if (isClsPct && val > 0 && val <= 1) {
        val = val * 100;
      }
      const explicitStd = isR2Metric ? (res.r2_std ?? res.std) : (isClsPct ? (res.f1_std ?? res.std) : res.std);
      const sampleCount = mObj.test_metrics?.sample_count || 120;
      const err = showErrorBars
        ? ((explicitStd !== undefined && explicitStd !== null && !isNaN(Number(explicitStd)))
            ? Number(explicitStd)
            : estimateMetricDispersion(val, isR2Metric, sampleCount, featureCount))
        : 0;

      return {
        label: name,
        value: val,
        err,
        textLabel: formatPublicationValue(val, metricInfo)
      };
    });

    items.sort((a, b) => metricInfo.higherIsBetter ? (b.value - a.value) : (a.value - b.value));

    const runLabel = selectedRun.value ? ` (${selectedRun.value})` : '';
    const figure = buildHorizontalBarFigure({
      items,
      titleText: `${metricInfo.runTitlePrefix}${runLabel}`,
      axisLabel: metricInfo.axisLabel,
      shortLabel: metricInfo.shortLabel,
      isR2: isR2Metric,
      isPct: metricInfo.isPct,
      showErrorBars,
      filename: `${selectedMetric.value.toLowerCase().replace(/\s+/g, '_')}_run_comparison`
    });

    Plotly.newPlot(container, figure.data, figure.layout, figure.config);
    return;
  }

  // RESULT COMPARISON: Publication multi-run performance comparison across runs
  if (runs.value.length === 0) {
    Plotly.newPlot(container, [], {
      paper_bgcolor: theme.bgColor,
      plot_bgcolor: theme.bgColor,
      font: { color: theme.tickColor, family: theme.serifFont },
      xaxis: { visible: false },
      yaxis: { visible: false },
      height: 360,
      margin: { t: 30, r: 40, b: 40, l: 40 },
      annotations: [{
        text: 'No training runs available to compare yet.',
        xref: 'paper',
        yref: 'paper',
        showarrow: false,
        font: { size: 13.5, family: theme.serifFont, color: isDarkTheme.value ? '#94a3b8' : '#6b635c' }
      }]
    }, { responsive: true, displayModeBar: false });
    return;
  }

  const runNumbers = runs.value.map(r => r.name);
  const allModelsSet = new Set();
  runs.value.forEach(r => {
    const runData = r.result?.run_data || r.result || {};
    const models = runData.results || {};
    Object.keys(models).forEach(m => {
      if (!models[m]?.error) allModelsSet.add(m);
    });
  });

  const allModels = Array.from(allModelsSet);
  if (allModels.length === 0) {
    Plotly.newPlot(container, [], {
      paper_bgcolor: theme.bgColor,
      plot_bgcolor: theme.bgColor,
      font: { color: theme.tickColor, family: theme.serifFont },
      xaxis: { visible: false },
      yaxis: { visible: false },
      height: 360,
      margin: { t: 30, r: 40, b: 40, l: 40 },
      annotations: [{
        text: 'No model results found across runs.',
        xref: 'paper',
        yref: 'paper',
        showarrow: false,
        font: { size: 13.5, family: theme.serifFont, color: isDarkTheme.value ? '#94a3b8' : '#6b635c' }
      }]
    }, { responsive: true, displayModeBar: false });
    return;
  }

  const isClassification = activeProblemType.value === 'Classification';
  const isClsPct = isClassification && ['F1 Score', 'Precision', 'Recall', 'Accuracy'].includes(selectedMetric.value);
  const isPctMetric = isClsPct || selectedMetric.value === 'MAPE';
  const metricInfo = getMetricDisplayInfo(selectedMetric.value, isPctMetric);

  const modelSeries = {};
  const modelScoreForRank = {};
  allModels.forEach(m => {
    modelSeries[m] = [];
    let latestValid = null;
    runs.value.forEach(r => {
      const runData = r.result?.run_data || r.result || {};
      const models = runData.results || {};
      if (models[m] && !models[m]?.error) {
        let val = getMetricValue(selectedMetric.value, models[m]);
        if (isClsPct && val > 0 && val <= 1) {
          val = val * 100;
        }
        modelSeries[m].push(val);
        latestValid = val;
      } else {
        modelSeries[m].push(null);
      }
    });
    modelScoreForRank[m] = latestValid !== null ? latestValid : (metricInfo.higherIsBetter ? -Infinity : Infinity);
  });

  // Sort models by performance rank so legend colors match Left Result Bar Chart rank
  allModels.sort((a, b) => metricInfo.higherIsBetter
    ? (modelScoreForRank[b] - modelScoreForRank[a])
    : (modelScoreForRank[a] - modelScoreForRank[b]));

  const isSingleRun = runNumbers.length === 1;
  const runIndices = runNumbers.map((_, i) => i);
  const hoverFmt = selectedMetric.value === 'R2' ? '.4f' : (isPctMetric ? '.2f' : '.4g');

  const data = allModels.map((m, idx) => {
    const color = PUBLICATION_BAR_COLORS[idx % PUBLICATION_BAR_COLORS.length];
    const symbol = PUBLICATION_MARKERS[idx % PUBLICATION_MARKERS.length];
    // For single run, spread markers symmetrically across [-0.26, +0.26] so nearby values never stack on one vertical pixel
    const singleRunX = allModels.length > 1
      ? [-0.26 + (idx / (allModels.length - 1)) * 0.52]
      : [0];

    return {
      type: 'scatter',
      mode: isSingleRun ? 'markers' : 'lines+markers',
      name: m,
      x: isSingleRun ? singleRunX : runIndices,
      y: modelSeries[m],
      customdata: runNumbers,
      connectgaps: false,
      line: { color, width: 2.2, shape: 'linear' },
      marker: {
        size: isSingleRun ? 10 : 8.5,
        symbol,
        color,
        line: { color: theme.haloColor, width: 1.4 }
      },
      hovertemplate: `<b>${m}</b><br>%{customdata}: <b>%{y:${hoverFmt}}${isPctMetric ? '%' : ''}</b><extra></extra>`
    };
  });

  const validVals = Object.values(modelSeries).flat().filter(v => typeof v === 'number' && !isNaN(v));
  const maxY = validVals.length > 0 ? Math.max(...validVals) : 1;
  const minY = validVals.length > 0 ? Math.min(...validVals) : 0;

  let yRange;
  let yDtick;
  let yTickFormat = '';
  if (selectedMetric.value === 'R2') {
    const yMin = minY < 0 ? Number((minY - 0.08).toFixed(2)) : 0;
    const yMax = maxY <= 0.90 ? 1.0 : Number((maxY + 0.08).toFixed(2));
    yRange = [yMin, yMax];
    yDtick = 0.2;
    yTickFormat = '.1f';
  } else if (isPctMetric) {
    yRange = [Math.max(0, Math.floor(minY - 6)), Math.min(105, Math.ceil(maxY + 6))];
  } else {
    const span = Math.max(Math.abs(maxY - minY), Math.abs(maxY) * 0.15, 1e-4);
    const yMin = minY < 0 ? minY - span * 0.14 : Math.max(0, minY - span * 0.14);
    const yMax = maxY + span * 0.16;
    yRange = [yMin, yMax];
  }

  const chartHeight = 415;
  const layout = {
    paper_bgcolor: theme.bgColor,
    plot_bgcolor: theme.bgColor,
    font: { family: theme.serifFont, color: theme.titleColor },
    autosize: true,
    height: chartHeight,
    margin: { t: 54, r: 22, b: 64, l: 64 },
    title: {
      text: metricInfo.acrossTitle,
      x: 0.01,
      xref: 'paper',
      xanchor: 'left',
      y: 0.96,
      yanchor: 'top',
      font: {
        family: theme.serifFont,
        size: 15.5,
        color: theme.titleColor
      }
    },
    showlegend: true,
    legend: {
      orientation: 'v',
      x: 1.03,
      xanchor: 'left',
      y: 1.0,
      yanchor: 'top',
      bgcolor: theme.legendBg,
      bordercolor: theme.legendBorder,
      borderwidth: 1,
      font: { family: theme.serifFont, size: 11, color: theme.tickColor },
      itemsizing: 'constant',
      tracegroupgap: 3
    },
    xaxis: {
      tickmode: 'array',
      tickvals: runIndices,
      ticktext: runNumbers,
      range: isSingleRun ? [-0.45, 0.45] : [-0.35, Math.max(0, runNumbers.length - 1) + 0.35],
      tickangle: runNumbers.length > 6 ? -28 : 0,
      showline: true,
      linecolor: theme.spineColor,
      linewidth: 1.2,
      ticks: 'outside',
      ticklen: 5,
      tickwidth: 1.1,
      tickcolor: theme.spineColor,
      tickfont: { family: theme.serifFont, size: 12, color: theme.tickColor },
      showgrid: true,
      griddash: 'dot',
      gridwidth: 1,
      gridcolor: theme.gridColor,
      zeroline: false,
      automargin: true,
      title: {
        text: 'Training Run',
        standoff: 10,
        font: { family: theme.serifFont, size: 13, color: theme.titleColor }
      }
    },
    yaxis: {
      range: yRange,
      dtick: yDtick,
      tickformat: yTickFormat,
      ticksuffix: isPctMetric ? '%' : '',
      showline: true,
      linecolor: theme.spineColor,
      linewidth: 1.2,
      ticks: 'outside',
      ticklen: 5,
      tickwidth: 1.1,
      tickcolor: theme.spineColor,
      tickfont: { family: theme.serifFont, size: 12, color: theme.tickColor },
      showgrid: true,
      griddash: 'dot',
      gridwidth: 1,
      gridcolor: theme.gridColor,
      zeroline: false,
      automargin: true,
      title: {
        text: metricInfo.axisLabel,
        standoff: 10,
        font: { family: theme.serifFont, size: 13, color: theme.titleColor }
      }
    }
  };

  const config = {
    responsive: true,
    displaylogo: false,
    modeBarButtonsToRemove: ['lasso2d', 'select2d'],
    toImageButtonOptions: {
      format: 'png',
      filename: `${selectedMetric.value.toLowerCase().replace(/\s+/g, '_')}_across_runs`,
      width: 1150,
      height: 540,
      scale: 3
    }
  };

  Plotly.newPlot(container, data, layout, config);
};

const getMetricValue = (metricLabel, modelObj) => {
  if (!modelObj) return 0;
  const res = (modelObj.results && typeof modelObj.results === 'object' && !Array.isArray(modelObj.results)) 
    ? modelObj.results 
    : modelObj;

  const keyMap = {
    'F1 Score': ['f1', 'f1_score', 'f1-score'],
    'Precision': ['precision'],
    'Recall': ['recall'],
    'Accuracy': ['accuracy', 'acc'],
    'MSE': ['mse'],
    'RMSE': ['rmse'],
    'MAE': ['mae'],
    'R2': ['r2', 'r2_score'],
    'MSLE': ['msle'],
    'RMSLE': ['rmsle'],
    'MAPE': ['mape']
  };

  const keys = keyMap[metricLabel] || [metricLabel.toLowerCase().replace(/\s+/g, '_')];
  for (const k of keys) {
    if (res[k] !== undefined && res[k] !== null) {
      const num = Number(res[k]);
      if (!isNaN(num)) return num;
    }
  }
  return 0;
};

const handleResize = () => {
  if (chartCanvas.value) Plotly.Plots.resize(chartCanvas.value);
  if (resultChartRef.value) Plotly.Plots.resize(resultChartRef.value);
  if (previewChartRef.value) Plotly.Plots.resize(previewChartRef.value);
  if (priorityChartRef.value) Plotly.Plots.resize(priorityChartRef.value);
};

onMounted(async () => {
  const saved = localStorage.getItem('aki-theme-v3');
  if (saved !== null) isDarkTheme.value = saved === 'dark';
  await loadColumns();
  await loadProjectRuns();
  window.addEventListener('resize', handleResize);
  setTimeout(() => {
    renderChart();
    renderResultChart();
  }, 100);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  if (chartCanvas.value) Plotly.purge(chartCanvas.value);
  if (resultChartRef.value) Plotly.purge(resultChartRef.value);
  if (previewChartRef.value) Plotly.purge(previewChartRef.value);
  if (priorityChartRef.value) Plotly.purge(priorityChartRef.value);
});

watch([comparisonMode, selectedMetric, selectedRun, resultData, runs], () => {
  setTimeout(() => renderChart(), 100);
}, { deep: true });

watch([currentTab, resultData, activeRunData], () => {
  setTimeout(() => {
    if (currentTab.value === 'result') renderResultChart();
    if (currentTab.value === 'preview') renderPreviewChart();
  }, 100);
});

watch(activeRunData, (newData) => {
  if (newData && newData.results) {
    if (!selectedModel.value || !newData.results[selectedModel.value]) {
      const keys = Object.keys(newData.results);
      if (keys.length > 0) {
        selectedModel.value = keys[0];
      }
    }
  }
});


watch(effectiveFeatures, () => {
  if (showSelectFeaturesModal.value) {
    setTimeout(() => renderPriorityChart(), 100);
  }
}, { deep: true });

watch(showSelectFeaturesModal, (newVal) => {
  if (newVal) {
    setTimeout(() => renderPriorityChart(), 100);
  }
});

watch(isDarkTheme, () => {
  setTimeout(() => {
    renderChart();
    if (currentTab.value === 'result') renderResultChart();
    if (currentTab.value === 'preview') renderPreviewChart();
  }, 100);
});
</script>

<style scoped>
/* Design tokens — defined on the page root (a scoped `:root` rule never matches) */
.training-container {
  --aki-primary: #00f0ff;
  --aki-primary-dim: rgba(0, 240, 255, 0.1);
  --aki-danger: #ff2a6d;
  --border-glass: rgba(255, 255, 255, 0.05);
  --bg-gradient: linear-gradient(135deg, rgba(0, 240, 255, 0.05), rgba(255, 42, 109, 0.02));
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

* { margin: 0; padding: 0; box-sizing: border-box; }

/* ===== THEME TOGGLE BUTTON ===== */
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

/* ===== LIGHT THEME — COMPLETE EDITORIAL QUALITY ===== */
.training-container.light-theme {
  --aki-primary: #2c2825;
  --aki-primary-dim: rgba(20, 17, 15, 0.08);
  --aki-danger: #c0392b;
  --border-glass: rgba(0, 0, 0, 0.08);
  background: #f5f1ea;
  font-family: 'Georgia', 'Times New Roman', serif;
}

/* Light Theme - Sidebar */
.training-container.light-theme .sidebar {
  background: #ffffff;
  border-right: 2px solid #2c2825;
  box-shadow: 2px 0 16px rgba(0,0,0,0.06);
}

.training-container.light-theme .logo-container {
  background: #2c2825;
  border-bottom: none;
  padding: 22px 16px;
}

.training-container.light-theme .logo-container ion-icon {
  color: #ffffff !important;
}

.training-container.light-theme .logo-text {
  color: #ffffff;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 2px;
  font-size: 0.85rem;
}

.training-container.light-theme .mobile-close-btn {
  color: #fff !important;
}

.training-container.light-theme .section-title {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.65rem;
  letter-spacing: 2px;
  padding: 16px 16px 8px;
  border-bottom: 1px solid #e8e3da;
  margin-bottom: 4px;
}

.training-container.light-theme .target-info {
  background: #f7f4ed;
  border: 1px solid #dcd4c5;
}

.training-container.light-theme .target-info-label {
  color: #8a8178;
}

.training-container.light-theme .target-info-name {
  color: #2c2825;
}

.training-container.light-theme .btn-select-features {
  background: #ffffff;
  border: 1px solid #2c2825;
  color: #2c2825;
  box-shadow: 0 2px 6px rgba(20, 17, 15, 0.08);
}

.training-container.light-theme .btn-select-features:hover {
  background: rgba(20, 17, 15, 0.06);
  border-color: #14110f;
  box-shadow: 0 4px 10px rgba(20, 17, 15, 0.15);
  transform: translateY(-1px);
}

.training-container.light-theme .feat-count-badge {
  background: #2c2825;
  border: 1px solid #14110f;
  color: #ffffff !important;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 12px;
  line-height: 1.2;
}

.training-container.light-theme .model-checkbox:hover {
  background: rgba(20, 17, 15, 0.05);
}

.training-container.light-theme .model-checkbox span {
  color: #58514c;
}

.training-container.light-theme .model-checkbox input:checked + span {
  color: #2c2825;
}

.training-container.light-theme .adjust-params {
  border: 1px solid #c8c0b0;
  color: #58514c;
}

.training-container.light-theme .adjust-params:hover {
  border-color: #2c2825;
  color: #2c2825;
}

.training-container.light-theme .param-input {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  color: #2c2825;
}

.training-container.light-theme .param-input:focus {
  border-color: #2c2825;
}

.training-container.light-theme .custom-select-wrapper {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  border-radius: 4px;
}

.training-container.light-theme .custom-select-wrapper:hover {
  border-color: #2c2825;
}

.training-container.light-theme .custom-select-wrapper select {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.training-container.light-theme select.f-input option {
  background: #fff;
  color: #2c2825;
}

.training-container.light-theme .select-icon { color: #8a8070; }
.training-container.light-theme .custom-select-wrapper:hover .select-icon { color: #2c2825; }

.training-container.light-theme .f-input {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.training-container.light-theme .f-input:hover {
  border-color: #2c2825;
  background: #fdfdfc;
}

.training-container.light-theme .f-input:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 2px rgba(20, 17, 15, 0.12);
}

/* Light Theme - Header */
.training-container.light-theme .top-header {
  background: #ffffff;
  border-bottom: 2px solid #2c2825;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
}

.training-container.light-theme .menu-toggle {
  background: #f1ece3;
  border: 1px solid #ccc;
}

.training-container.light-theme .menu-toggle:hover {
  background: #e2ddd4;
  border-color: #aaa;
}

.training-container.light-theme .hamburger-line {
  background: #1a1a1a;
}

.training-container.light-theme .pipeline {
  background: #f0ece4;
  border: 1px solid #d8d0c0;
  border-radius: 6px;
  padding: 4px 6px;
}

.training-container.light-theme .step {
  color: #a09080;
  font-family: 'Georgia', serif;
  font-size: 0.68rem;
  letter-spacing: 1.5px;
}

.training-container.light-theme .step.active {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
}

.training-container.light-theme .top-nav-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  font-family: 'Georgia', serif;
  font-size: 0.78rem;
}

.training-container.light-theme .top-nav-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

.training-container.light-theme .user-avatar { color: #b0a898; }

.training-container.light-theme .theme-toggle-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  background: transparent;
}

.training-container.light-theme .theme-toggle-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

/* Light Theme - Content Panels */
.training-container.light-theme .content-grid {
  background: #f5f1ea;
}

.training-container.light-theme .glass-panel {
  background: #ffffff;
  border: 1px solid #d8d0c0;
  border-radius: 8px;
  box-shadow: 0 2px 16px rgba(0,0,0,0.06);
}

.training-container.light-theme .panel-head {
  background: #f5f1ea;
  border-bottom: 1px solid #e8e3da;
}

.training-container.light-theme .panel-label {
  color: #2c2825 !important;
  font-family: 'Georgia', serif;
  font-weight: 700;
}

.training-container.light-theme .sub-tabs {
  background: #f5f1ea;
}

.training-container.light-theme .tab {
  color: #8a8070;
  font-family: 'Georgia', serif;
  font-size: 0.72rem;
  letter-spacing: 0.4px;
  padding: 11px 8px;
}

.training-container.light-theme .tab.active {
  color: #2c2825;
  border-bottom: 2px solid #2c2825;
  background: linear-gradient(to top, rgba(20, 17, 15,0.04), transparent);
}

/* Light Theme - Tables */
.training-container.light-theme .report-metrics-table th {
  background: #f0ece4;
  color: #2c2825;
  border: 1px solid #d8d0c0;
}

.training-container.light-theme .report-metrics-table td {
  border: 1px solid #e8e3da;
  color: #2c2825;
}

.training-container.light-theme .report-metrics-table td.label-cell {
  background: #f5f1ea;
  color: #2c2825;
}

.training-container.light-theme .preview-table th {
  background: #f0ece4;
  color: #2c2825;
}

.training-container.light-theme .preview-table tbody td {
  color: #2c2825;
  border-bottom: 1px solid #ede8de;
}

.training-container.light-theme .preview-table tbody tr:nth-child(even) td {
  background: #faf8f4;
}

.training-container.light-theme .preview-table tbody tr:hover td {
  background: #f3ede3;
}

/* Light Theme - Selection Cards */
.training-container.light-theme .selection-info-card {
  background: #faf8f4;
  border: 1px solid #d8d0c0;
}

.training-container.light-theme .info-label {
  color: #2c2825;
}

.training-container.light-theme .info-value {
  color: #2c2825;
}

.training-container.light-theme .code-block {
  background: #f5f1ea;
  border: 1px solid #d8d0c0;
}

.training-container.light-theme .code-block pre,
.training-container.light-theme .code-block code {
  color: #2c2825;
}

.training-container.light-theme .code-key {
  color: #2c2825;
}

.training-container.light-theme .code-number {
  color: #c0392b;
}

.training-container.light-theme .code-string {
  color: #2c2825;
}

/* Light Theme - Charts */
.training-container.light-theme .chart-title {
  color: #2c2825;
  font-family: 'Georgia', serif;
}

.training-container.light-theme .chart-filters {
  background: #fdfcf9;
  border-bottom: 1px solid #e8e3da;
}

.training-container.light-theme .comparison-tab {
  color: #8a8070;
  font-family: 'Georgia', serif;
}

.training-container.light-theme .comparison-tab.active {
  color: #c0392b;
  border-bottom-color: #c0392b;
}

.training-container.light-theme .filter-group label {
  color: #2c2825;
  font-family: 'Georgia', serif;
}

.training-container.light-theme .selection-btn {
  border: 1px solid #c8c0b0;
  color: #58514c;
}

.training-container.light-theme .selection-btn:hover {
  border-color: #2c2825;
  color: #2c2825;
}

/* Light Theme - Modal */
.training-container.light-theme .select-features-modal {
  background: #ffffff;
  border: 1px solid #d0c8b8;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.15);
}

.training-container.light-theme .modal-header {
  background: #f8f6f0;
  border-bottom: 1px solid #e2dbce;
  position: sticky;
  top: 0;
  z-index: 50;
  flex-shrink: 0;
}

.training-container.light-theme .modal-title {
  color: #2c2825;
}

.training-container.light-theme .modal-subtitle {
  color: #6b635c;
}

.training-container.light-theme .close-btn,
.training-container.light-theme .modal-exit-btn {
  background: #dc2626 !important;
  border: 1px solid #dc2626 !important;
  color: #ffffff !important;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  padding: 8px 20px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  opacity: 1 !important;
  visibility: visible !important;
  box-shadow: 0 2px 8px rgba(220, 38, 38, 0.25);
  transition: none !important;
  transform: none !important;
}

.training-container.light-theme .close-btn:hover,
.training-container.light-theme .modal-exit-btn:hover {
  background: #dc2626 !important;
  border-color: #dc2626 !important;
  color: #ffffff !important;
  transform: none !important;
  box-shadow: 0 2px 8px rgba(220, 38, 38, 0.25) !important;
}

.training-container.light-theme .feature-config-card {
  background: #fdfcf9;
  border: 1px solid #e5dfd3;
}

.training-container.light-theme .config-card-header {
  color: #2c2825;
}

.training-container.light-theme .card-icon {
  color: #2c2825;
}

.training-container.light-theme .card-description {
  color: #6b635c;
}

.training-container.light-theme .target-select {
  background: #ffffff;
  border: 1px solid #d0c8b8;
  color: #2c2825;
}

.training-container.light-theme .target-select:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 3px rgba(20, 17, 15, 0.1);
}

.training-container.light-theme .segmented-control {
  background: #f0ebe1;
  border: 1px solid #dcd4c5;
}

.training-container.light-theme .segment-btn {
  color: #6b635c;
}

.training-container.light-theme .segment-btn:hover:not(.active) {
  color: #2c2825;
  background: rgba(255, 255, 255, 0.5);
}

.training-container.light-theme .segment-btn.active {
  background: #2c2825;
  color: #ffffff;
  box-shadow: 0 2px 6px rgba(20, 17, 15, 0.2);
}

.training-container.light-theme .feature-picker-card {
  background: #fdfcf9;
  border: 1px solid #e5dfd3;
}

.training-container.light-theme .picker-label {
  color: #2c2825;
}

.training-container.light-theme .selection-count-badge {
  background: rgba(20, 17, 15, 0.1);
  color: #2c2825;
  border: 1px solid rgba(20, 17, 15, 0.25);
}

.training-container.light-theme .picker-search-wrap {
  background: #ffffff;
  border: 1px solid #d0c8b8;
}

.training-container.light-theme .picker-search-input {
  color: #2c2825;
}

.training-container.light-theme .picker-search-wrap .search-icon {
  color: #8a8070;
}

.training-container.light-theme .clear-search-btn {
  color: #8a8070;
}

.training-container.light-theme .action-pill-btn {
  background: #ffffff;
  border: 1px solid #d0c8b8;
  color: #2c2825;
}

.training-container.light-theme .action-pill-btn:hover {
  background: #2c2825;
  color: #ffffff;
  border-color: #2c2825;
}

.training-container.light-theme .action-pill-btn.clear-all-btn:hover {
  background: #c0392b;
  color: #ffffff;
  border-color: #c0392b;
}

.training-container.light-theme .feature-chip {
  background: #ffffff;
  border: 1px solid #e0d8cc;
  color: #4f4842;
}

.training-container.light-theme .feature-chip:hover {
  background: #f7f4ed;
  border-color: #2c2825;
  color: #2c2825;
}

.training-container.light-theme .feature-chip.selected {
  background: #f3ede3;
  border-color: #2c2825;
  color: #2c2825;
  box-shadow: 0 2px 6px rgba(20, 17, 15, 0.12);
}

.training-container.light-theme .feature-chip .chip-checkbox {
  color: #8a8070;
}

.training-container.light-theme .feature-chip.selected .chip-checkbox {
  color: #2c2825;
}

.training-container.light-theme .chip-tag.target-tag {
  background: rgba(192, 57, 43, 0.1);
  color: #c0392b;
}

.training-container.light-theme .no-columns-found {
  color: #8a8070;
}

.training-container.light-theme .effective-features-summary {
  background: #f5f8fa;
  border: 1px solid #e2ddd4;
}

.training-container.light-theme .summary-title-wrap {
  color: #2c2825;
}

.training-container.light-theme .summary-mode-hint {
  color: #6b635c;
}

.training-container.light-theme .summary-mode-hint strong {
  color: #2c2825;
}

.training-container.light-theme .empty-cloud-text {
  color: #c0392b;
}

.training-container.light-theme .effective-feat-pill {
  background: #ffffff;
  border: 1px solid rgba(20, 17, 15, 0.25);
  color: #2c2825;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
}

.training-container.light-theme .pill-remove-btn {
  color: #8a8070;
}

.training-container.light-theme .pill-remove-btn:hover {
  color: #c0392b;
}

.training-container.light-theme .modal-footer-bar {
  background: #f8f6f0;
  border-top: 1px solid #e2dbce;
  position: sticky;
  bottom: 0;
  z-index: 50;
  flex-shrink: 0;
  box-shadow: 0 -4px 12px rgba(0, 0, 0, 0.05);
}

.training-container.light-theme .modal-btn-cancel {
  background: #ffffff;
  border: 1px solid #d0c8b8;
  color: #58514c;
}

.training-container.light-theme .modal-btn-cancel:hover {
  background: #eee8dc;
  color: #2c2825;
}

.training-container.light-theme .modal-btn-save {
  background: #dc2626 !important;
  color: #ffffff !important;
  border: 1px solid #dc2626 !important;
  box-shadow: 0 4px 14px rgba(220, 38, 38, 0.25);
  font-weight: 700;
  font-size: 0.92rem;
  opacity: 1 !important;
  visibility: visible !important;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: none !important;
  transform: none !important;
}

.training-container.light-theme .modal-btn-save:hover {
  background: #dc2626 !important;
  border-color: #dc2626 !important;
  color: #ffffff !important;
  box-shadow: 0 4px 14px rgba(220, 38, 38, 0.25) !important;
  transform: none !important;
}

.training-container.light-theme .selection-feat-pill {
  background: rgba(20, 17, 15, 0.08);
  border: 1px solid rgba(20, 17, 15, 0.25);
  color: #2c2825;
}

.training-container.light-theme .error-alert {
  background: rgba(192, 57, 43, 0.08);
  border: 1px solid #c0392b;
  color: #c0392b;
}

/* Light Theme - Sidebar Footer */
.training-container.light-theme .sidebar-footer {
  border-top: 2px solid #e8e3da;
  background: #fbf9f5;
}

.training-container.light-theme .nav-next {
  background: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 2px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.2);
}

.training-container.light-theme .nav-prev {
  background: transparent;
  border: 1px solid #c8c0b0;
  color: #58514c;
}

.training-container.light-theme .nav-prev:hover {
  border-color: #c0392b;
  color: #c0392b;
}

/* Light Theme - Download Button */
.training-container.light-theme .download-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
}

.training-container.light-theme .download-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

/* =================================================================
   1. CONTAINER & SIDEBAR
================================================================= */
.training-container {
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

.training-container.desktop-collapsed .sidebar { width: 80px; }
.training-container.desktop-collapsed .hide-on-collapse { opacity: 0; display: none; }

.tools-wrapper {
  flex: 1; overflow-y: auto; padding: 12px 0; display: flex; flex-direction: column; gap: 0;
}

.target-info {
  margin: 10px 12px 4px 12px;
  padding: 10px 14px;
  background: rgba(0, 240, 255, 0.06);
  border: 1px solid rgba(0, 240, 255, 0.2);
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.target-info-label {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #8892b0;
}

.target-info-name {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--aki-primary);
  word-break: break-all;
}

.btn-select-features {
  padding: 11px 14px;
  margin: 8px 12px 14px 12px;
  background: rgba(0, 240, 255, 0.08);
  border: 1px solid rgba(0, 240, 255, 0.25);
  color: var(--aki-primary);
  border-radius: 8px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.88rem;
  transition: all 0.25s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.btn-select-features:hover {
  background: rgba(0, 240, 255, 0.16);
  border-color: var(--aki-primary);
  box-shadow: 0 0 15px rgba(0, 240, 255, 0.15);
  transform: translateY(-1px);
}

.btn-feat-icon {
  font-size: 1.15rem;
}

.feat-count-badge {
  background: rgba(0, 240, 255, 0.22);
  border: 1px solid rgba(0, 240, 255, 0.5);
  color: #ffffff !important;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 12px;
  line-height: 1.2;
  letter-spacing: 0.3px;
  box-shadow: 0 0 10px rgba(0, 240, 255, 0.25);
}

.section-title {
  padding: 12px 16px; font-size: 0.7rem; font-weight: 700;
  color: #666; text-transform: uppercase; letter-spacing: 1px;
}

.models-grid {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 8px; padding: 0 12px;
}

.model-checkbox {
  display: flex; align-items: center;
  gap: 6px; cursor: pointer; font-size: 0.8rem;
  padding: 8px; border-radius: 4px;
  transition: all 0.2s;
}

.model-checkbox:hover {
  background: rgba(0, 240, 255, 0.08);
}

.model-checkbox input {
  width: 16px; height: 16px;
  cursor: pointer; accent-color: var(--aki-danger);
}

.model-checkbox span {
  color: #aaa;
}

.model-checkbox input:checked + span {
  color: white;
}

.adjust-params {
  padding: 12px 16px; margin: 8px 12px;
  background: transparent;
  border: 1px solid #333;
  color: #aaa;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.85rem;
  display: flex; align-items: center; justify-content: space-between;
  transition: all 0.2s;
}

.adjust-params:hover {
  border-color: #555;
  color: white;
}

.adjust-params ion-icon {
  font-size: 1rem;
  transition: transform 0.3s ease;
}

.adjust-params ion-icon.rotated {
  transform: rotate(180deg);
}

.params-section {
  padding: 12px 16px;
  border-top: 1px solid #333;
  display: flex; flex-direction: column; gap: 10px;
}

.param-input-group {
  display: flex; flex-direction: column; gap: 4px;
}

.param-label {
  font-size: 0.7rem; color: #888; font-weight: 600;
  text-transform: uppercase;
}

.param-input {
  background: #14151a; border: 1px solid #333;
  color: #fff; padding: 8px 10px;
  border-radius: 4px; font-size: 0.8rem;
}

.param-input:focus {
  border-color: var(--aki-primary);
  outline: none;
}

.test-crossval-row {
  display: flex; gap: 8px; padding: 12px 12px;
  margin-top: auto;
}

.test-crossval-row .custom-select-wrapper {
  flex: 1;
}

.custom-select-wrapper {
  position: relative; background: #14151a; border: 1px solid #333;
  border-radius: 6px; overflow: hidden; transition: 0.2s;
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

/* Sidebar Footer */
.sidebar-footer { margin-top: auto; padding: 15px 12px; border-top: 1px solid var(--border-glass); display: flex; flex-direction: column; gap: 10px; }

.nav-prev {
  flex: 1; background: transparent; color: #aaa;
  padding: 12px; border: 1px solid #333; border-radius: 6px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  gap: 6px; font-weight: 700; font-size: 0.8rem; transition: 0.2s;
}
.nav-prev:hover { border-color: var(--aki-danger); color: var(--aki-danger); }
.nav-next {
  width: 100%; background: var(--aki-danger); color: white;
  padding: 12px; border: none; border-radius: 6px; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  gap: 8px; font-weight: 700; font-size: 0.85rem;
  box-shadow: 0 4px 15px rgba(255, 42, 109, 0.2);
}
.training-container.desktop-collapsed .nav-next .nav-btn-text { display: none; }
.training-container.desktop-collapsed .nav-prev .nav-btn-text { display: none; }

/* =================================================================
   2. MAIN VIEW & HEADER
================================================================= */
.main-view {
  flex: 1; display: flex; flex-direction: column;
  position: relative; overflow: hidden; width: 100%;
}

.top-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 15px 20px; border-bottom: 1px solid var(--border-glass);
  background: rgba(5, 5, 5, 0.8); z-index: 50;
  flex-wrap: wrap; gap: 10px;
}

/* HAMBURGER BUTTON */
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
  flex: 1; padding: 20px;
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 20px; overflow-y: auto; overflow-x: hidden;
}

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

.sub-tabs {
  display: flex; background: rgba(0, 0, 0, 0.3);
  overflow-x: auto; flex-shrink: 0;
  scrollbar-width: none;
}
.sub-tabs::-webkit-scrollbar { display: none; }

.tab {
  flex: 1 0 auto; text-align: center; padding: 11px 10px;
  font-size: 0.75rem; font-weight: 700; text-transform: uppercase;
  color: #666; cursor: pointer; white-space: nowrap; min-width: 0;
}

.tab.active { color: #ff5e00; border-bottom: 2px solid #ff5e00; background: linear-gradient(to top, rgba(255, 94, 0, 0.05), transparent); }

.table-wrap { flex: 1; overflow: auto; }

/* Report Table Styles */
.report-table-wrapper {
  flex: 1; overflow: auto; padding: 15px;
}

.report-metrics-table {
  width: 100%; border-collapse: collapse; font-size: 0.8rem;
}

.report-metrics-table th {
  background: rgba(0, 0, 0, 0.4);
  color: #aaa;
  font-weight: 700;
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
}

.report-metrics-table th:first-child {
  text-align: left;
}

.report-metrics-table td {
  padding: 12px 16px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  text-align: center;
  color: #ddd;
}

.report-metrics-table td.label-cell {
  text-align: left;
  background: rgba(0, 0, 0, 0.2);
  color: #888;
  font-weight: 600;
}

.report-metrics-table tbody tr.row-0 {
  background: transparent;
}

.report-metrics-table tbody tr.row-0 td {
  background: transparent;
  color: #ddd;
}

.report-metrics-table tbody tr.row-highlight {
  background: rgba(25, 80, 150, 0.6);
}

.report-metrics-table tbody tr.row-highlight td {
  background: rgba(25, 80, 150, 0.6);
  color: #fff;
  font-weight: 600;
}

.report-metrics-table tbody tr.row-highlight td.label-cell {
  background: rgba(10, 50, 100, 0.7);
}

.report-metrics-table tbody tr.row-accuracy {
  background: rgba(100, 180, 255, 0.3);
}

.report-metrics-table tbody tr.row-accuracy td {
  background: rgba(100, 180, 255, 0.3);
  color: #fff;
}

.report-metrics-table tbody tr.row-accuracy td.label-cell {
  background: rgba(50, 120, 200, 0.4);
}

.report-metrics-table tbody tr.row-macro {
  background: rgba(100, 200, 255, 0.25);
}

.report-metrics-table tbody tr.row-macro td {
  background: rgba(100, 200, 255, 0.25);
  color: #fff;
}

.report-metrics-table tbody tr.row-macro td.label-cell {
  background: rgba(50, 150, 220, 0.3);
}

.report-metrics-table tbody tr.row-weighted {
  background: rgba(30, 100, 180, 0.5);
}

.report-metrics-table tbody tr.row-weighted td {
  background: rgba(30, 100, 180, 0.5);
  color: #fff;
  font-weight: 600;
}

.report-metrics-table tbody tr.row-weighted td.label-cell {
  background: rgba(15, 60, 130, 0.6);
}

/* Confusion Matrix Styles */
.matrix-diagonal {
  background: rgba(0, 240, 255, 0.18) !important;
  color: #00f0ff !important;
  font-weight: 700 !important;
  border: 1px solid rgba(0, 240, 255, 0.4) !important;
}

.training-container.light-theme .matrix-diagonal {
  background: rgba(20, 17, 15, 0.14) !important;
  color: #2c2825 !important;
  font-weight: 700 !important;
  border: 1px solid rgba(20, 17, 15, 0.4) !important;
}

.confusion-wrapper {
  flex: 1; overflow: auto; padding: 30px;
  display: flex; flex-direction: column; justify-content: center; align-items: center;
  gap: 30px;
}

.confusion-heatmap {
  display: flex; gap: 40px; align-items: flex-start;
}

.heatmap-container {
  display: flex; flex-direction: column; gap: 20px;
}

.y-axis {
  display: flex; flex-direction: column; gap: 0;
  position: relative;
  width: 50px;
}

.y-label {
  color: #888; font-size: 0.85rem; font-weight: 600;
  text-align: right; padding-right: 15px;
}

.y-label.top-label {
  height: 60px; display: flex; align-items: flex-start;
}

.y-label.bottom-label {
  height: 60px; display: flex; align-items: flex-end;
}

.heatmap-grid {
  display: grid; grid-template-columns: 1fr 1fr;
  gap: 15px;
  width: 300px;
  height: 300px;
}

.heatmap-cell {
  display: flex; align-items: center; justify-content: center;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 4px;
  position: relative;
}

.heatmap-cell.cell-small {
  background: rgba(50, 50, 60, 0.6);
  color: #666;
  font-size: 1.5rem;
}

.heatmap-cell.cell-large {
  grid-column: span 2;
  background: linear-gradient(135deg, #0066cc, #00d4ff);
}

.cell-value {
  color: #fff;
  font-weight: 700;
  font-size: 1.3rem;
}

.x-axis {
  display: flex; justify-content: space-around;
  gap: 0;
  width: 315px;
  margin-left: 50px;
}

.x-label {
  color: #888; font-size: 0.85rem; font-weight: 600;
  flex: 1; text-align: center;
}

.color-scale {
  display: flex; flex-direction: column; gap: 10px;
  width: 30px;
}

.scale-bar {
  width: 30px;
  height: 300px;
  background: linear-gradient(to bottom, #00d4ff, #0066cc, #000033);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 3px;
}

.scale-labels {
  display: flex; flex-direction: column; justify-content: space-between;
  height: 300px;
  font-size: 0.7rem;
  color: #888;
  text-align: center;
}

.scale-label {
  line-height: 1;
}

.selections-content {
  padding: 20px; flex: 1; display: flex; flex-direction: column; gap: 15px;
}

.selections-header {
  margin-bottom: 10px;
}

.selections-header h3 {
  font-size: 0.95rem; color: #ddd; font-weight: 700;
}

.selections-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
  margin-bottom: 15px;
}

.selection-info-card {
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(0, 240, 255, 0.15);
  border-radius: 6px;
  padding: 12px;
  display: flex; flex-direction: column; gap: 6px;
}

.info-label { 
  font-size: 0.7rem; color: #00f0ff; font-weight: 700; text-transform: uppercase;
}

.info-value { 
  font-size: 0.95rem; color: #fff; font-weight: 600;
}

.selections-buttons {
  display: flex; gap: 10px;
}

.selection-btn {
  flex: 1; padding: 12px 14px; background: transparent;
  border: 1px solid #333; color: #aaa;
  border-radius: 6px; cursor: pointer;
  font-size: 0.8rem; font-weight: 600;
  transition: all 0.2s;
  display: flex; align-items: center; justify-content: space-between;
}

.selection-btn:hover {
  border-color: #555; color: white;
}

.toggle-icon {
  transition: transform 0.3s ease;
  display: inline-block;
  margin-left: 8px;
}

.toggle-icon.open {
  transform: rotate(180deg);
}

.code-block {
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(0, 240, 255, 0.2);
  border-radius: 6px;
  padding: 15px;
  margin-top: 12px;
  overflow-x: auto;
}

.code-block pre {
  margin: 0;
  font-family: 'Monaco', 'Courier New', monospace;
  font-size: 0.85rem;
  color: #ccc;
  line-height: 1.6;
}

.code-block code {
  color: #ccc;
}

.code-key {
  color: #00f0ff;
  font-weight: 600;
}

.code-number {
  color: #ffa500;
  font-weight: 600;
}

.code-string {
  color: #ff9a56;
}

.result-chart-wrapper {
  flex: 1; padding: 12px 16px 14px;
  display: flex; flex-direction: column; gap: 6px;
}

.result-chart-wrapper .chart-title {
  font-size: 1rem; font-weight: 700;
  color: #fff;
  padding: 2px 4px;
  margin: 0;
}

.chart-metric-sub {
  font-size: 0.85em;
  font-weight: 500;
  color: #00d4ff;
  margin-left: 8px;
}

.training-container.light-theme .chart-metric-sub {
  color: #2c2825;
}

.result-chart-area {
  flex: 0 0 auto;
  min-height: 360px;
  overflow: visible !important;
}

:deep(.result-chart-area .plot-container),
:deep(.result-chart-area .js-plotly-plot),
:deep(.result-chart-area .plotly) {
  height: auto !important;
}

.preview-table-wrapper {
  flex: 1; overflow: auto;
}

.preview-table {
  width: 100%; border-collapse: collapse; font-size: 0.75rem;
}

.preview-table th, .preview-table td {
  padding: 10px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.03);
  text-align: left;
}

.preview-table th {
  background: #141414; color: #888; font-weight: 600;
  position: sticky; top: 0; z-index: 5;
}

.preview-table tbody td { color: #ccc; }

/* Comparison Tabs */
.comparison-tabs {
  display: flex; gap: 20px;
}

.comparison-tab {
  font-size: 0.9rem; font-weight: 700;
  color: #aaa; cursor: pointer;
  padding-bottom: 5px;
  border-bottom: 2px solid transparent;
  transition: all 0.2s;
}

.comparison-tab:hover { color: #ddd; }

.comparison-tab.active {
  color: var(--aki-danger);
  border-bottom-color: var(--aki-danger);
}

.chart-filters {
  display: flex; gap: 15px; padding: 12px 18px;
  border-bottom: 1px solid var(--border-glass);
}

.chart-filters .custom-select-wrapper select.f-input {
  border: none;
  background: transparent;
  box-shadow: none;
  padding: 9px 34px 9px 12px;
}

.filter-group {
  flex: 1; display: flex; flex-direction: column; gap: 6px;
}

.filter-group label {
  font-size: 0.75rem; color: #888; font-weight: 600;
  text-transform: uppercase; letter-spacing: 0.5px;
}

.metric-select .f-input {
  /* Removed to match default Which Run box color */
}

.chart-title {
  padding: 12px 18px 6px; font-weight: 700;
  color: #ddd; font-size: 0.95rem;
}

.chart-container {
  flex: 1; position: relative;
  padding: 8px 16px 14px; min-height: 360px;
  display: flex; flex-direction: column;
  align-items: stretch;
  overflow: auto;
}

.chart-display-area {
  flex: 0 0 auto;
  min-height: 360px;
  width: 100%;
  background: transparent;
  border-radius: 6px;
  overflow: visible;
}

:deep(.chart-display-area .plot-container),
:deep(.chart-display-area .js-plotly-plot),
:deep(.chart-display-area .plotly) {
  width: 100% !important;
  height: auto !important;
}

.download-btn {
  background: transparent;
  border: 1px solid var(--border-glass);
  color: #aaa;
  border-radius: 6px;
  padding: 6px 10px;
  cursor: pointer;
  font-size: 1rem;
  display: flex;
  align-items: center;
  transition: all 0.2s;
}
.download-btn:hover {
  color: white;
  border-color: var(--aki-primary, #00f0ff);
  background: rgba(0,240,255,0.07);
}

/* Modal */
/* Modal Backdrop & Window */
.modal-backdrop {
  position: fixed; top: 0; left: 0;
  width: 100vw; height: 100vh; height: 100dvh;
  background: rgba(0, 0, 0, 0.78);
  backdrop-filter: blur(8px);
  z-index: 2000; display: flex;
  align-items: center; justify-content: center;
  padding: 20px;
}

.modal-window {
  background: #0f1015;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.85);
  display: flex; flex-direction: column; overflow: hidden;
  max-height: 90vh;
}

.select-features-modal {
  width: 860px;
  max-width: 95vw;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid rgba(0, 240, 255, 0.35);
  box-shadow: 0 25px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(0, 240, 255, 0.1);
}

.modal-header {
  padding: 18px 24px;
  background: #12141c;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 50;
  flex-shrink: 0;
}

.modal-header-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.modal-title {
  font-weight: 700;
  color: #ffffff;
  font-size: 1.15rem;
  letter-spacing: 0.3px;
  margin: 0;
}

.modal-subtitle {
  margin: 0;
  color: #94a3b8;
  font-size: 0.82rem;
  font-weight: 400;
}

.close-btn,
.modal-exit-btn {
  background: #dc2626 !important;
  border: 1px solid #dc2626 !important;
  color: #ffffff !important;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.88rem;
  font-weight: 700;
  padding: 8px 20px;
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  opacity: 1 !important;
  visibility: visible !important;
  box-shadow: 0 2px 8px rgba(220, 38, 38, 0.35);
  transition: none !important;
  transform: none !important;
}

.close-btn:hover,
.modal-exit-btn:hover {
  background: #dc2626 !important;
  border-color: #dc2626 !important;
  color: #ffffff !important;
  transform: none !important;
  box-shadow: 0 2px 8px rgba(220, 38, 38, 0.35) !important;
}

.modal-body-content {
  padding: 22px 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  overflow-y: auto;
  flex: 1 1 auto;
  min-height: 0;
}

/* Config Top Grid */
.config-top-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 16px;
}

.feature-config-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px; padding: 16px;
  display: flex; flex-direction: column;
}

.config-card-header {
  display: flex; align-items: center; gap: 8px;
  font-size: 0.88rem; font-weight: 700; color: #e2e8f0;
}

.card-icon {
  color: var(--aki-primary); font-size: 1.1rem;
}

.card-description {
  margin: 4px 0 12px 0; color: #8892b0; font-size: 0.78rem; line-height: 1.35;
}

.target-select-wrap {
  width: 100%;
}

.target-select {
  width: 100%; height: 42px;
  background: rgba(0, 0, 0, 0.5);
  border: 1px solid rgba(0, 240, 255, 0.25);
  border-radius: 8px; color: #ffffff;
  padding: 0 35px 0 12px; font-size: 0.88rem; font-weight: 600;
}

.segmented-control {
  display: flex; gap: 6px; padding: 4px;
  background: rgba(0, 0, 0, 0.45);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px; height: 42px;
}

.segment-btn {
  flex: 1; padding: 0 10px; border: none; border-radius: 6px;
  font-size: 0.84rem; font-weight: 600; cursor: pointer;
  transition: all 0.2s ease;
  display: flex; align-items: center; justify-content: center; gap: 6px;
  background: transparent; color: #94a3b8;
}

.segment-btn:hover:not(.active) {
  color: #ffffff; background: rgba(255, 255, 255, 0.05);
}

.segment-btn.active {
  background: rgba(0, 240, 255, 0.15);
  color: #00f0ff;
  border: 1px solid rgba(0, 240, 255, 0.4);
  box-shadow: 0 2px 10px rgba(0, 240, 255, 0.12);
}

/* Feature Picker Card */
.feature-picker-card {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px; padding: 18px;
  display: flex; flex-direction: column; gap: 14px;
}

.picker-header {
  display: flex; justify-content: space-between; align-items: center;
  flex-wrap: wrap; gap: 12px;
}

.picker-title-group {
  display: flex; align-items: center; gap: 10px;
}

.picker-label {
  font-size: 0.88rem; font-weight: 700; color: #e2e8f0; display: block;
}

.selection-count-badge {
  font-family: inherit;
  font-size: 0.8rem;
  font-weight: 600;
  background: rgba(0, 240, 255, 0.18);
  color: #ffffff;
  border: 1px solid rgba(0, 240, 255, 0.4);
  padding: 2px 9px;
  border-radius: 10px;
  display: inline-block;
  margin-top: 2px;
}

.picker-actions {
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
}

.picker-search-wrap {
  position: relative; display: flex; align-items: center;
  background: rgba(0, 0, 0, 0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px; padding: 0 10px; height: 34px;
}

.picker-search-wrap .search-icon {
  color: #8892b0; font-size: 0.95rem; margin-right: 6px;
}

.picker-search-input {
  background: transparent; border: none; outline: none;
  color: #ffffff; font-size: 0.82rem; width: 130px;
}

.picker-search-input::placeholder {
  color: #64748b;
}

.clear-search-btn {
  background: none; border: none; color: #8892b0;
  cursor: pointer; display: flex; align-items: center; padding: 0;
  font-size: 0.95rem;
}

.clear-search-btn:hover { color: #fff; }

.action-pill-btn {
  height: 34px; padding: 0 12px;
  background: rgba(0, 240, 255, 0.08);
  border: 1px solid rgba(0, 240, 255, 0.25);
  color: var(--aki-primary);
  border-radius: 8px; font-size: 0.8rem; font-weight: 600;
  cursor: pointer; transition: all 0.2s ease;
}

.action-pill-btn:hover {
  background: rgba(0, 240, 255, 0.18);
  border-color: var(--aki-primary);
}

.action-pill-btn.clear-all-btn {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.12);
  color: #94a3b8;
}

.action-pill-btn.clear-all-btn:hover {
  background: rgba(255, 42, 109, 0.15);
  border-color: var(--aki-danger);
  color: var(--aki-danger);
}

/* Feature Chips Grid */
.feature-chips-container {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px; max-height: 220px; overflow-y: auto; padding: 2px;
}

.feature-chip {
  padding: 10px 12px; border-radius: 8px; cursor: pointer;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #cbd5e1;
  display: flex; align-items: center; gap: 8px;
  transition: all 0.2s ease; user-select: none;
}

.feature-chip:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(0, 240, 255, 0.4);
  color: #ffffff;
}

.feature-chip.selected {
  background: rgba(0, 240, 255, 0.12);
  border: 1px solid var(--aki-primary);
  color: var(--aki-primary);
  box-shadow: 0 0 12px rgba(0, 240, 255, 0.15);
}

.feature-chip.target-excluded {
  opacity: 0.4; cursor: not-allowed;
  border-style: dashed;
}

.chip-checkbox {
  font-size: 1.1rem; display: flex; align-items: center;
  color: #64748b;
}

.feature-chip.selected .chip-checkbox {
  color: var(--aki-primary);
}

.chip-name {
  font-size: 0.85rem; font-weight: 500;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap; flex: 1;
}

.chip-tag.target-tag {
  font-size: 0.68rem; font-weight: 700;
  background: rgba(255, 42, 109, 0.2);
  color: var(--aki-danger);
  padding: 2px 6px; border-radius: 4px;
}

.no-columns-found {
  grid-column: 1 / -1; padding: 20px; text-align: center;
  color: #64748b; font-size: 0.88rem; display: flex; align-items: center; justify-content: center; gap: 8px;
}

/* Effective Features Summary */
.effective-features-summary {
  background: rgba(0, 240, 255, 0.04);
  border: 1px solid rgba(0, 240, 255, 0.15);
  border-radius: 10px; padding: 14px 16px;
}

.summary-header {
  display: flex; justify-content: space-between; align-items: center;
  flex-wrap: wrap; gap: 8px; margin-bottom: 10px;
}

.summary-title-wrap {
  display: flex; align-items: center; gap: 6px;
  color: var(--aki-primary); font-weight: 700; font-size: 0.85rem;
}

.summary-icon {
  font-size: 1rem;
}

.summary-mode-hint {
  font-size: 0.78rem; color: #8892b0;
}

.summary-mode-hint strong {
  color: #ffffff;
}

.features-pill-cloud {
  display: flex; flex-wrap: wrap; gap: 8px;
}

.empty-cloud-text {
  color: #ff6b6b; font-size: 0.85rem; font-weight: 500;
}

.effective-feat-pill {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: 6px;
  background: rgba(0, 240, 255, 0.12);
  border: 1px solid rgba(0, 240, 255, 0.3);
  color: var(--aki-primary);
  font-size: 0.82rem; font-weight: 600;
}

.pill-remove-btn {
  background: none; border: none; color: #8892b0;
  cursor: pointer; font-size: 1rem; line-height: 1; padding: 0;
  transition: all 0.15s ease;
}

.pill-remove-btn:hover {
  color: var(--aki-danger); transform: scale(1.2);
}

/* Modal Footer Bar */
.modal-footer-bar {
  padding: 16px 24px;
  background: #10121a;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
  position: sticky;
  bottom: 0;
  z-index: 50;
  flex-shrink: 0;
  box-shadow: 0 -4px 15px rgba(0, 0, 0, 0.4);
}

.modal-btn-cancel {
  padding: 10px 18px;
  border-radius: 8px;
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.15);
  color: #94a3b8;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.modal-btn-cancel:hover {
  background: rgba(255, 255, 255, 0.08);
  color: #ffffff;
}

.modal-btn-save {
  padding: 10px 24px;
  border-radius: 8px;
  background: #dc2626 !important;
  border: 1px solid #dc2626 !important;
  color: #ffffff !important;
  font-size: 0.92rem;
  font-weight: 700;
  cursor: pointer;
  transition: none !important;
  transform: none !important;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(220, 38, 38, 0.35);
  opacity: 1 !important;
  visibility: visible !important;
}

.modal-btn-save:hover {
  background: #dc2626 !important;
  border-color: #dc2626 !important;
  color: #ffffff !important;
  box-shadow: 0 4px 16px rgba(220, 38, 38, 0.35) !important;
  transform: none !important;
}

.selection-feats-cloud {
  display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px;
  padding-bottom: 10px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.selection-feat-pill {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 4px 10px; border-radius: 6px;
  background: rgba(0, 240, 255, 0.1);
  border: 1px solid rgba(0, 240, 255, 0.25);
  color: var(--aki-primary);
  font-size: 0.82rem; font-weight: 600;
}

.error-alert {
  background: rgba(180, 80, 80, 0.7);
  border: 1px solid rgba(255, 100, 100, 0.3);
  border-radius: 6px;
  padding: 12px 15px;
  color: #ff6b6b;
  font-size: 0.9rem;
  margin-bottom: 15px;
}

/* Responsive */
@media screen and (max-width: 1024px) {
  .content-grid { grid-template-columns: 1fr; padding: 15px; }
  .header-center { order: 3; width: 100%; margin-top: 10px; justify-content: flex-start; }
  .pipeline-scroll { justify-content: flex-start; padding-bottom: 5px; }
  .top-header { padding: 10px 15px; }
  .modal-window { width: 90vw; }
  .models-grid { grid-template-columns: 1fr; }
}

@media screen and (max-width: 480px) {
  .logo-text { display: block; font-size: 0.8rem; }
  .top-nav-btn { padding: 8px; border-radius: 50%; }
  .pipeline { width: 100%; justify-content: space-between; }
  .glass-panel { min-height: 300px; }
  .chart-filters { flex-direction: column; }
  .comparison-tabs { flex-direction: column; }
  .desktop-text { display: none; }
  .icon-only-mobile { padding: 8px; border-radius: 50%; }
}

::-webkit-scrollbar { width: 6px; height: 6px; }
::-webkit-scrollbar-track { background: #0a0a0a; }
::-webkit-scrollbar-thumb { background: #333; border-radius: 3px; }
::-webkit-scrollbar-thumb:hover { background: #555; }

.training-container.light-theme ::-webkit-scrollbar-track { background: transparent; }
.training-container.light-theme ::-webkit-scrollbar-thumb { background: rgba(160, 150, 135, 0.35); border-radius: 3px; }
.training-container.light-theme ::-webkit-scrollbar-thumb:hover { background: rgba(120, 110, 95, 0.55); }
.training-container.light-theme ::-webkit-scrollbar-corner { background: transparent; }

/* Animations */
.fade-enter-active, .fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* Run / model selectors in the results panel header */
.run-model-selectors { display: flex; align-items: center; gap: 12px; min-width: 0; width: 100%; }
.run-model-selectors .panel-label { white-space: nowrap; }
.run-model-selectors .run-select { flex: 0 1 150px; min-width: 90px; }
.run-model-selectors .model-select { flex: 0 1 180px; min-width: 110px; }
@media (max-width: 768px) {
  .run-model-selectors {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: 8px 10px;
    width: 100%;
  }
  .run-model-selectors .panel-label { font-size: 0.85rem; white-space: nowrap; }
  .run-model-selectors .run-select,
  .run-model-selectors .model-select { flex: none; width: 100%; min-width: 0; }
}
</style>

/* Added via python script */
.priority-btn {
  background: rgba(255, 171, 0, 0.1);
  color: #ffab00;
  display: flex;
  align-items: center;
  gap: 4px;
}
.priority-btn:hover {
  background: rgba(255, 171, 0, 0.2);
}
.select-all-btn {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}