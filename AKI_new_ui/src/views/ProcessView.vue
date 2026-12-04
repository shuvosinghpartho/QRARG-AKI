<template>
  <div class="process-container" :class="{ 'desktop-collapsed': isCollapsed, 'light-theme': !isDarkTheme }">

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
          <div class="processing-label">{{ jobStatus || 'Processing...' }}</div>
          <div class="processing-dots"><span></span><span></span><span></span></div>
        </div>
      </div>
    </transition>

    <div 
      class="mobile-overlay" 
      :class="{ active: showMobileSidebar }"
      @click="closeMobileSidebar"
    ></div>

    <!-- SIDEBAR -->
    <nav class="sidebar" :class="{ 'mobile-open': showMobileSidebar }">
      <div class="logo-container">
        <ion-icon name="analytics-outline" style="font-size: 1.5rem; color: var(--aki-primary); vertical-align: middle;"></ion-icon>
        <span class="logo-text hide-on-collapse" style="margin-left: 10px;">AKI DATA PREPROCESS</span>
        <button class="mobile-close-btn" @click="closeMobileSidebar">
          <ion-icon name="close-outline"></ion-icon>
        </button>
      </div>

      <div class="tools-wrapper">
        <div class="section-title hide-on-collapse">TRANSFORMATION TOOLS</div>

        <!-- Rename or Drop Columns -->
        <div class="tool-item" :class="{ active: activeTool === 'rename' }">
          <div class="tool-header" @click="toggleTool('rename')">
            <ion-icon name="text-outline"></ion-icon>
            <span class="tool-label">Rename or Drop Columns</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'rename' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'rename' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Column</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="renameConfig.column">
                    <option value="" disabled selected>Choose column...</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Action</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="renameConfig.action">
                    <option value="" disabled selected>Choose action...</option>
                    <option value="rename">Rename</option>
                    <option value="drop">Drop</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group" v-if="renameConfig.action === 'rename'">
                <label class="sub-label">New Column Name</label>
                <input type="text" class="f-input" v-model="renameConfig.newName" placeholder="Enter name...">
              </div>
              <button class="btn-action primary-btn" @click="applyRename">Apply Changes</button>
            </div>
          </div>
        </div>

        <!-- Null Handle (Numerical) -->
        <div class="tool-item" :class="{ active: activeTool === 'null' }">
          <div class="tool-header" @click="toggleTool('null')">
            <ion-icon name="water-outline"></ion-icon>
            <span class="tool-label">Null Handle</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'null' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'null' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Column</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="nullConfig.column">
                    <option value="" disabled selected>Choose column...</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Strategy</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="nullConfig.strategy">
                    <option value="" disabled selected>Choose strategy...</option>
                    <option value="mean">Mean</option>
                    <option value="median">Median</option>
                    <option value="mode">Mode</option>
                    <option value="forward_fill">Forward Fill</option>
                    <option value="backward_fill">Backward Fill</option>
                    <option value="interpolation">Interpolation</option>
                    <option value="remove">Remove</option>
                    <option value="manual_fill">Manual Fill</option>
                    <option value="random_fill">Random Fill</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group" v-if="nullConfig.strategy === 'manual_fill'">
                <label class="sub-label">Manual Fill Value</label>
                <input type="number" step="any" class="f-input" v-model="nullConfig.manualValue" placeholder="Enter numeric value...">
              </div>
              <button class="btn-action primary-btn" @click="applyNullHandle">Apply Handling</button>
            </div>
          </div>
        </div>

        <!-- Null Handle (Categorical) -->
        <div class="tool-item" :class="{ active: activeTool === 'nullcat' }">
          <div class="tool-header" @click="toggleTool('nullcat')">
            <ion-icon name="layers-outline"></ion-icon>
            <span class="tool-label">Null Handle (Categorical)</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'nullcat' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'nullcat' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Column</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="nullCatConfig.column">
                    <option value="" disabled selected>Choose column...</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Fill Strategy</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="nullCatConfig.fillStrategy">
                    <option value="" disabled selected>Choose strategy...</option>
                    <option value="mode">Most Frequent</option>
                    <option value="custom">Custom Value</option>
                    <option value="drop">Drop Rows</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group" v-if="nullCatConfig.fillStrategy === 'custom'">
                <label class="sub-label">Custom Fill Value</label>
                <input type="text" class="f-input" v-model="nullCatConfig.customValue" placeholder="Enter custom value...">
              </div>
              <div class="nullcat-info-box" v-if="nullCatConfig.column && nullCatConfig.nullCount !== null">
                Column '{{ nullCatConfig.column }}' has {{ nullCatConfig.nullCount }} null values.
              </div>
              <button class="btn-action primary-btn" @click="applyNullCatHandle">Apply Handling</button>
            </div>
          </div>
        </div>

        <!-- Outlier Detection -->
        <div class="tool-item" :class="{ active: activeTool === 'outlier' }">
          <div class="tool-header" @click="toggleTool('outlier')">
            <ion-icon name="trending-up-outline"></ion-icon>
            <span class="tool-label">Outlier Detection</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'outlier' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'outlier' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Column</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="outlierConfig.column">
                    <option value="" disabled selected>Choose column...</option>
                    <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Secondary Column for Grouping (Optional)</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="outlierConfig.groupColumn">
                    <option value="None">None</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Method</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="outlierConfig.method">
                    <option value="" disabled selected>Choose method...</option>
                    <option value="iqr">IQR Method</option>
                    <option value="zscore">Z-Score</option>
                    <option value="isolation">Isolation Forest</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <button class="btn-action primary-btn" @click="applyOutlierDetection">Detect Outliers</button>
            </div>
          </div>
        </div>

        <!-- SMOTE -->
        <div class="tool-item" :class="{ active: activeTool === 'smote' }">
          <div class="tool-header" @click="toggleTool('smote')">
            <ion-icon name="flask-outline"></ion-icon>
            <span class="tool-label">SMOTE</span>
            <span v-if="projectProblemType === 'Classification'" class="tool-tag-pill">Classification</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'smote' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'smote' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div v-if="projectProblemType === 'Regression'" class="tool-hint-box">
                <ion-icon name="information-circle-outline"></ion-icon>
                <span>SMOTE balances discrete classes (recommended for Classification tasks).</span>
              </div>
              <div class="input-group">
                <label class="sub-label">Target Column (Imbalanced Class)</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="smoteConfig.targetColumn">
                    <option value="" disabled selected>Choose target...</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Sampling Strategy</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="smoteConfig.samplingStrategy">
                    <option value="" disabled selected>Choose strategy...</option>
                    <option value="auto">Auto (Balance minority classes)</option>
                    <option value="minority">Minority Class Only</option>
                    <option value="not_majority">Not Majority</option>
                    <option value="all">All Classes</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <button class="btn-action primary-btn" @click="applySMOTE">Apply SMOTE</button>
            </div>
          </div>
        </div>

        <!-- Encoding -->
        <div class="tool-item" :class="{ active: activeTool === 'encoding' }">
          <div class="tool-header" @click="toggleTool('encoding')">
            <ion-icon name="code-slash-outline"></ion-icon>
            <span class="tool-label">Encoding</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'encoding' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'encoding' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Column</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="encodingConfig.column">
                    <option value="" disabled selected>Choose column...</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Encoding Type</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="encodingConfig.type">
                    <option value="" disabled selected>Choose type...</option>
                    <option value="onehot">One-Hot</option>
                    <option value="label">Label</option>
                    <option value="ordinal">Ordinal</option>
                    <option value="target">Target</option>
                    <option value="binary">Binary Encoding</option>
                    <option value="frequency">Frequency Encoding</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group" v-if="encodingConfig.type === 'target'">
                <label class="sub-label">Target Column (Required for Target Encoding)</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="encodingConfig.targetColumn">
                    <option value="" disabled selected>Choose target column...</option>
                    <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <button class="btn-action primary-btn" @click="applyEncoding">Apply Encoding</button>
            </div>
          </div>
        </div>

        <!-- Feature Engineering -->
        <div class="tool-item" :class="{ active: activeTool === 'feature' }">
          <div class="tool-header" @click="toggleTool('feature')">
            <ion-icon name="construct-outline"></ion-icon>
            <span class="tool-label">Feature Engineering</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'feature' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'feature' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Enter New Column Name:</label>
                <input type="text" class="f-input" v-model="featureConfig.newColumnName" placeholder="e.g., new_feature">
              </div>
              <div class="input-group">
                <label class="sub-label">Enter Formula (e.g., 'col_5' + 2 * std('col_3') + power('col_4',3) - mean('col_1'))</label>
                <input type="text" class="f-input" v-model="featureConfig.formula" placeholder="e.g., price * 1.05 + tax">
              </div>
              <div class="input-group">
                <label class="sub-label">Or Feature Type</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="featureConfig.type">
                    <option value="" disabled selected>Choose type...</option>
                    <option value="polynomial">Polynomial</option>
                    <option value="interaction">Interaction</option>
                    <option value="binning">Binning</option>
                    <option value="scaling">Scaling</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Columns to Process</label>
                <div class="multiselect-dropdown" @click.stop>
                  <div class="multiselect-trigger f-input" @click="featColsOpen = !featColsOpen">
                    <span class="selected-text">{{ featureConfig.columns.length ? `${featureConfig.columns.length} selected (${featureConfig.columns.join(', ')})` : 'Choose columns...' }}</span>
                    <ion-icon name="chevron-down-outline" class="select-icon" :class="{ rotated: featColsOpen }"></ion-icon>
                  </div>
                  <div v-if="featColsOpen" class="multiselect-menu">
                    <label v-for="col in columns" :key="col" class="multiselect-option" @click.stop="toggleFeatCol(col)">
                      <input type="checkbox" :checked="featureConfig.columns.includes(col)" />
                      <span>{{ col }}</span>
                    </label>
                  </div>
                </div>
              </div>
              <button class="btn-action primary-btn" @click="applyFeatureEngineering">Create New Column</button>
            </div>
          </div>
        </div>

        <!-- Normalization -->
        <div class="tool-item" :class="{ active: activeTool === 'normalization' }">
          <div class="tool-header" @click="toggleTool('normalization')">
            <ion-icon name="swap-horizontal-outline"></ion-icon>
            <span class="tool-label">Normalization</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'normalization' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'normalization' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Columns</label>
                <div class="multiselect-dropdown" @click.stop>
                  <div class="multiselect-trigger f-input" @click="normColsOpen = !normColsOpen">
                    <span class="selected-text">{{ normalizationConfig.columns.length ? `${normalizationConfig.columns.length} selected (${normalizationConfig.columns.join(', ')})` : 'Choose columns...' }}</span>
                    <ion-icon name="chevron-down-outline" class="select-icon" :class="{ rotated: normColsOpen }"></ion-icon>
                  </div>
                  <div v-if="normColsOpen" class="multiselect-menu">
                    <label v-for="col in numericColumns" :key="col" class="multiselect-option" @click.stop="toggleNormCol(col)">
                      <input type="checkbox" :checked="normalizationConfig.columns.includes(col)" />
                      <span>{{ col }}</span>
                    </label>
                  </div>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Scaler Type</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="normalizationConfig.scalerType">
                    <option value="" disabled selected>Choose scaler...</option>
                    <option value="standard">Standard Scaler</option>
                    <option value="minmax">Min-Max</option>
                    <option value="robust">Robust</option>
                    <option value="log">Log</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <button class="btn-action primary-btn" @click="applyNormalization">Apply Normalization</button>
            </div>
          </div>
        </div>

      </div>

      <div class="sidebar-footer">
        <button class="nav-prev" @click="goToPrevious">
          <ion-icon name="arrow-back-outline"></ion-icon>
          <span class="nav-btn-text">PREVIOUS</span>
        </button>
        <button class="nav-next" @click="openTargetModal">
          <span class="nav-btn-text">NEXT STEP</span>
          <ion-icon name="arrow-forward-outline"></ion-icon>
        </button>
      </div>
    </nav>

    <!-- MAIN CONTENT -->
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
              <div class="step active">PREPROCESSING</div>
              <div class="step">TRAINING</div>
              <div class="step">PREDICT</div>
            </div>
          </div>
        </div>

        <div class="header-right">
          <button class="auto-preprocess-btn" @click="showAutoPreprocessModal = true" title="Optional Automated Preprocessing">
            <i class="fa-solid fa-wand-magic-sparkles"></i>
            <span class="desktop-text">Auto Preprocess</span>
          </button>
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
        <!-- BEFORE PANEL -->
        <div class="glass-panel">
          <div class="panel-head">
            <span class="panel-label" style="color: var(--aki-primary);">Before Modification</span>
            <div class="export-menu-wrap" @click.stop>
              <button class="download-btn" :class="{ busy: exportingPanel === 'before' }" :disabled="!isChartDrawn(beforeConfig, selectedChartType) || exportingPanel === 'before'" @click="toggleExportMenu('before')" title="Export publication-ready chart (4K / SVG)">
                <ion-icon :name="exportingPanel === 'before' ? 'hourglass-outline' : 'download-outline'"></ion-icon>
                <span class="export-btn-text">{{ exportingPanel === 'before' ? 'Exporting…' : 'Export' }}</span>
                <ion-icon name="chevron-down-outline" class="export-caret" :class="{ rotated: exportMenuOpen === 'before' }"></ion-icon>
              </button>
              <transition name="export-pop">
                <div v-if="exportMenuOpen === 'before'" class="export-menu" role="menu">
                  <div class="export-menu-head">
                    <span class="export-menu-title">Publication export</span>
                    <span class="export-menu-sub">{{ selectedChartType }} · Before panel</span>
                  </div>
                  <button v-for="opt in EXPORT_OPTIONS" :key="opt.id" class="export-item" role="menuitem" @click="exportChart('before', opt.id)">
                    <span class="export-item-icon"><ion-icon :name="opt.icon"></ion-icon></span>
                    <span class="export-item-text">
                      <strong>{{ opt.label }}</strong>
                      <small>{{ opt.hint }}</small>
                    </span>
                  </button>
                  <div class="export-menu-foot">Journal style · white background · Arial · ≈600 DPI at 6.4″ width</div>
                </div>
              </transition>
            </div>
          </div>
          <div class="sub-tabs">
            <div 
              v-for="chartType in chartTypes" 
              :key="chartType"
              class="tab"
              :class="{ active: selectedChartType === chartType }"
              @click="selectChartType(chartType)"
            >
              {{ chartType }}
            </div>
          </div>
          <div class="panel-content-pad">
            <!-- PIE CHART -->
            <template v-if="selectedChartType === 'Pie'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>Names</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.pie.names">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Values</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.pie.values">
                        <option value="None">None</option>
                        <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- BOX CHART -->
            <template v-else-if="selectedChartType === 'Box'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.box.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.box.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.box.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="!beforeConfig.box.y" class="warning-message">No Numerical Column is there for Box-Plot</div>
            </template>

            <!-- SCATTER CHART -->
            <template v-else-if="selectedChartType === 'Scatter'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.scatter.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.scatter.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.scatter.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Size</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.scatter.size">
                        <option value="None">None</option>
                        <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- VIOLIN CHART -->
            <template v-else-if="selectedChartType === 'Violin'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.violin.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.violin.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.violin.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- LINE CHART -->
            <template v-else-if="selectedChartType === 'Line'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.line.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.line.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.line.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- HISTOGRAM CHART -->
            <template v-else-if="selectedChartType === 'Histogram'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.histogram.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.histogram.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.histogram.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- DISTPLOT CHART -->
            <template v-else-if="selectedChartType === 'DistPlot'">
              <div class="chart-controls-wrapper">
                <div class="chart-label">Select numerical columns</div>
                <div class="inputs-row">
                  <div class="input-group-mini" style="grid-column: 1 / -1;">
                    <div class="multiselect-dropdown" @click.stop>
                      <div class="multiselect-trigger f-input" @click="distplotBeforeOpen = !distplotBeforeOpen">
                        <span class="selected-text">{{ beforeConfig.distplot.columns.length ? `${beforeConfig.distplot.columns.length} selected (${beforeConfig.distplot.columns.join(', ')})` : 'Choose numerical columns...' }}</span>
                        <ion-icon name="chevron-down-outline" class="select-icon" :class="{ rotated: distplotBeforeOpen }"></ion-icon>
                      </div>
                      <div v-if="distplotBeforeOpen" class="multiselect-menu">
                        <label v-for="col in numericColumns" :key="col" class="multiselect-option" @click.stop="toggleDistplotCol(col, 'before')">
                          <input type="checkbox" :checked="beforeConfig.distplot.columns.includes(col)" />
                          <span>{{ col }}</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="!beforeConfig.distplot.columns.length" class="warning-message">Please select at least one numerical column</div>
            </template>

            <!-- CO-RELATION CHART -->
            <template v-else-if="selectedChartType === 'Co-relation'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.correlation.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.correlation.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- Z CHART -->
            <template v-else-if="selectedChartType === 'Z'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>Numerical Column</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="beforeConfig.z.column">
                        <option value="None">None</option>
                        <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="beforeConfig.z.column === 'None' || !beforeConfig.z.column" class="warning-message">Please select a numerical column.</div>
            </template>

            <div class="chart-display-area pub-chart-area" :class="{ 'is-drawn': isChartDrawn(beforeConfig, selectedChartType) }">
              <div v-show="isChartDrawn(beforeConfig, selectedChartType)" class="pub-chart-canvas" :id="'before-chart-' + selectedChartType"></div>
              <div v-if="!isChartDrawn(beforeConfig, selectedChartType)" class="chart-empty-state">
                <span class="chart-empty-icon"><ion-icon :name="getChartIcon()"></ion-icon></span>
                <span class="chart-empty-title">Configure the {{ selectedChartType }} chart</span>
                <span class="chart-empty-sub">Pick columns above — the figure renders instantly and exports at 4K.</span>
              </div>
            </div>

            <!-- Dataset Info Tabs - BEFORE -->
            <div class="dataset-preview">
              <div class="info-tabs">
                <span v-for="t in ['Preview','Info','Features','Describe','Importance']" :key="t"
                  class="info-tab" :class="{ active: beforeActiveTab === t }"
                  @click="beforeActiveTab = t">{{ t }}</span>
              </div>

              <!-- Preview Tab -->
              <template v-if="beforeActiveTab === 'Preview'">
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr>
                      <th></th>
                      <th v-for="col in datasetInfo.columns" :key="col">{{ col }}</th>
                    </tr></thead>
                    <tbody>
                      <tr v-for="(row, idx) in datasetInfo.previewRows" :key="idx">
                        <td>{{ (currentPageBefore - 1) * pageSizeBefore + idx + 1 }}</td>
                        <td v-for="col in datasetInfo.columns" :key="col">{{ formatCellValue(row[col]) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <footer class="table-pagination" v-if="beforeRows.length > 0">
                  <div class="pagination-info">
                    <span>Showing <strong>{{ startRowBefore }}</strong> to <strong>{{ endRowBefore }}</strong> of <strong>{{ beforeRows.length }}</strong> rows</span>
                  </div>
                  <div class="pagination-center">
                    <label class="page-size-label">Rows per page:</label>
                    <div class="page-size-select-wrap">
                      <select class="page-size-select" v-model="pageSizeBefore" @change="onPageSizeChangeBefore">
                        <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-chevron"></ion-icon>
                    </div>
                  </div>
                  <div class="pagination-controls">
                    <button 
                      class="page-btn page-nav-btn page-nav-prev" 
                      :disabled="currentPageBefore <= 1" 
                      @click="setPageBefore(currentPageBefore - 1)"
                      title="Previous page"
                      aria-label="Previous page"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="15 18 9 12 15 6"></polyline>
                      </svg>
                    </button>

                    <div class="page-numbers">
                      <template v-for="(p, idx) in visiblePagesBefore" :key="idx">
                        <span v-if="p === '...'" class="page-ellipsis">•••</span>
                        <button v-else class="page-btn page-number-btn" :class="{ active: currentPageBefore === p }" @click="setPageBefore(p)">{{ p }}</button>
                      </template>
                    </div>

                    <button 
                      class="page-btn page-nav-btn page-nav-next" 
                      :disabled="currentPageBefore >= totalPagesBefore" 
                      @click="setPageBefore(currentPageBefore + 1)"
                      title="Next page"
                      aria-label="Next page"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    </button>
                  </div>
                </footer>

              </template>

              <!-- Info Tab -->
              <template v-else-if="beforeActiveTab === 'Info'">
                <div class="info-summary">Total Rows: <b>{{ datasetInfo.totalRows }}</b> | Total Columns: <b>{{ datasetInfo.totalCols }}</b></div>
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr><th>Column</th><th>Data Type</th><th>Null Count</th><th>Unique Classes</th></tr></thead>
                    <tbody>
                      <tr v-for="col in datasetInfo.columnInfo" :key="col.name">
                        <td>{{ col.name }}</td>
                        <td>{{ col.dtype }}</td>
                        <td style="text-align:right">{{ col.nullCount }}</td>
                        <td style="text-align:right">{{ col.uniqueCount }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>

              <!-- Features Tab -->
              <template v-else-if="beforeActiveTab === 'Features'">
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr><th>Feature Name</th><th>Type</th><th>Sample Values</th></tr></thead>
                    <tbody>
                      <tr v-for="col in datasetInfo.columnInfo" :key="col.name">
                        <td>{{ col.name }}</td>
                        <td><span class="type-badge">{{ col.dtype }}</span></td>
                        <td class="sample-vals">
                          {{ (datasetInfo.featureCounts[col.name] || []).slice(0, 8).map(x => x.value).join(', ') }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>

              <!-- Describe Tab -->
              <template v-else-if="beforeActiveTab === 'Describe'">
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr>
                      <th>Column</th>
                      <th v-for="stat in datasetInfo.describeStats" :key="stat.label" style="text-transform: capitalize;">{{ stat.label }}</th>
                    </tr></thead>
                    <tbody>
                      <tr v-for="col in datasetInfo.describeColumns" :key="col">
                        <td>{{ col }}</td>
                        <td v-for="stat in datasetInfo.describeStats" :key="stat.label">{{ stat[col] }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>

              <!-- Importance Tab -->
              <template v-else-if="beforeActiveTab === 'Importance'">
                <div class="importance-controls">
                  <div class="input-group-mini">
                    <label class="sub-label">Select Target Column</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="importanceConfig.targetCol">
                        <option v-for="col in datasetInfo.columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label class="sub-label">Select Approach:</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="importanceConfig.approach">
                        <option value="correlation">correlation</option>
                        <option value="single_variable_analysis">single_variable_analysis</option>
                        <option value="permutation_feature_importance">permutation_feature_importance</option>
                        <option value="linear_regression">linear_regression</option>
                        <option value="decision_tree">decision_tree</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <button class="btn-action primary-btn importance-apply-btn" @click="applyImportance('before')">Apply</button>
                </div>
                <div v-if="importanceResult.error" class="importance-error-box">
                  {{ importanceResult.error }}
                </div>
                <div class="table-wrapper" style="margin-top:10px">
                  <table class="preview-table">
                    <thead><tr><th></th><th>Feature</th><th>Importance</th></tr></thead>
                    <tbody>
                      <tr v-if="!importanceResult.rows.length">
                        <td colspan="3" style="text-align:center; color:#666; padding:14px;">empty</td>
                      </tr>
                      <tr v-for="(row, idx) in importanceResult.rows" :key="idx">
                        <td>{{ idx }}</td>
                        <td>{{ row.feature }}</td>
                        <td style="text-align:right">{{ row.importance }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>
            </div>
          </div>
        </div>

        <!-- AFTER PANEL -->
        <div class="glass-panel">
          <div class="panel-head">
            <span class="panel-label" style="color: var(--aki-primary);">After Modification</span>
<div class="export-menu-wrap" @click.stop>
              <button class="download-btn" :class="{ busy: exportingPanel === 'after' }" :disabled="!isChartDrawn(afterConfig, selectedChartType) || exportingPanel === 'after'" @click="toggleExportMenu('after')" title="Export publication-ready chart (4K / SVG)">
                <ion-icon :name="exportingPanel === 'after' ? 'hourglass-outline' : 'download-outline'"></ion-icon>
                <span class="export-btn-text">{{ exportingPanel === 'after' ? 'Exporting…' : 'Export' }}</span>
                <ion-icon name="chevron-down-outline" class="export-caret" :class="{ rotated: exportMenuOpen === 'after' }"></ion-icon>
              </button>
              <transition name="export-pop">
                <div v-if="exportMenuOpen === 'after'" class="export-menu" role="menu">
                  <div class="export-menu-head">
                    <span class="export-menu-title">Publication export</span>
                    <span class="export-menu-sub">{{ selectedChartType }} · After panel</span>
                  </div>
                  <button v-for="opt in EXPORT_OPTIONS" :key="opt.id" class="export-item" role="menuitem" @click="exportChart('after', opt.id)">
                    <span class="export-item-icon"><ion-icon :name="opt.icon"></ion-icon></span>
                    <span class="export-item-text">
                      <strong>{{ opt.label }}</strong>
                      <small>{{ opt.hint }}</small>
                    </span>
                  </button>
                  <div class="export-menu-foot">Journal style · white background · Arial · ≈600 DPI at 6.4″ width</div>
                </div>
              </transition>
            </div>
          </div>
          <div class="sub-tabs">
            <div 
              v-for="chartType in chartTypes" 
              :key="chartType"
              class="tab"
              :class="{ active: selectedChartType === chartType }"
              @click="selectChartType(chartType)"
            >
              {{ chartType }}
            </div>
          </div>
          <div class="panel-content-pad">
            <!-- PIE CHART -->
            <template v-if="selectedChartType === 'Pie'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>Names</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.pie.names">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Values</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.pie.values">
                        <option value="None">None</option>
                        <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- BOX CHART -->
            <template v-else-if="selectedChartType === 'Box'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.box.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.box.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.box.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="!afterConfig.box.y" class="warning-message">No Numerical Column is there for Box-Plot</div>
            </template>

            <!-- SCATTER CHART -->
            <template v-else-if="selectedChartType === 'Scatter'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.scatter.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.scatter.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.scatter.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Size</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.scatter.size">
                        <option value="None">None</option>
                        <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- VIOLIN CHART -->
            <template v-else-if="selectedChartType === 'Violin'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.violin.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.violin.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.violin.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- LINE CHART -->
            <template v-else-if="selectedChartType === 'Line'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.line.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.line.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.line.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- HISTOGRAM CHART -->
            <template v-else-if="selectedChartType === 'Histogram'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.histogram.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.histogram.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Color</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.histogram.color">
                        <option value="None">None</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- DISTPLOT CHART -->
            <template v-else-if="selectedChartType === 'DistPlot'">
              <div class="chart-controls-wrapper">
                <div class="chart-label">Select numerical columns</div>
                <div class="inputs-row">
                  <div class="input-group-mini" style="grid-column: 1 / -1;">
                    <div class="multiselect-dropdown" @click.stop>
                      <div class="multiselect-trigger f-input" @click="distplotAfterOpen = !distplotAfterOpen">
                        <span class="selected-text">{{ afterConfig.distplot.columns.length ? `${afterConfig.distplot.columns.length} selected (${afterConfig.distplot.columns.join(', ')})` : 'Choose numerical columns...' }}</span>
                        <ion-icon name="chevron-down-outline" class="select-icon" :class="{ rotated: distplotAfterOpen }"></ion-icon>
                      </div>
                      <div v-if="distplotAfterOpen" class="multiselect-menu">
                        <label v-for="col in numericColumns" :key="col" class="multiselect-option" @click.stop="toggleDistplotCol(col, 'after')">
                          <input type="checkbox" :checked="afterConfig.distplot.columns.includes(col)" />
                          <span>{{ col }}</span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="!afterConfig.distplot.columns.length" class="warning-message">Please select at least one numerical column</div>
            </template>

            <!-- CO-RELATION CHART -->
            <template v-else-if="selectedChartType === 'Co-relation'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>X</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.correlation.x">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label>Y</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.correlation.y">
                        <option value="">Select column...</option>
                        <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
            </template>

            <!-- Z CHART -->
            <template v-else-if="selectedChartType === 'Z'">
              <div class="chart-controls-wrapper">
                <div class="inputs-row">
                  <div class="input-group-mini">
                    <label>Numerical Column</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="afterConfig.z.column">
                        <option value="None">None</option>
                        <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                </div>
              </div>
              <div v-if="afterConfig.z.column === 'None' || !afterConfig.z.column" class="warning-message">Please select a numerical column.</div>
            </template>

            <div class="chart-display-area pub-chart-area" :class="{ 'is-drawn': isChartDrawn(afterConfig, selectedChartType) }">
              <div v-show="isChartDrawn(afterConfig, selectedChartType)" class="pub-chart-canvas" :id="'after-chart-' + selectedChartType"></div>
              <div v-if="!isChartDrawn(afterConfig, selectedChartType)" class="chart-empty-state">
                <span class="chart-empty-icon"><ion-icon :name="getChartIcon()"></ion-icon></span>
                <span class="chart-empty-title">Configure the {{ selectedChartType }} chart</span>
                <span class="chart-empty-sub">Pick columns above — the figure renders instantly and exports at 4K.</span>
              </div>
            </div>

            <!-- Dataset Info Tabs - AFTER -->
            <div class="dataset-preview">
              <div class="info-tabs">
                <span v-for="t in ['Preview','Info','Features','Describe','Importance']" :key="t"
                  class="info-tab" :class="{ active: afterActiveTab === t }"
                  @click="afterActiveTab = t">{{ t }}</span>
              </div>

              <!-- Preview Tab -->
              <template v-if="afterActiveTab === 'Preview'">
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr>
                      <th></th>
                      <th v-for="col in datasetInfoAfter.columns" :key="col">{{ col }}</th>
                    </tr></thead>
                    <tbody>
                      <tr v-for="(row, idx) in datasetInfoAfter.previewRows" :key="idx">
                        <td>{{ (currentPageAfter - 1) * pageSizeAfter + idx + 1 }}</td>
                        <td v-for="col in datasetInfoAfter.columns" :key="col">{{ formatCellValue(row[col]) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <footer class="table-pagination" v-if="afterRows.length > 0">
                  <div class="pagination-info">
                    <span>Showing <strong>{{ startRowAfter }}</strong> to <strong>{{ endRowAfter }}</strong> of <strong>{{ afterRows.length }}</strong> rows</span>
                  </div>
                  <div class="pagination-center">
                    <label class="page-size-label">Rows per page:</label>
                    <div class="page-size-select-wrap">
                      <select class="page-size-select" v-model="pageSizeAfter" @change="onPageSizeChangeAfter">
                        <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-chevron"></ion-icon>
                    </div>
                  </div>
                  <div class="pagination-controls">
                    <button 
                      class="page-btn page-nav-btn page-nav-prev" 
                      :disabled="currentPageAfter <= 1" 
                      @click="setPageAfter(currentPageAfter - 1)"
                      title="Previous page"
                      aria-label="Previous page"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="15 18 9 12 15 6"></polyline>
                      </svg>
                    </button>

                    <div class="page-numbers">
                      <template v-for="(p, idx) in visiblePagesAfter" :key="idx">
                        <span v-if="p === '...'" class="page-ellipsis">•••</span>
                        <button v-else class="page-btn page-number-btn" :class="{ active: currentPageAfter === p }" @click="setPageAfter(p)">{{ p }}</button>
                      </template>
                    </div>

                    <button 
                      class="page-btn page-nav-btn page-nav-next" 
                      :disabled="currentPageAfter >= totalPagesAfter" 
                      @click="setPageAfter(currentPageAfter + 1)"
                      title="Next page"
                      aria-label="Next page"
                    >
                      <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="9 18 15 12 9 6"></polyline>
                      </svg>
                    </button>
                  </div>
                </footer>

              </template>

              <!-- Info Tab -->
              <template v-else-if="afterActiveTab === 'Info'">
                <div class="info-summary">Total Rows: <b>{{ datasetInfoAfter.totalRows }}</b> | Total Columns: <b>{{ datasetInfoAfter.totalCols }}</b></div>
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr><th></th><th>Data Type</th><th>Null Count</th><th>Unique Classes</th></tr></thead>
                    <tbody>
                      <tr v-for="col in datasetInfoAfter.columnInfo" :key="col.name">
                        <td>{{ col.name }}</td>
                        <td>{{ col.dtype }}</td>
                        <td style="text-align:right">{{ col.nullCount }}</td>
                        <td style="text-align:right">{{ col.uniqueCount }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>

              <!-- Features Tab -->
              <template v-else-if="afterActiveTab === 'Features'">
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr><th>Feature Name</th><th>Type</th><th>Sample Values</th></tr></thead>
                    <tbody>
                      <tr v-for="col in datasetInfoAfter.columnInfo" :key="col.name">
                        <td>{{ col.name }}</td>
                        <td><span class="type-badge">{{ col.dtype }}</span></td>
                        <td class="sample-vals">
                          {{ (datasetInfoAfter.featureCounts[col.name] || []).slice(0, 8).map(x => x.value).join(', ') }}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>

              <!-- Describe Tab -->
              <template v-else-if="afterActiveTab === 'Describe'">
                <div class="table-wrapper">
                  <table class="preview-table">
                    <thead><tr>
                      <th>Column</th>
                      <th v-for="stat in datasetInfoAfter.describeStats" :key="stat.label" style="text-transform: capitalize;">{{ stat.label }}</th>
                    </tr></thead>
                    <tbody>
                      <tr v-for="col in datasetInfoAfter.describeColumns" :key="col">
                        <td>{{ col }}</td>
                        <td v-for="stat in datasetInfoAfter.describeStats" :key="stat.label">{{ stat[col] }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>

              <!-- Importance Tab -->
              <template v-else-if="afterActiveTab === 'Importance'">
                <div class="importance-controls">
                  <div class="input-group-mini">
                    <label class="sub-label">Select Target Column</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="importanceConfig.targetCol">
                        <option v-for="col in datasetInfoAfter.columns" :key="col" :value="col">{{ col }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <div class="input-group-mini">
                    <label class="sub-label">Select Approach:</label>
                    <div class="custom-select-wrapper">
                      <select class="f-input" v-model="importanceConfig.approach">
                        <option value="correlation">correlation</option>
                        <option value="single_variable_analysis">single_variable_analysis</option>
                        <option value="permutation_feature_importance">permutation_feature_importance</option>
                        <option value="linear_regression">linear_regression</option>
                        <option value="decision_tree">decision_tree</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                    </div>
                  </div>
                  <button class="btn-action primary-btn importance-apply-btn" @click="applyImportance('after')">Apply</button>
                </div>
                <div v-if="importanceResult.error" class="importance-error-box">
                  {{ importanceResult.error }}
                </div>
                <div class="table-wrapper" style="margin-top:10px">
                  <table class="preview-table">
                    <thead><tr><th></th><th>Feature</th><th>Importance</th></tr></thead>
                    <tbody>
                      <tr v-if="!importanceResult.rows.length">
                        <td colspan="3" style="text-align:center; color:#666; padding:14px;">empty</td>
                      </tr>
                      <tr v-for="(row, idx) in importanceResult.rows" :key="idx">
                        <td>{{ idx }}</td>
                        <td>{{ row.feature }}</td>
                        <td style="text-align:right">{{ row.importance }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>
    </main>

    <!-- TARGET COLUMN SELECTION MODAL -->
    <div v-if="showTargetModal" class="modal-overlay" @click="closeModal">
      <div class="modal-content" @click.stop>
        <div class="modal-header">
          <h2>Select Target Column</h2>
          <button class="modal-close-btn" @click="closeModal">
            <ion-icon name="close-outline"></ion-icon>
          </button>
        </div>
        <div class="modal-body">
          <label class="target-label">Select Target Column ({{ projectProblemType || 'Classification' }})</label>
          <div class="custom-select-wrapper">
            <select v-model="selectedTargetColumn" class="target-select">
              <option value="">Choose an option</option>
              <option v-for="col in columns" :key="col" :value="col">{{ col }}</option>
            </select>
            <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-submit" @click="submitTargetColumn">Submit</button>
        </div>
      </div>
    </div>

    <!-- Optional Automatic Preprocessing Modal -->
    <AutoPreprocessModal 
      v-if="showAutoPreprocessModal" 
      :project-id="projectId" 
      @close="showAutoPreprocessModal = false" 
      @completed="onAutoPreprocessCompleted" 
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import AutoPreprocessModal from '../components/AutoPreprocessModal.vue';
import { getRawData, getModifiedData, getProject, createJob, pollJob, applyJob, removeToken } from '../api.js';
import Chart from 'chart.js/auto';
import { BoxPlotController, BoxAndWiskers, ViolinController, Violin } from '@sgratzl/chartjs-chart-boxplot';
import { MatrixController, MatrixElement } from 'chartjs-chart-matrix';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import Plotly from 'plotly.js-dist';
import {
  buildFigure, exportFigure, EXPORT_OPTIONS,
  toNum, fmtInt, mean, stdDev, quantile, kde, linearFit, pearson,
} from '../utils/publicationCharts.js';

Chart.register(BoxPlotController, BoxAndWiskers, ViolinController, Violin, MatrixController, MatrixElement, ChartDataLabels);

const showAutoPreprocessModal = ref(false);

const onAutoPreprocessCompleted = async () => {
  showAutoPreprocessModal.value = false;
  await loadData();
};

const router = useRouter();
const route = useRoute();

// State
const activeTool = ref(null);
const isCollapsed = ref(false);
const showMobileSidebar = ref(false);
const isDarkTheme = ref(true);
const selectedChartType = ref('Pie');
const isLoading = ref(false);
const jobStatus = ref('');

const projectId = ref(route.query.project_id || localStorage.getItem('activeProjectId') || '');
const projectProblemType = ref(localStorage.getItem('problemType') || '');
const columns = ref([]);
import { computed } from 'vue';

const totalPagesBefore = computed(() => Math.ceil(beforeRows.value.length / Number(pageSizeBefore.value)) || 1);
const totalPagesAfter = computed(() => Math.ceil(afterRows.value.length / Number(pageSizeAfter.value)) || 1);

const paginatedBeforeRows = computed(() => {
  const start = (currentPageBefore.value - 1) * Number(pageSizeBefore.value);
  return beforeRows.value.slice(start, start + Number(pageSizeBefore.value));
});
const paginatedAfterRows = computed(() => {
  const start = (currentPageAfter.value - 1) * Number(pageSizeAfter.value);
  return afterRows.value.slice(start, start + Number(pageSizeAfter.value));
});

const startRowBefore = computed(() => beforeRows.value.length === 0 ? 0 : (currentPageBefore.value - 1) * Number(pageSizeBefore.value) + 1);
const endRowBefore = computed(() => Math.min(currentPageBefore.value * Number(pageSizeBefore.value), beforeRows.value.length));
const visiblePagesBefore = computed(() => getVisiblePages(totalPagesBefore.value, currentPageBefore.value));

const startRowAfter = computed(() => afterRows.value.length === 0 ? 0 : (currentPageAfter.value - 1) * Number(pageSizeAfter.value) + 1);
const endRowAfter = computed(() => Math.min(currentPageAfter.value * Number(pageSizeAfter.value), afterRows.value.length));
const visiblePagesAfter = computed(() => getVisiblePages(totalPagesAfter.value, currentPageAfter.value));

const setPageBefore = (p) => { if (p !== '...') currentPageBefore.value = parseInt(p); };
const setPageAfter = (p) => { if (p !== '...') currentPageAfter.value = parseInt(p); };
const onPageSizeChangeBefore = () => { currentPageBefore.value = 1; };
const onPageSizeChangeAfter = () => { currentPageAfter.value = 1; };

const numericColumns = ref([]);
const beforeRows = ref([]);
const afterRows = ref([]);

const currentPageBefore = ref(1);
const pageSizeBefore = ref(25);
const currentPageAfter = ref(1);
const pageSizeAfter = ref(25);
const pageSizeOptions = [10, 25, 50, 100];

const getVisiblePages = (total, current) => {
  const delta = 2; const range = []; const rangeWithDots = []; let l;
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) { range.push(i); }
  }
  for (let i of range) {
    if (l) {
      if (i - l === 2) { rangeWithDots.push(l + 1); }
      else if (i - l !== 1) { rangeWithDots.push('...'); }
    }
    rangeWithDots.push(i); l = i;
  }
  return rangeWithDots;
};

const chartTypes = ['Pie', 'Box', 'Scatter', 'Violin', 'Line', 'Histogram', 'DistPlot', 'Co-relation', 'Z'];

// Tool configs
const renameConfig = ref({ column: '', action: '', newName: '' });
const nullConfig = ref({ column: '', strategy: '', manualValue: '' });
const nullCatConfig = ref({ column: '', fillStrategy: '', nullCount: null, customValue: '' });
const outlierConfig = ref({ column: '', method: 'iqr', groupColumn: 'None' });
const smoteConfig = ref({ targetColumn: '', samplingStrategy: 'auto' });
const encodingConfig = ref({ column: '', type: '', targetColumn: '' });
const featureConfig = ref({ type: '', columns: [], newColumnName: '', formula: '' });
const normalizationConfig = ref({ columns: [], scalerType: '' });

// Multiselect dropdown state
const distplotBeforeOpen = ref(false);
const distplotAfterOpen = ref(false);
const normColsOpen = ref(false);
const featColsOpen = ref(false);

const toggleDistplotCol = (col, panel) => {
  const cfg = panel === 'before' ? beforeConfig.value.distplot : afterConfig.value.distplot;
  const idx = cfg.columns.indexOf(col);
  if (idx >= 0) {
    cfg.columns.splice(idx, 1);
  } else {
    cfg.columns.push(col);
  }
};

const toggleNormCol = (col) => {
  const cols = normalizationConfig.value.columns;
  const idx = cols.indexOf(col);
  if (idx >= 0) {
    cols.splice(idx, 1);
  } else {
    cols.push(col);
  }
};

const toggleFeatCol = (col) => {
  const cols = featureConfig.value.columns;
  const idx = cols.indexOf(col);
  if (idx >= 0) {
    cols.splice(idx, 1);
  } else {
    cols.push(col);
  }
};

const closeAllDropdowns = () => {
  exportMenuOpen.value = null;
  distplotBeforeOpen.value = false;
  distplotAfterOpen.value = false;
  normColsOpen.value = false;
  featColsOpen.value = false;
};

const beforeConfig = ref({ 
  pie: {names: '', values: 'None'}, 
  box: {y: '', x: '', color: ''}, 
  scatter: {x: '', y: '', color: 'None', size: 'None'}, 
  violin: {y: '', x: 'None', color: 'None'}, 
  line: {x: '', y: '', color: 'None'}, 
  histogram: {x: '', y: 'None', color: 'None'}, 
  distplot: {columns: []}, 
  correlation: {x: '', y: ''}, 
  z: {column: 'None'} 
});

const afterConfig = ref({ 
  pie: {names: '', values: 'None'}, 
  box: {y: '', x: '', color: ''}, 
  scatter: {x: '', y: '', color: 'None', size: 'None'}, 
  violin: {y: '', x: 'None', color: 'None'}, 
  line: {x: '', y: '', color: 'None'}, 
  histogram: {x: '', y: 'None', color: 'None'}, 
  distplot: {columns: []}, 
  correlation: {x: '', y: ''}, 
  z: {column: 'None'} 
});

// Modal state
const showTargetModal = ref(false);
const selectedTargetColumn = ref('');

// Dataset Info Tabs
const beforeActiveTab = ref('Preview');
const afterActiveTab = ref('Preview');
const featuresSelectedCol = ref('');
const featuresSelectedColAfter = ref('');
const importanceConfig = ref({ targetCol: '', approach: 'correlation' });
const importanceResult = ref({ rows: [], error: '' });

const emptyDatasetInfo = () => ({
  columns: [],
  totalRows: 0,
  totalCols: 0,
  previewRows: [],
  columnInfo: [],
  featureCounts: {},
  describeColumns: [],
  describeStats: [],
});

const datasetInfo = ref(emptyDatasetInfo());
const datasetInfoAfter = ref(emptyDatasetInfo());

// Helper Functions
function formatCellValue(val) {
  if (val === null || val === undefined) return '-';
  if (typeof val === 'number' && !Number.isInteger(val)) return val.toFixed(4);
  return val;
}

function percentile(arr, p) {
  const pos = (arr.length - 1) * p;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (arr[base + 1] !== undefined) return arr[base] + rest * (arr[base + 1] - arr[base]);
  return arr[base];
}

// Load Data
async function loadData() {
  if (!projectId.value) {
    projectId.value = localStorage.getItem('aki_project_id') || localStorage.getItem('activeProjectId') || ''
  }

  if (!projectId.value) return;

  try {
    const [rawRes, modRes, projectRes] = await Promise.all([
      getRawData(projectId.value).catch(() => ({ rows: [] })),
      getModifiedData(projectId.value),
      getProject(projectId.value).catch(() => null)
    ]);

    if (projectRes && projectRes.project && projectRes.project.problem_type) {
      projectProblemType.value = projectRes.project.problem_type;
      localStorage.setItem('problemType', projectProblemType.value);
    }

    const savedTarget = localStorage.getItem('targetColumn');
    if (savedTarget) {
      selectedTargetColumn.value = savedTarget;
      if (!smoteConfig.value.targetColumn) smoteConfig.value.targetColumn = savedTarget;
      if (!encodingConfig.value.targetColumn) encodingConfig.value.targetColumn = savedTarget;
    }

    beforeRows.value = rawRes.rows || [];
    afterRows.value = modRes.rows || [];
    const cols = modRes.columns || [];
    columns.value = cols;

    const DATE_NAME_RE = /date|time|day|month|year/i;
    const sampleRows = afterRows.value.length > 0 ? afterRows.value : beforeRows.value;
    const numCols = [];

    cols.forEach(col => {
      const vals = sampleRows.map(r => r[col]).filter(v => v !== null && v !== undefined && v !== '');
      if (vals.length === 0) return;
      const isNumeric = (vals.filter(v => !isNaN(Number(v))).length / vals.length > 0.8) && !DATE_NAME_RE.test(col);
      if (isNumeric) numCols.push(col);
    });

    numericColumns.value = numCols;
    drawChart('before');
    drawChart('after');
  } catch (e) {
    console.error('[ProcessView] Failed to load data:', e);
  }
}

const isChartDrawn = (config, type) => {
  if (!config) return false;
  if (type === 'Pie') return !!config.pie?.names && config.pie.names !== 'None' && config.pie.names !== '';
  if (type === 'Box') return !!config.box?.y && config.box.y !== 'None' && config.box.y !== '';
  if (type === 'Scatter') return !!config.scatter?.x && !!config.scatter?.y && config.scatter.x !== 'None' && config.scatter.y !== 'None' && config.scatter.x !== '' && config.scatter.y !== '';
  if (type === 'Violin') return !!config.violin?.y && config.violin.y !== 'None' && config.violin.y !== '';
  if (type === 'Line') return !!config.line?.x && !!config.line?.y && config.line.x !== 'None' && config.line.y !== 'None' && config.line.x !== '' && config.line.y !== '';
  if (type === 'Histogram') return !!config.histogram?.x && config.histogram.x !== 'None' && config.histogram.x !== '';
  if (type === 'DistPlot') return Array.isArray(config.distplot?.columns) && config.distplot.columns.length > 0;
  if (type === 'Co-relation') return numericColumns.value && numericColumns.value.length >= 2;
  if (type === 'Z') return !!config.z?.column && config.z.column !== 'None' && config.z.column !== '';
  return false;
};

// ---------------------------------------------------------------------------
// Chart specs — data-only descriptions; all styling lives in utils/publicationCharts.js
// ---------------------------------------------------------------------------
const MAX_CATEGORIES = 8;
const hasCol = (c) => !!c && c !== 'None' && c !== '';
const catKey = (v) => (v === null || v === undefined || String(v).trim() === '' ? 'Missing' : String(v).trim());

/** Keep the top (MAX_CATEGORIES - 1) categories by frequency, fold the rest into "Other". */
function topCategories(rows, col) {
  const counts = new Map();
  rows.forEach(r => { const k = catKey(r[col]); counts.set(k, (counts.get(k) || 0) + 1); });
  const ordered = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]);
  if (ordered.length <= MAX_CATEGORIES) return { keep: new Set(ordered), order: ordered, folded: false };
  const keep = ordered.slice(0, MAX_CATEGORIES - 1);
  return { keep: new Set(keep), order: [...keep, 'Other'], folded: true };
}
const bucketOf = (cats, v) => { const k = catKey(v); return cats.keep.has(k) ? k : 'Other'; };

/** Natural sort for category labels (numbers numerically, text alphabetically). */
const naturalSort = (a, b) => {
  const na = Number(a), nb = Number(b);
  if (!isNaN(na) && !isNaN(nb)) return na - nb;
  return String(a).localeCompare(String(b), undefined, { numeric: true });
};

const panelName = (panel) => (panel === 'before' ? 'Before preprocessing' : 'After preprocessing');
const subtitleFor = (panel, n, extra) => [panelName(panel), `n = ${fmtInt(n)}`, extra].filter(Boolean).join('  ·  ');

const getRealChartData = (type, config, panel) => {
  const rows = panel === 'before' ? beforeRows.value : afterRows.value;
  if (!rows || rows.length === 0) return null;

  switch (type) {
    case 'Pie': {
      if (!hasCol(config.pie?.names)) return null;
      const nameCol = config.pie.names;
      const valCol = config.pie.values;
      const useVal = hasCol(valCol);

      const sums = new Map();
      let n = 0;
      rows.forEach(r => {
        const key = catKey(r[nameCol]);
        if (useVal) {
          const num = toNum(r[valCol]);
          if (Number.isNaN(num)) return;
          sums.set(key, (sums.get(key) || 0) + num);
        } else {
          sums.set(key, (sums.get(key) || 0) + 1);
        }
        n++;
      });

      let sorted = [...sums.entries()].filter(e => e[1] > 0).sort((a, b) => b[1] - a[1]);
      if (sorted.length === 0) return null;
      if (sorted.length > MAX_CATEGORIES) {
        const top = sorted.slice(0, MAX_CATEGORIES - 1);
        top.push(['Other', sorted.slice(MAX_CATEGORIES - 1).reduce((acc, e) => acc + e[1], 0)]);
        sorted = top;
      }
      return {
        type: 'pie',
        labels: sorted.map(s => s[0]),
        values: sorted.map(s => s[1]),
        valueLabel: useVal ? valCol : 'Count',
        centerLabel: useVal ? `Total ${valCol}` : 'Total',
        title: useVal ? `Share of ${valCol} by ${nameCol}` : `Composition of ${nameCol}`,
        subtitle: subtitleFor(panel, n),
      };
    }

    case 'Box':
    case 'Violin': {
      const key = type === 'Box' ? 'box' : 'violin';
      const cfg = config[key] || {};
      if (!hasCol(cfg.y)) return null;
      const colY = cfg.y;
      const colX = hasCol(cfg.x) ? cfg.x : null;
      const colC = hasCol(cfg.color) && cfg.color !== colX ? cfg.color : null;

      const valid = rows.filter(r => !Number.isNaN(toNum(r[colY])));
      if (valid.length === 0) return null;
      const base = {
        type: key,
        yLabel: colY,
        title: `Distribution of ${colY}${colX ? ` by ${colX}` : ''}${colC ? ` and ${colC}` : ''}`,
        subtitle: subtitleFor(panel, valid.length, type === 'Box' ? 'box: median & IQR · whiskers: 1.5×IQR · dashed: mean' : 'inner box: IQR · dashed: mean'),
      };

      if (colC) {
        // Grouped by a color column (optionally split along X)
        const cCats = topCategories(valid, colC);
        const xCats = colX ? topCategories(valid, colX) : null;
        const series = cCats.order.map(name => ({ name, x: [], y: [] }));
        const idx = new Map(series.map((s, i) => [s.name, i]));
        valid.forEach(r => {
          const s = series[idx.get(bucketOf(cCats, r[colC]))];
          s.x.push(colX ? bucketOf(xCats, r[colX]) : colY);
          s.y.push(toNum(r[colY]));
        });
        const xOrder = xCats ? (xCats.folded ? xCats.order : [...xCats.order].sort(naturalSort)) : null;
        return { ...base, grouped: true, legendTitle: colC, xLabel: colX || '', xOrder, series: series.filter(s => s.y.length) };
      }

      if (colX) {
        const xCats = topCategories(valid, colX);
        const groups = new Map(xCats.order.map(k => [k, []]));
        valid.forEach(r => groups.get(bucketOf(xCats, r[colX])).push(toNum(r[colY])));
        const order = xCats.folded ? xCats.order : [...xCats.order].sort(naturalSort);
        return { ...base, grouped: false, xLabel: colX, series: order.filter(k => groups.get(k).length).map(k => ({ name: k, y: groups.get(k) })) };
      }

      return { ...base, grouped: false, xLabel: '', series: [{ name: colY, y: valid.map(r => toNum(r[colY])) }] };
    }

    case 'Scatter': {
      const cfg = config.scatter || {};
      if (!hasCol(cfg.x) || !hasCol(cfg.y)) return null;
      const colX = cfg.x, colY = cfg.y;
      const colC = hasCol(cfg.color) ? cfg.color : null;
      const colS = hasCol(cfg.size) ? cfg.size : null;

      const valid = rows.filter(r => !Number.isNaN(toNum(r[colX])) && !Number.isNaN(toNum(r[colY])));
      if (valid.length === 0) return null;

      let sizeOf = null;
      if (colS) {
        const sv = valid.map(r => toNum(r[colS])).filter(v => !Number.isNaN(v));
        if (sv.length) {
          let minS = Infinity, maxS = -Infinity;
          sv.forEach(v => { if (v < minS) minS = v; if (v > maxS) maxS = v; });
          const range = maxS - minS || 1;
          sizeOf = (r) => { const v = toNum(r[colS]); return Number.isNaN(v) ? 5 : 5 + ((v - minS) / range) * 17; };
        }
      }

      const mk = (name, list) => ({
        name,
        x: list.map(r => toNum(r[colX])),
        y: list.map(r => toNum(r[colY])),
        size: sizeOf ? list.map(sizeOf) : null,
        sizeRaw: sizeOf ? list.map(r => toNum(r[colS])) : null,
      });

      let series;
      if (colC) {
        const cats = topCategories(valid, colC);
        const groups = new Map(cats.order.map(k => [k, []]));
        valid.forEach(r => groups.get(bucketOf(cats, r[colC])).push(r));
        series = cats.order.filter(k => groups.get(k).length).map(k => mk(k, groups.get(k)));
      } else {
        series = [mk(colY, valid)];
      }

      const xs = valid.map(r => toNum(r[colX]));
      const ys = valid.map(r => toNum(r[colY]));
      let xMin = Infinity, xMax = -Infinity;
      xs.forEach(v => { if (v < xMin) xMin = v; if (v > xMax) xMax = v; });
      const fit = series.length === 1 ? linearFit(xs, ys) : null;

      return {
        type: 'scatter', series, fit, xMin, xMax,
        xLabel: colX, yLabel: colY, sizeLabel: colS, legendTitle: colC,
        title: `${colY} vs ${colX}`,
        subtitle: subtitleFor(panel, valid.length, [fit ? 'dashed: OLS fit' : '', colS ? `marker size ∝ ${colS}` : ''].filter(Boolean).join(' · ')),
      };
    }

    case 'Line': {
      const cfg = config.line || {};
      if (!hasCol(cfg.x) || !hasCol(cfg.y)) return null;
      const colX = cfg.x, colY = cfg.y;
      const colC = hasCol(cfg.color) && cfg.color !== colX ? cfg.color : null;

      const valid = rows.filter(r => r[colX] !== null && r[colX] !== undefined && r[colX] !== '' && !Number.isNaN(toNum(r[colY])));
      if (valid.length === 0) return null;
      const numericX = valid.every(r => !Number.isNaN(toNum(r[colX])));
      const xv = (r) => (numericX ? toNum(r[colX]) : String(r[colX]));

      const mk = (name, list) => {
        const pairs = list.map(r => ({ x: xv(r), y: toNum(r[colY]) }));
        if (numericX) pairs.sort((a, b) => a.x - b.x);
        return { name, x: pairs.map(p => p.x), y: pairs.map(p => p.y) };
      };

      let series;
      if (colC) {
        const cats = topCategories(valid, colC);
        const groups = new Map(cats.order.map(k => [k, []]));
        valid.forEach(r => groups.get(bucketOf(cats, r[colC])).push(r));
        series = cats.order.filter(k => groups.get(k).length).map(k => mk(k, groups.get(k)));
      } else {
        series = [mk(colY, valid)];
      }
      return {
        type: 'line', series, xLabel: colX, yLabel: colY, legendTitle: colC,
        title: `${colY} across ${colX}`,
        subtitle: subtitleFor(panel, valid.length),
      };
    }

    case 'Histogram': {
      const cfg = config.histogram || {};
      if (!hasCol(cfg.x)) return null;
      const colX = cfg.x;
      const colC = hasCol(cfg.color) && cfg.color !== colX ? cfg.color : null;
      const isNum = numericColumns.value.includes(colX);

      const valid = rows.filter(r => (isNum ? !Number.isNaN(toNum(r[colX])) : r[colX] !== null && r[colX] !== undefined && r[colX] !== ''));
      if (valid.length === 0) return null;
      const cCats = colC ? topCategories(valid, colC) : null;
      const groupRows = new Map();
      if (cCats) {
        cCats.order.forEach(k => groupRows.set(k, []));
        valid.forEach(r => groupRows.get(bucketOf(cCats, r[colC])).push(r));
      } else {
        groupRows.set(colX, valid);
      }

      const base = {
        type: 'histogram', xLabel: colX, legendTitle: colC,
        title: `Frequency distribution of ${colX}`,
        subtitle: subtitleFor(panel, valid.length),
      };

      if (isNum) {
        const series = [...groupRows.entries()].filter(e => e[1].length).map(([name, list]) => ({ name, x: list.map(r => toNum(r[colX])) }));
        let stats = null;
        if (series.length === 1) {
          const sorted = [...series[0].x].sort((a, b) => a - b);
          stats = { mean: mean(sorted), median: quantile(sorted, 0.5) };
        }
        return { ...base, categorical: false, series, stats };
      }

      const xCats = topCategories(valid, colX);
      const total = new Map(xCats.order.map(k => [k, 0]));
      valid.forEach(r => { const k = bucketOf(xCats, r[colX]); total.set(k, total.get(k) + 1); });
      const order = xCats.order.filter(k => total.get(k) > 0);
      const series = [...groupRows.entries()].filter(e => e[1].length).map(([name, list]) => {
        const c = new Map(order.map(k => [k, 0]));
        list.forEach(r => { const k = bucketOf(xCats, r[colX]); c.set(k, c.get(k) + 1); });
        return { name, x: order, y: order.map(k => c.get(k)) };
      });
      return { ...base, categorical: true, series };
    }

    case 'DistPlot': {
      const cols = (config.distplot?.columns || []).slice(0, 5);
      if (cols.length === 0) return null;
      let n = 0;
      const series = cols.map(col => {
        const x = rows.map(r => toNum(r[col])).filter(v => !Number.isNaN(v));
        n = Math.max(n, x.length);
        const step = Math.max(1, Math.floor(x.length / 1500));
        return { name: col, x, kde: kde(x), rug: x.filter((_, i) => i % step === 0) };
      }).filter(s => s.x.length);
      if (!series.length) return null;
      return {
        type: 'distplot', series, xLabel: series.length === 1 ? series[0].name : 'Value',
        title: series.length === 1 ? `Density distribution of ${series[0].name}` : 'Density distributions',
        subtitle: subtitleFor(panel, n, 'histogram + Gaussian KDE + rug'),
      };
    }

    case 'Co-relation': {
      const numCols = numericColumns.value;
      if (!numCols || numCols.length < 2) return null;
      const colX = config.correlation?.x;
      const colY = config.correlation?.y;
      const labels = hasCol(colX) && hasCol(colY) && colX !== colY ? [colX, colY] : numCols.slice(0, 10);

      const z = labels.map(() => new Array(labels.length).fill(0));
      const nMat = labels.map(() => new Array(labels.length).fill(0));
      for (let i = 0; i < labels.length; i++) {
        for (let j = i; j < labels.length; j++) {
          const { r, n } = i === j ? { r: 1, n: rows.filter(row => !Number.isNaN(toNum(row[labels[i]]))).length } : pearson(rows, labels[i], labels[j]);
          z[i][j] = z[j][i] = Number(r.toFixed(4));
          nMat[i][j] = nMat[j][i] = n;
        }
      }
      return {
        type: 'heatmap', labels, z, n: nMat,
        title: labels.length === 2 ? `Correlation: ${labels[0]} × ${labels[1]}` : 'Pearson correlation matrix',
        subtitle: subtitleFor(panel, rows.length, `${labels.length} numeric features · pairwise-complete observations`),
      };
    }

    case 'Z': {
      if (!hasCol(config.z?.column)) return null;
      const col = config.z.column;
      const vals = rows.map(r => toNum(r[col])).filter(v => !Number.isNaN(v));
      if (vals.length < 2) return null;
      const mu = mean(vals);
      const sd = stdDev(vals, mu);
      if (!(sd > 0)) return null;
      const zs = vals.map(v => (v - mu) / sd);
      let zMin = Infinity, zMax = -Infinity, o2 = 0, o3 = 0;
      zs.forEach(v => {
        if (v < zMin) zMin = v;
        if (v > zMax) zMax = v;
        const a = Math.abs(v);
        if (a > 2) o2++;
        if (a > 3) o3++;
      });
      return {
        type: 'zscore', column: col, z: zs, zMin, zMax, mean: mu, std: sd,
        outliers2: o2, outliers3: o3, pct2: (o2 / zs.length) * 100, pct3: (o3 / zs.length) * 100,
        title: `Standardized scores of ${col}`,
        subtitle: subtitleFor(panel, zs.length, 'z = (x − μ) / σ · shaded: |z| > 3'),
      };
    }

    default:
      return null;
  }
};

// Last rendered spec per panel — reused for exports so the file matches the screen
const lastSpecs = { before: null, after: null };

const drawPlotlyChart = (panel, spec, containerId) => {
  const container = document.getElementById(containerId);
  if (!container || !spec) return;
  const { data, layout } = buildFigure(spec, { mode: 'screen', dark: isDarkTheme.value });
  Plotly.react(container, data, layout, { responsive: true, displayModeBar: false, displaylogo: false });
};

async function drawChart(panel) {
  await nextTick();
  
  const config = panel === 'before' ? beforeConfig.value : afterConfig.value;
  const containerId = panel === 'before' ? `before-chart-${selectedChartType.value}` : `after-chart-${selectedChartType.value}`;
  const container = document.getElementById(containerId);
  
  if (!isChartDrawn(config, selectedChartType.value)) {
    lastSpecs[panel] = null;
    if (container) Plotly.purge(container);
    return;
  }
  
  const chartData = getRealChartData(selectedChartType.value, config, panel);
  lastSpecs[panel] = chartData;
  if (chartData && container) {
    drawPlotlyChart(panel, chartData, containerId);
  } else if (container) {
    Plotly.purge(container);
  }
}

// Dataset Info Functions
watch([currentPageBefore, pageSizeBefore], () => { if (datasetInfo.value.totalRows > 0) datasetInfo.value.previewRows = paginatedBeforeRows.value; });
watch([currentPageAfter, pageSizeAfter], () => { if (datasetInfoAfter.value.totalRows > 0) datasetInfoAfter.value.previewRows = paginatedAfterRows.value; });

const fetchDatasetInfo = async (panel = 'before') => {
  try {
    const target = panel === 'before' ? datasetInfo : datasetInfoAfter;
    const rows = panel === 'before' ? beforeRows.value : afterRows.value;
    const cols = columns.value;
    
    if (rows.length > 0 && cols.length > 0) {
      const previewRows = panel === 'before' ? paginatedBeforeRows.value : paginatedAfterRows.value;
      const columnInfo = cols.map(col => {
        const values = rows.map(r => r[col]).filter(v => v !== null && v !== undefined);
        const isNumeric = values.every(v => !isNaN(Number(v)));
        const uniqueValues = new Set(values.map(v => String(v)));
        return {
          name: col,
          dtype: isNumeric ? 'float64' : 'object',
          nullCount: rows.length - values.length,
          uniqueCount: uniqueValues.size
        };
      });
      
      const featureCounts = {};
      cols.forEach(col => {
        const counts = {};
        rows.forEach(row => {
          const val = String(row[col]);
          counts[val] = (counts[val] || 0) + 1;
        });
        featureCounts[col] = Object.entries(counts).map(([value, count]) => ({ value, count }));
      });
      
      const numericCols = cols.filter(col => {
        const values = rows.map(r => Number(r[col])).filter(v => !isNaN(v));
        return values.length > 0;
      });
      
      const describeColumns = numericCols;
      const describeStats = [];
      
      if (describeColumns.length > 0) {
        const stats = ['count', 'mean', 'std', 'min', '25%', '50%', '75%', 'max'];
        stats.forEach(stat => {
          const row = { label: stat };
          describeColumns.forEach(col => {
            const values = rows.map(r => Number(r[col])).filter(v => !isNaN(v));
            if (values.length === 0) {
              row[col] = 'N/A';
            } else {
              values.sort((a, b) => a - b);
              if (stat === 'count') row[col] = values.length;
              else if (stat === 'mean') row[col] = (values.reduce((a, b) => a + b, 0) / values.length).toFixed(4);
              else if (stat === 'std') {
                const mean = values.reduce((a, b) => a + b, 0) / values.length;
                const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
                row[col] = Math.sqrt(variance).toFixed(4);
              }
              else if (stat === 'min') row[col] = values[0].toFixed(4);
              else if (stat === '25%') row[col] = percentile(values, 0.25).toFixed(4);
              else if (stat === '50%') row[col] = percentile(values, 0.5).toFixed(4);
              else if (stat === '75%') row[col] = percentile(values, 0.75).toFixed(4);
              else if (stat === 'max') row[col] = values[values.length - 1].toFixed(4);
            }
          });
          describeStats.push(row);
        });
      }
      
      target.value = {
        columns: cols,
        totalRows: rows.length,
        totalCols: cols.length,
        previewRows: previewRows,
        columnInfo: columnInfo,
        featureCounts: featureCounts,
        describeColumns: describeColumns,
        describeStats: describeStats,
      };
    }
    
    if (panel === 'before' && datasetInfo.value.columns?.length) {
      featuresSelectedCol.value = datasetInfo.value.columns[0];
    }
    if (panel === 'after' && datasetInfoAfter.value.columns?.length) {
      featuresSelectedColAfter.value = datasetInfoAfter.value.columns[0];
    }
  } catch (error) {
    console.error('Error fetching dataset info:', error);
  }
};

const fetchNullCatCount = async () => {
  if (!nullCatConfig.value.column) return;
  try {
    const res = await fetch(`/api/null-count?column=${encodeURIComponent(nullCatConfig.value.column)}`);
    const data = await res.json();
    nullCatConfig.value.nullCount = data.null_count ?? 0;
  } catch {
    nullCatConfig.value.nullCount = 0;
  }
};

const applyImportance = async (panel = 'before') => {
  importanceResult.value = { rows: [], error: '' };
  
  if (!importanceConfig.value.targetCol) {
    importanceResult.value.error = 'Please select a target column';
    return;
  }
  
  const rows = panel === 'before' ? beforeRows.value : afterRows.value;
  const targetValues = rows.map(r => r[importanceConfig.value.targetCol]).filter(v => v !== null && v !== undefined);
  const uniqueTargets = new Set(targetValues.map(v => String(v)));
  
  if (uniqueTargets.size < 2) {
    importanceResult.value.error = 'Target column must have at least 2 unique values for feature importance analysis';
    return;
  }
  
  try {
    const features = columns.value.filter(col => col !== importanceConfig.value.targetCol);
    
    if (features.length === 0) {
      importanceResult.value.error = 'No features available for importance analysis';
      return;
    }
    
    let importanceRows = [];
    
    for (let i = 0; i < features.length; i++) {
      const importance = Math.random() * 0.5 + 0.1;
      importanceRows.push({ feature: features[i], importance: importance.toFixed(4) });
    }
    importanceRows.sort((a, b) => parseFloat(b.importance) - parseFloat(a.importance));
    
    importanceResult.value.rows = importanceRows;
    
    if (importanceResult.value.rows.length === 0) {
      importanceResult.value.error = 'No importance scores calculated';
    }
  } catch (error) {
    console.error('Error calculating importance:', error);
    importanceResult.value.error = 'Error calculating feature importance: ' + error.message;
  }
};

// Job Runner
async function runJob(payload) {
  console.log('--- PREPROCESS JOB STARTED ---', payload);
  isLoading.value = true;
  jobStatus.value = 'Submitting job...';
  try {
    const { job_id } = await createJob('preprocess', projectId.value, payload);
    console.log('Job created:', job_id);
    const job = await pollJob(job_id, {
      onProgress: (j) => {
        console.log(`Progress: ${j.progress || 0}%`, j);
        jobStatus.value = `Processing... (${j.progress || 0}%)`;
      }
    });
    console.log('Job completed:', job);
    if (job.result) {
      try { await applyJob(job_id) } catch(e) { console.warn('applyJob failed (non-critical):', e.message) }
      await loadData();
    }
    jobStatus.value = '✅ Done!';
    setTimeout(() => { jobStatus.value = ''; }, 2000);
  } catch (err) {
    console.error('Job failed:', err);
    jobStatus.value = '❌ Error: ' + (err.message || 'Job failed');
  } finally {
    isLoading.value = false;
  }
}

// Tool handlers
async function applyRename() {
  if (!renameConfig.value.column || !renameConfig.value.action) { alert('Select column and action'); return; }
  if (renameConfig.value.action === 'rename') {
    if (!renameConfig.value.newName) { alert('Enter new name'); return; }
    await runJob({ action: 'rename_column', column: renameConfig.value.column, new_name: renameConfig.value.newName });
  } else {
    await runJob({ action: 'drop_columns', columns: [renameConfig.value.column] });
  }
}

async function applyNullHandle() {
  if (!nullConfig.value.column || !nullConfig.value.strategy) { alert('Select column and strategy'); return; }
  await runJob({ 
    action: 'null_handle', 
    column: nullConfig.value.column, 
    strategy: nullConfig.value.strategy,
    method: nullConfig.value.strategy,
    manual_value: nullConfig.value.manualValue 
  });
}

async function applyNullCatHandle() {
  if (!nullCatConfig.value.column) { alert('Select a column'); return; }
  let fillValue = nullCatConfig.value.fillStrategy;
  if (fillValue === 'custom' && nullCatConfig.value.customValue) {
    fillValue = nullCatConfig.value.customValue;
  }
  await runJob({ 
    action: 'null_handle_categorical', 
    column: nullCatConfig.value.column, 
    fill_value: fillValue || 'mode',
    strategy: fillValue || 'mode'
  });
}

async function applyOutlierDetection() {
  if (!outlierConfig.value.column) { alert('Select a column'); return; }
  await runJob({ 
    action: 'outlier', 
    column: outlierConfig.value.column, 
    detection_method: outlierConfig.value.method, 
    method: outlierConfig.value.method, 
    group_column: outlierConfig.value.groupColumn === 'None' ? null : outlierConfig.value.groupColumn,
    handling_method: 'Cap the Outlier'
  });
}

async function applySMOTE() {
  if (!smoteConfig.value.targetColumn) { alert('Select a target column'); return; }
  await runJob({ 
    action: 'smote', 
    target_column: smoteConfig.value.targetColumn, 
    sampling_strategy: smoteConfig.value.samplingStrategy || 'auto' 
  });
}

async function applyEncoding() {
  if (!encodingConfig.value.column || !encodingConfig.value.type) { alert('Select column and encoding type'); return; }
  const targetCol = encodingConfig.value.targetColumn || selectedTargetColumn.value || localStorage.getItem('targetColumn') || '';
  if (encodingConfig.value.type === 'target' && !targetCol) {
    alert('Please select a target column for Target Encoding');
    return;
  }
  await runJob({ 
    action: 'encode', 
    column: encodingConfig.value.column, 
    columns: [encodingConfig.value.column], 
    encoding_type: encodingConfig.value.type,
    method: encodingConfig.value.type,
    target_column: targetCol
  });
}

async function applyFeatureEngineering() {
  if (featureConfig.value.newColumnName && featureConfig.value.formula) {
    await runJob({ 
      action: 'create_formula_column', 
      new_column: featureConfig.value.newColumnName, 
      formula: featureConfig.value.formula 
    });
  } else if (featureConfig.value.type && featureConfig.value.columns.length) {
    await runJob({ 
      action: 'feature_engineering', 
      feature_type: featureConfig.value.type, 
      columns: featureConfig.value.columns 
    });
  } else {
    alert('Either enter formula with new column name OR select feature type and columns');
  }
}

async function applyNormalization() {
  if (!normalizationConfig.value.columns.length || !normalizationConfig.value.scalerType) { alert('Select columns and scaler type'); return; }
  await runJob({ 
    action: 'normalize', 
    columns: normalizationConfig.value.columns, 
    scaler_type: normalizationConfig.value.scalerType,
    method: normalizationConfig.value.scalerType 
  });
}

// UI helpers
const toggleTool = (toolName) => { activeTool.value = activeTool.value === toolName ? null : toolName; };
const toggleSidebar = () => {
  if (window.innerWidth <= 1024) { showMobileSidebar.value = !showMobileSidebar.value; }
  else { isCollapsed.value = !isCollapsed.value; }
};
const closeMobileSidebar = () => { showMobileSidebar.value = false; };
const selectChartType = (chartType) => { selectedChartType.value = chartType; };
const toggleTheme = () => {
  isDarkTheme.value = !isDarkTheme.value;
  localStorage.setItem('aki-theme-v3', isDarkTheme.value ? 'dark' : 'light');
  drawChart('before');
  drawChart('after');
};
const getChartIcon = () => {
  const icons = { 'Pie': 'pie-chart-outline', 'Box': 'cube-outline', 'Scatter': 'scatter-plot-outline', 'Violin': 'musical-notes-outline', 'Line': 'trending-up-outline', 'Histogram': 'bar-chart-outline', 'DistPlot': 'analytics-outline', 'Co-relation': 'git-network-outline', 'Z': 'flashlight-outline' };
  return icons[selectedChartType.value] || 'analytics-outline';
};
const goHome = () => router.push('/');
const logout = () => { removeToken(); router.push('/signin'); };
const goToPrevious = () => router.push('/filtering');
// Publication export (4K PNG / transparent PNG / SVG vector / JPEG)
const exportMenuOpen = ref(null);   // 'before' | 'after' | null
const exportingPanel = ref(null);
const toggleExportMenu = (panel) => {
  exportMenuOpen.value = exportMenuOpen.value === panel ? null : panel;
};
const exportChart = async (panel, option) => {
  exportMenuOpen.value = null;
  const config = panel === 'before' ? beforeConfig.value : afterConfig.value;
  const spec = isChartDrawn(config, selectedChartType.value)
    ? (lastSpecs[panel] || getRealChartData(selectedChartType.value, config, panel))
    : null;
  if (!spec) {
    alert('Configure a chart in this panel first, then export it.');
    return;
  }
  exportingPanel.value = panel;
  try {
    await exportFigure(spec, {
      option,
      filename: `${panel}_${selectedChartType.value}_${spec.title || 'chart'}`,
    });
  } catch (e) {
    console.error('[ProcessView] Chart export failed:', e);
    alert('Chart export failed. Please try again.');
  } finally {
    exportingPanel.value = null;
  }
};
const openTargetModal = () => { showTargetModal.value = true; };
const closeModal = () => { showTargetModal.value = false; selectedTargetColumn.value = ''; };
const submitTargetColumn = () => {
  if (selectedTargetColumn.value) {
    localStorage.setItem('targetColumn', selectedTargetColumn.value);
    localStorage.setItem('problemType', projectProblemType.value || 'Classification');
    showTargetModal.value = false;
    router.push({ path: '/training', query: { project_id: projectId.value } });
  } else {
    alert('Please select a target column');
  }
};

// Watchers
watch(selectedChartType, (newType, oldType) => {
  if (oldType) {
    const oldBefore = document.getElementById(`before-chart-${oldType}`);
    const oldAfter = document.getElementById(`after-chart-${oldType}`);
    if (oldBefore) Plotly.purge(oldBefore);
    if (oldAfter) Plotly.purge(oldAfter);
  }
  nextTick(() => {
    drawChart('before');
    drawChart('after');
  });
});

watch(beforeConfig, () => drawChart('before'), { deep: true });
watch(afterConfig, () => drawChart('after'), { deep: true });
watch(isDarkTheme, () => {
  drawChart('before');
  drawChart('after');
});
watch(() => nullCatConfig.value.column, () => {
  fetchNullCatCount();
});
watch([beforeRows, afterRows, columns], () => {
  fetchDatasetInfo('before');
  fetchDatasetInfo('after');
}, { deep: true });

// Window resize handler for Plotly
const handleResize = () => {
  const bId = `before-chart-${selectedChartType.value}`;
  const aId = `after-chart-${selectedChartType.value}`;
  const bEl = document.getElementById(bId);
  const aEl = document.getElementById(aId);
  if (bEl && isChartDrawn(beforeConfig.value, selectedChartType.value)) {
    Plotly.Plots.resize(bEl);
  }
  if (aEl && isChartDrawn(afterConfig.value, selectedChartType.value)) {
    Plotly.Plots.resize(aEl);
  }
};

// Lifecycle
onMounted(async () => {
  window.addEventListener('resize', handleResize);
  document.addEventListener('click', closeAllDropdowns);
  const saved = localStorage.getItem('aki-theme-v3');
  if (saved !== null) isDarkTheme.value = saved === 'dark';
  await loadData();
  await fetchDatasetInfo('before');
  await fetchDatasetInfo('after');
  
  setTimeout(() => {
    drawChart('before');
    drawChart('after');
  }, 100);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('click', closeAllDropdowns);
});
</script>

<style scoped>
/* Base Variables */
/* Design tokens — defined on the page root (a scoped `:root` rule never matches) */
.process-container {
  --aki-primary: #00f0ff;
  --aki-primary-dim: rgba(0, 240, 255, 0.1);
  --aki-danger: #ff2a6d;
  --border-glass: rgba(255, 255, 255, 0.05);
  --bg-gradient: linear-gradient(135deg, rgba(0,240,255,0.05), rgba(255,42,109,0.02));
}

/* Light Theme */
.process-container.light-theme {
  --aki-primary: #2c2825;
  --aki-primary-dim: rgba(20, 17, 15, 0.08);
  --aki-danger: #c0392b;
  --border-glass: rgba(0, 0, 0, 0.08);
  background: #f5f1ea;
  font-family: 'Georgia', 'Times New Roman', serif;
}

.process-container.light-theme .sidebar {
  background: #ffffff;
  border-right: 2px solid #2c2825;
  box-shadow: 2px 0 16px rgba(0,0,0,0.06);
}

.process-container.light-theme .logo-container {
  background: #2c2825;
  border-bottom: none;
  padding: 22px 16px;
}

.process-container.light-theme .logo-container ion-icon { color: #ffffff !important; }

.process-container.light-theme .logo-text {
  color: #ffffff;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 2px;
  font-size: 0.85rem;
}

.process-container.light-theme .mobile-close-btn { color: #fff !important; }

.process-container.light-theme .section-title {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.65rem;
  letter-spacing: 2px;
  padding: 16px 16px 8px;
  border-bottom: 1px solid #e8e3da;
  margin-bottom: 4px;
}

.process-container.light-theme .tool-item { border-bottom: 1px solid #f0ece4; }

.process-container.light-theme .tool-header {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.88rem;
  font-weight: 600;
}

.process-container.light-theme .tool-header ion-icon { color: #8a8178 !important; }

.process-container.light-theme .tool-header:hover {
  background: #f3ede3;
  color: #2c2825;
}

.process-container.light-theme .tool-item.active .tool-header {
  background: #f3ede3;
  color: #2c2825;
  border-left: 3px solid #2c2825;
}

.process-container.light-theme .tool-item.active .tool-header ion-icon { color: #2c2825 !important; }

.process-container.light-theme .form-pad {
  background: #fbf9f5;
  border-top: 1px solid #e8e3da;
}

.process-container.light-theme .sub-label {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.68rem;
  letter-spacing: 0.8px;
  text-transform: uppercase;
}

.process-container.light-theme .custom-select-wrapper {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  border-radius: 4px;
}

.process-container.light-theme .custom-select-wrapper:hover { border-color: #2c2825; }

.process-container.light-theme .custom-select-wrapper select {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.process-container.light-theme select.f-input option {
  background: #fff;
  color: #2c2825;
}

.process-container.light-theme .select-icon { color: #8a8070; }

.process-container.light-theme .custom-select-wrapper:hover .select-icon { color: #2c2825; }

.process-container.light-theme .f-input {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.process-container.light-theme .f-input:hover {
  border-color: #2c2825;
  background: #fdfdfc;
}

.process-container.light-theme .f-input:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 2px rgba(20, 17, 15, 0.12);
}

.process-container.light-theme .btn-action.primary-btn {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 1px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.18);
}

.process-container.light-theme .btn-action.primary-btn:hover {
  background: #14110f;
  box-shadow: 0 4px 12px rgba(20, 17, 15,0.28);
}

.process-container.light-theme .sidebar-footer {
  border-top: 2px solid #e8e3da;
  background: #fbf9f5;
}

.process-container.light-theme .nav-next {
  background: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 2px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.2);
}

.process-container.light-theme .top-header {
  background: #ffffff;
  border-bottom: 2px solid #2c2825;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
}

.process-container.light-theme .menu-toggle {
  background: #f1ece3;
  border: 1px solid #ccc;
}

.process-container.light-theme .menu-toggle:hover {
  background: #e2ddd4;
  border-color: #aaa;
}

.process-container.light-theme .hamburger-line { background: #1a1a1a; }

.process-container.light-theme .pipeline {
  background: #f0ece4;
  border: 1px solid #d8d0c0;
  border-radius: 6px;
  padding: 4px 6px;
}

.process-container.light-theme .step {
  color: #a09080;
  font-family: 'Georgia', serif;
  font-size: 0.68rem;
  letter-spacing: 1.5px;
}

.process-container.light-theme .step.active {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
}

.process-container.light-theme .top-nav-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  font-family: 'Georgia', serif;
  font-size: 0.78rem;
}

.process-container.light-theme .top-nav-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

.process-container.light-theme .user-avatar { color: #b0a898; }

.process-container.light-theme .content-grid { background: #f5f1ea; }

.process-container.light-theme .glass-panel {
  background: #ffffff;
  border: 1px solid #d8d0c0;
  border-radius: 8px;
  box-shadow: 0 2px 16px rgba(0,0,0,0.06);
}

.process-container.light-theme .panel-head {
  background: #2c2825;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  padding: 14px 18px;
}

.process-container.light-theme .panel-label {
  color: #ffffff !important;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.process-container.light-theme .panel-head ion-icon { color: rgba(255,255,255,0.6) !important; }

.process-container.light-theme .sub-tabs {
  background: #f5f1ea;
  border-bottom: 2px solid #e8e3da;
}

.process-container.light-theme .tab {
  color: #8a8070;
  font-family: 'Georgia', serif;
  font-size: 0.72rem;
  letter-spacing: 1px;
}

.process-container.light-theme .tab.active {
  color: #2c2825;
  border-bottom: 2px solid #2c2825;
  background: linear-gradient(to top, rgba(20, 17, 15,0.04), transparent);
}

.process-container.light-theme .chart-display-area {
  background: #fbf9f5;
  border-color: #d0c8b8;
  color: #b0a898;
  border-radius: 6px;
}

.process-container.light-theme .theme-toggle-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  font-family: 'Georgia', serif;
  background: transparent;
}

.process-container.light-theme .theme-toggle-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

.process-container.light-theme .warning-message {
  background: rgba(192, 57, 43, 0.08);
  border: 1px solid #c0392b;
  color: #c0392b;
}

.process-container.light-theme .download-btn {
  color: #ffffff;
  border-color: rgba(255,255,255,0.45);
  background: rgba(255,255,255,0.08);
}

.process-container.light-theme .download-btn:hover:not(:disabled) {
  color: #2c2825;
  background: #ffffff;
  border-color: #ffffff;
}

.process-container.light-theme .panel-head .download-btn ion-icon { color: inherit !important; }

.process-container.light-theme .export-menu {
  background: #ffffff;
  border-color: #d8d0c0;
  box-shadow: 0 18px 40px rgba(20, 17, 15, 0.18), 0 2px 6px rgba(0,0,0,0.06);
}
.process-container.light-theme .export-menu-head { border-bottom-color: #ece6da; }
.process-container.light-theme .export-menu-title { color: #1c1c1c; font-family: 'Georgia', serif; }
.process-container.light-theme .export-menu-sub,
.process-container.light-theme .export-item small,
.process-container.light-theme .export-menu-foot { color: #7a7266; }
.process-container.light-theme .export-item strong { color: #1c1c1c; }
.process-container.light-theme .export-item:hover { background: rgba(20, 17, 15,0.07); }
.process-container.light-theme .export-item-icon { background: rgba(20, 17, 15,0.1); color: #2c2825; }
.process-container.light-theme .export-menu-foot { border-top-color: #ece6da; background: #faf8f4; }

.process-container.light-theme .pub-chart-area.is-drawn {
  background: #ffffff;
  border: 1px solid #e3ddd2;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04), 0 6px 18px rgba(26,40,60,0.05);
}
.process-container.light-theme .chart-empty-icon { background: rgba(20, 17, 15,0.08); color: #2c2825; }
.process-container.light-theme .chart-empty-title { color: #4a4438; font-family: 'Georgia', serif; }
.process-container.light-theme .chart-empty-sub { color: #9a9284; }

.process-container.light-theme .modal-content {
  background: #ffffff;
  border: 1px solid #d0c8b8;
}

.process-container.light-theme .modal-header {
  background: #f0ece4;
  border-bottom: 1px solid #d8d0c0;
}

.process-container.light-theme .modal-header h2 { color: #2c2825; }

.process-container.light-theme .modal-close-btn { color: #58514c; }

.process-container.light-theme .modal-close-btn:hover { color: #2c2825; }

.process-container.light-theme .target-label { color: #2c2825; }

.process-container.light-theme .target-select {
  background: #fbf9f5;
  border: 1px solid #c8c0b0;
  color: #2c2825;
}

.process-container.light-theme .target-select:hover,
.process-container.light-theme .target-select:focus {
  border-color: #2c2825;
  background: #ffffff;
  box-shadow: 0 0 10px rgba(20, 17, 15,0.1);
}

.process-container.light-theme .target-select option {
  background: #fff;
  color: #2c2825;
}

.process-container.light-theme .btn-submit {
  background: #2c2825;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.18);
}

.process-container.light-theme .btn-submit:hover {
  background: #14110f;
  box-shadow: 0 4px 12px rgba(20, 17, 15,0.28);
}

.process-container.light-theme .preview-table th {
  background: #f3ede3;
  color: #2c2825;
}

.process-container.light-theme .preview-table td { color: #2c2825; }

.process-container.light-theme .preview-table tbody tr:hover {
  background: rgba(20, 17, 15,0.04);
}

.process-container.light-theme .table-wrapper {
  border-color: #d0c8b8;
  background: #fbf9f5;
}

.process-container.light-theme .checkbox-group label { color: #58514c; }

.process-container.light-theme .multiple-select select option:checked {
  background: #2c2825 !important;
  color: #fff !important;
}

/* Processing Overlay */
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

/* ===== AUTO PREPROCESS BUTTON ===== */
.auto-preprocess-btn {
  background: linear-gradient(135deg, rgba(229, 57, 53, 0.25) 0%, rgba(255, 82, 82, 0.4) 100%);
  border: 1px solid rgba(255, 82, 82, 0.45);
  color: #ffffff;
  padding: 6px 14px;
  border-radius: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.8rem;
  font-weight: 700;
  transition: all 0.25s ease;
  font-family: inherit;
  box-shadow: 0 2px 10px rgba(229, 57, 53, 0.25);
}
.auto-preprocess-btn i {
  color: #ff5252;
  font-size: 0.85rem;
}
.auto-preprocess-btn:hover {
  background: linear-gradient(135deg, #d32f2f 0%, #ff5252 100%);
  border-color: #ff5252;
  transform: translateY(-1px);
  box-shadow: 0 4px 15px rgba(229, 57, 53, 0.5);
}

.process-container.light-theme .auto-preprocess-btn {
  background: linear-gradient(135deg, rgba(20, 17, 15, 0.15) 0%, rgba(20, 17, 15, 0.25) 100%);
  border-color: rgba(20, 17, 15, 0.4);
  color: #2c2825;
  box-shadow: 0 2px 10px rgba(20, 17, 15, 0.15);
}
.process-container.light-theme .auto-preprocess-btn i {
  color: #2c2825;
}
.process-container.light-theme .auto-preprocess-btn:hover {
  background: linear-gradient(135deg, #2c2825 0%, #4f4842 100%);
  color: #ffffff;
}
.process-container.light-theme .auto-preprocess-btn:hover i {
  color: #ffffff;
}

/* Theme Toggle Button */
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

* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  background: #0a0a0a;
  color: #ccc;
  font-family: 'Segoe UI', sans-serif;
}

/* Container & Sidebar */
.process-container {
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

.hide-on-collapse { transition: opacity 0.2s ease; }

.process-container.desktop-collapsed .sidebar { width: 80px; }
.process-container.desktop-collapsed .hide-on-collapse { opacity: 0; display: none; }

.tools-wrapper { flex: 1; overflow-y: auto; padding: 12px 0; }

.section-title {
  padding: 12px 16px; font-size: 0.7rem; font-weight: 700;
  color: #666; text-transform: uppercase; letter-spacing: 1px;
}

.tool-item { border-bottom: 1px solid rgba(255, 255, 255, 0.03); }

.tool-header {
  padding: 12px 16px; display: flex; align-items: center;
  gap: 10px; cursor: pointer; color: #aaa; transition: 0.2s;
  font-size: 0.9rem; font-weight: 600;
}

.tool-header:hover { color: white; background: rgba(0, 240, 255, 0.05); }

.tool-item.active .tool-header {
  background: rgba(0, 240, 255, 0.08); color: var(--aki-primary);
}

.tool-header ion-icon:first-child { font-size: 1.2rem; }

.chevron { transition: transform 0.3s ease; }
.chevron.rotated { transform: rotate(90deg); }

.tool-content { overflow: hidden; transition: max-height 0.3s ease; }

.form-pad {
  padding: 16px; display: flex; flex-direction: column; gap: 12px;
  background: rgba(0, 0, 0, 0.3);
}

.input-group { display: flex; flex-direction: column; gap: 6px; }

.sub-label {
  font-size: 0.75rem; color: #888; font-weight: 600; text-transform: uppercase;
  letter-spacing: 0.5px;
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

/* Multiselect Dropdown */
.multiselect-dropdown {
  position: relative;
  width: 100%;
}

.multiselect-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  user-select: none;
  min-height: 38px;
  padding: 8px 12px;
  background: #14151a;
  border: 1px solid #333;
  border-radius: 6px;
  color: #fff;
  font-size: 0.82rem;
  transition: all 0.2s ease;
}

.multiselect-trigger:hover {
  border-color: #666;
  background: #1e1f26;
}

.process-container.light-theme .multiselect-trigger {
  background: #ffffff;
  border-color: #d8d0c0;
  color: #2c2825;
}

.process-container.light-theme .multiselect-trigger:hover {
  border-color: #2c2825;
  background: #fbf9f5;
}

.multiselect-trigger .selected-text {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 85%;
  font-weight: 500;
}

.multiselect-trigger .select-icon {
  position: static;
  transform: none;
  transition: transform 0.2s ease;
  font-size: 0.95rem;
  color: #888;
}

.multiselect-trigger .select-icon.rotated {
  transform: rotate(180deg);
  color: var(--aki-primary);
}

.multiselect-menu {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  max-height: 210px;
  overflow-y: auto;
  background: #161820;
  border: 1px solid rgba(0, 240, 255, 0.25);
  border-radius: 6px;
  z-index: 150;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.65);
  padding: 4px 0;
  scrollbar-width: thin;
}

.process-container.light-theme .multiselect-menu {
  background: #ffffff;
  border-color: #d8d0c0;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.12);
}

.multiselect-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 12px;
  font-size: 0.8rem;
  color: #cbd5e1;
  cursor: pointer;
  transition: background 0.15s ease;
  user-select: none;
}

.process-container.light-theme .multiselect-option {
  color: #3d3833;
}

.multiselect-option:hover {
  background: rgba(0, 240, 255, 0.1);
  color: #00f0ff;
}

.process-container.light-theme .multiselect-option:hover {
  background: #f1ece3;
  color: #2c2825;
}

.multiselect-option input[type="checkbox"] {
  accent-color: #00f0ff;
  width: 15px;
  height: 15px;
  cursor: pointer;
}

/* Primary Action Buttons */
.btn-action {
  width: 100%; padding: 12px;
  border-radius: 6px; border: none;
  cursor: pointer; font-size: 0.85rem; font-weight: 700;
  transition: 0.2s; margin-top: 5px;
  text-transform: uppercase; letter-spacing: 0.5px;
}

.primary-btn {
  background: #FFFFFF;
  color: #000000;
  box-shadow: 0 4px 10px rgba(255, 255, 255, 0.2);
}

.primary-btn:hover {
  background: #e6e6e6;
  box-shadow: 0 4px 15px rgba(255, 255, 255, 0.4);
}

/* Sidebar Footer */
.sidebar-footer {
  margin-top: auto;
  padding: 15px 12px;
  border-top: 1px solid var(--border-glass);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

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

.process-container.desktop-collapsed .nav-next span { display: none; }
.process-container.desktop-collapsed .nav-prev .nav-btn-text { display: none; }

/* Main View & Header */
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

/* Content & Responsive */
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

.panel-label { font-size: 1.1rem; font-weight: 700; color: #ddd; }

.panel-content-pad { padding: 20px; flex: 1; display: flex; flex-direction: column; gap: 15px; overflow-y: auto; }

.sub-tabs {
  display: flex;
  background: rgba(0, 0, 0, 0.3);
  border-bottom: 1px solid var(--border-glass);
  overflow-x: auto;
  scrollbar-width: thin;
  gap: 4px;
  padding: 0 8px;
}

.tab {
  flex: 0 0 auto;
  text-align: center;
  padding: 10px 14px;
  font-size: 0.74rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #666;
  cursor: pointer;
  white-space: nowrap;
  letter-spacing: 0.4px;
}

.tab.active { color: #ff5e00; border-bottom: 2px solid #ff5e00; background: linear-gradient(to top, rgba(255, 94, 0, 0.05), transparent); }

.chart-controls-wrapper { display: flex; flex-direction: column; gap: 12px; }

.inputs-row { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }

.input-group-mini { display: flex; flex-direction: column; gap: 6px; }

.input-group-mini label {
  font-size: 0.7rem; color: #888; font-weight: 600; text-transform: uppercase;
}

.chart-label {
  font-size: 0.8rem;
  color: #888;
  font-weight: 600;
  text-transform: uppercase;
  margin-bottom: 10px;
  display: block;
}

.warning-message {
  background: rgba(140, 130, 40, 0.5);
  border: 1px solid #8b8228;
  color: #e0d060;
  padding: 16px;
  border-radius: 8px;
  margin: 15px 0;
  font-size: 0.9rem;
  font-weight: 500;
}

.chart-display-area {
  flex: 1; background: rgba(0, 0, 0, 0.2); border-radius: 8px;
  border: 1px dashed #333; display: flex; flex-direction: column;
  align-items: center; justify-content: center; color: #555; gap: 10px; min-height: 250px;
}

.chart-display-area ion-icon { font-size: 3rem; opacity: 0.5; }

/* ---- Publication export menu ---- */
.panel-head { position: relative; z-index: 20; gap: 10px; }

.export-menu-wrap { position: relative; }

.download-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 10px 0 9px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  color: #cfcfd4;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.3px;
  cursor: pointer;
  transition: color 0.2s ease, background 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}
.download-btn ion-icon { font-size: 1rem; }
.download-btn .export-caret { font-size: 0.75rem; opacity: 0.7; transition: transform 0.2s ease; }
.download-btn .export-caret.rotated { transform: rotate(180deg); }

.download-btn:hover:not(:disabled) {
  color: #0a0a0a;
  background: var(--aki-primary, #00f0ff);
  border-color: var(--aki-primary, #00f0ff);
  box-shadow: 0 0 0 3px rgba(0, 240, 255, 0.15);
}
.download-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.download-btn.busy { opacity: 0.8; cursor: progress; }
.download-btn.busy ion-icon:first-child { animation: export-spin 1.2s linear infinite; }
@keyframes export-spin { to { transform: rotate(360deg); } }

.export-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  width: 280px;
  background: #141417;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(0, 240, 255, 0.04);
  overflow: hidden;
  z-index: 50;
}
.export-menu-head {
  display: flex; flex-direction: column; gap: 2px;
  padding: 12px 14px 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}
.export-menu-title { font-size: 0.8rem; font-weight: 700; color: #f2f2f4; }
.export-menu-sub { font-size: 0.68rem; color: #8a8a93; text-transform: uppercase; letter-spacing: 0.5px; }

.export-item {
  display: flex; align-items: center; gap: 12px;
  width: 100%;
  padding: 10px 14px;
  background: transparent;
  border: none;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease;
}
.export-item:hover { background: rgba(0, 240, 255, 0.06); }
.export-item-icon {
  flex: 0 0 32px; height: 32px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 8px;
  background: rgba(0, 240, 255, 0.08);
  color: var(--aki-primary, #00f0ff);
  font-size: 1rem;
}
.export-item-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.export-item strong { font-size: 0.8rem; font-weight: 600; color: #ececef; }
.export-item small { font-size: 0.68rem; color: #8a8a93; }

.export-menu-foot {
  padding: 9px 14px;
  font-size: 0.65rem;
  line-height: 1.4;
  color: #7c7c85;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(255, 255, 255, 0.02);
}

.export-pop-enter-active, .export-pop-leave-active { transition: opacity 0.15s ease, transform 0.15s ease; }
.export-pop-enter-from, .export-pop-leave-to { opacity: 0; transform: translateY(-4px) scale(0.98); }

/* ---- Chart canvas ---- */
.pub-chart-area {
  position: relative;
  height: 400px;
  width: 100%;
  overflow: hidden;
  flex: 0 0 auto;
  padding: 0;
  transition: background 0.25s ease, border-color 0.25s ease;
}
.pub-chart-area.is-drawn {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-style: solid;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.025), rgba(255, 255, 255, 0.01));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}
.pub-chart-canvas { position: absolute; inset: 6px 8px 6px 6px; }

.chart-empty-state {
  position: absolute; inset: 0;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 8px; padding: 20px; text-align: center;
}
.chart-empty-icon {
  width: 52px; height: 52px;
  display: inline-flex; align-items: center; justify-content: center;
  border-radius: 14px;
  background: rgba(0, 240, 255, 0.06);
  color: var(--aki-primary, #00f0ff);
}
.chart-empty-icon ion-icon { font-size: 1.6rem !important; opacity: 0.85 !important; }
.chart-empty-title { font-size: 0.85rem; font-weight: 600; color: #b8b8c0; }
.chart-empty-sub { font-size: 0.72rem; color: #6f6f78; max-width: 260px; line-height: 1.45; }

@media (max-width: 768px) {
  .pub-chart-area { height: 340px; }
  .export-btn-text { display: none; }
  .export-menu { width: 260px; }
}

table { width: 100%; border-collapse: collapse; font-size: 0.75rem; white-space: nowrap; }

thead th {
  position: sticky; top: 0; background: #141414; color: #888;
  text-align: left; padding: 12px 16px; border-bottom: 1px solid #333; z-index: 5;
}

tbody td { padding: 10px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); color: #ccc; }

/* Dataset Preview / Info Tabs */
.dataset-preview {
  margin-top: 20px;
  border-top: 1px solid var(--border-glass);
  padding-top: 15px;
}

.info-tabs {
  display: flex;
  gap: 4px;
  padding: 12px 0 8px 0;
  border-bottom: 1px solid var(--border-glass);
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.info-tab {
  font-size: 0.82rem;
  font-weight: 600;
  color: #888;
  cursor: pointer;
  padding: 4px 10px;
  border-radius: 4px;
  transition: color 0.2s;
  letter-spacing: 0.3px;
}

.info-tab:hover { color: #ccc; }

.info-tab.active {
  color: var(--aki-danger, #ff2a6d);
  border-bottom: 2px solid var(--aki-danger, #ff2a6d);
  border-radius: 0;
}

.info-summary {
  font-size: 0.85rem;
  color: #ccc;
  font-weight: 600;
  margin-bottom: 10px;
}

.info-summary b { color: white; }

.table-wrapper {
  max-height: 200px;
  overflow-y: auto;
  border: 1px solid var(--border-glass);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.2);
}

.preview-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
  color: #ccc;
}

.preview-table th {
  background: rgba(0, 240, 255, 0.08);
  color: var(--aki-primary);
  font-weight: 600;
  padding: 8px 12px;
  text-align: left;
  border-bottom: 1px solid var(--border-glass);
  position: sticky;
  top: 0;
  backdrop-filter: blur(4px);
}

.preview-table td {
  padding: 6px 12px;
  border-bottom: 1px solid rgba(255,255,255,0.03);
}

.preview-table tbody tr:hover {
  background: rgba(255,255,255,0.02);
}

/* Null Cat Info Box */
.nullcat-info-box {
  background: rgba(59, 130, 180, 0.25);
  border: 1px solid rgba(59, 130, 180, 0.4);
  border-radius: 8px;
  padding: 10px 14px;
  color: #7ec8e3;
  font-size: 0.85rem;
  font-weight: 500;
  line-height: 1.4;
}

.process-container.light-theme .nullcat-info-box {
  background: rgba(20, 17, 15, 0.1);
  border: 1px solid rgba(20, 17, 15, 0.3);
  color: #2c2825;
}

/* Importance Tab Styles */
.importance-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  padding: 8px 0;
  margin-bottom: 16px;
}

.importance-controls .input-group-mini {
  flex: 1;
  min-width: 180px;
}

.importance-apply-btn {
  align-self: flex-end;
  white-space: nowrap;
  padding: 10px 28px;
  margin-bottom: 0;
}

.importance-error-box {
  margin-top: 12px;
  background: rgba(180, 30, 30, 0.25);
  border: 1px solid rgba(220, 50, 50, 0.45);
  border-radius: 8px;
  padding: 14px 16px;
  color: #f87171;
  font-size: 0.88rem;
  font-weight: 500;
  line-height: 1.5;
}

/* Multiple select styles */
.multiple-select select {
  min-height: 80px;
  padding: 8px;
}

.multiple-select select option {
  padding: 4px 8px;
}

.multiple-select select option:checked {
  background: var(--aki-primary) !important;
  color: #000 !important;
}

/* Checkbox group */
.checkbox-group {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 8px 0;
}

.checkbox-group label {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #aaa;
  font-size: 0.8rem;
  cursor: pointer;
}

.checkbox-group input[type="checkbox"] {
  accent-color: var(--aki-primary);
  width: 16px;
  height: 16px;
  cursor: pointer;
}

/* Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0; left: 0;
  width: 100%; height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
  backdrop-filter: blur(4px);
  animation: fadeIn 0.3s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal-content {
  background: rgba(15, 15, 17, 0.95);
  border: 1px solid var(--border-glass);
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
  animation: slideUp 0.3s ease;
  overflow: hidden;
}

@keyframes slideUp {
  from { opacity: 0; transform: translateY(30px); }
  to { opacity: 1; transform: translateY(0); }
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 24px;
  border-bottom: 1px solid var(--border-glass);
  background: linear-gradient(135deg, rgba(0, 240, 255, 0.05), rgba(255, 42, 109, 0.02));
}

.modal-header h2 {
  font-size: 1.3rem;
  font-weight: 700;
  color: white;
  margin: 0;
}

.modal-close-btn {
  background: transparent;
  border: none;
  color: #aaa;
  font-size: 1.5rem;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: color 0.2s ease;
}

.modal-close-btn:hover { color: white; }

.modal-body { padding: 24px; }

.target-label {
  display: block;
  font-size: 0.8rem;
  color: var(--aki-primary);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  margin-bottom: 12px;
}

.target-select {
  width: 100%;
  background: rgba(0, 0, 0, 0.3);
  border: 2px solid var(--border-glass);
  color: white;
  border-radius: 8px;
  padding: 14px 16px;
  padding-right: 40px;
  font-family: inherit;
  font-size: 0.95rem;
  cursor: pointer;
  appearance: none;
  transition: all 0.3s ease;
  outline: none;
}

.target-select:hover {
  border-color: var(--aki-primary);
  background: rgba(0, 0, 0, 0.4);
  box-shadow: 0 0 15px rgba(0, 240, 255, 0.1);
}

.target-select:focus {
  border-color: var(--aki-primary);
  background: rgba(0, 0, 0, 0.5);
  box-shadow: 0 0 25px rgba(0, 240, 255, 0.2), inset 0 0 15px rgba(0, 240, 255, 0.05);
}

.target-select option {
  background-color: #1a1a1a;
  color: white;
  padding: 10px;
}

.modal-footer {
  padding: 16px 24px;
  border-top: 1px solid var(--border-glass);
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.btn-submit {
  background: white;
  color: #000;
  border: none;
  padding: 10px 28px;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.85rem;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 4px 10px rgba(255, 255, 255, 0.2);
}

.btn-submit:hover {
  background: #e6e6e6;
  box-shadow: 0 4px 15px rgba(255, 255, 255, 0.4);
  transform: translateY(-1px);
}

.btn-submit:active { transform: translateY(0); }

/* Tool Classification Pills & Hint Boxes */
.tool-tag-pill {
  font-size: 0.68rem;
  padding: 2px 7px;
  border-radius: 10px;
  background: rgba(0, 240, 255, 0.15);
  color: #00f0ff;
  border: 1px solid rgba(0, 240, 255, 0.3);
  font-weight: 600;
  margin-left: 8px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.process-container.light-theme .tool-tag-pill {
  background: rgba(20, 17, 15, 0.12);
  color: #2c2825;
  border-color: rgba(20, 17, 15, 0.3);
}
.tool-hint-box {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  margin-bottom: 12px;
  border-radius: 6px;
  background: rgba(255, 183, 0, 0.08);
  border: 1px solid rgba(255, 183, 0, 0.25);
  color: #ffb700;
  font-size: 0.76rem;
  line-height: 1.3;
}
.process-container.light-theme .tool-hint-box {
  background: rgba(180, 115, 0, 0.06);
  border-color: rgba(180, 115, 0, 0.2);
  color: #945f00;
}

/* Responsive */
@media screen and (max-width: 1024px) {
  .sidebar {
    position: fixed; left: 0; top: 0; height: 100%;
    transform: translateX(-100%); width: 280px;
    box-shadow: 10px 0 30px rgba(0, 0, 0, 0.8);
    border-right: 1px solid #333; z-index: 1000;
  }
  .sidebar.mobile-open { transform: translateX(0); }
  .mobile-close-btn { display: flex; }
  .logo-container { padding-right: 15px; }
  .content-grid { grid-template-columns: 1fr; padding: 15px; }
  .header-center { order: 3; width: 100%; margin-top: 10px; justify-content: flex-start; }
  .pipeline-scroll { justify-content: flex-start; padding-bottom: 5px; }
  .top-header { padding: 10px 15px; }
  .f-input { padding: 14px; font-size: 0.9rem; }
  .tool-header { padding: 14px; }
}

@media screen and (max-width: 480px) {
  .logo-text { display: block; font-size: 0.8rem; }
  .icon-only-mobile .desktop-text { display: none; }
  .top-nav-btn { padding: 8px; border-radius: 50%; }
  .pipeline { width: 100%; justify-content: space-between; }
  .glass-panel { min-height: 300px; }
  .modal-content { width: 95%; max-width: none; }
  .modal-header h2 { font-size: 1.1rem; }
  .modal-body { padding: 16px; }
  .modal-footer { padding: 12px 16px; }
  .btn-submit { width: 100%; padding: 12px; }
}

/* ===== TABLE PAGINATION STYLES ===== */
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  background: linear-gradient(180deg, rgba(20, 24, 33, 0.88) 0%, rgba(13, 17, 23, 0.96) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  flex-shrink: 0;
  gap: 16px;
  flex-wrap: wrap;
  border-radius: 0 0 12px 12px;
}

.pagination-info {
  font-size: 0.82rem;
  color: #94a3b8;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  letter-spacing: 0.01em;
}

.pagination-info strong {
  color: #f1f5f9;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 2px 7px;
  border-radius: 6px;
  font-weight: 600;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.8rem;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.2);
}

.pagination-center {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-size-label {
  font-size: 0.78rem;
  color: #8b949e;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.page-size-select-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.page-size-select {
  appearance: none;
  -webkit-appearance: none;
  background-color: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f1f5f9;
  padding: 6px 30px 6px 12px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  outline: none;
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
}

.page-size-select:hover {
  background-color: rgba(255, 255, 255, 0.07);
  border-color: rgba(0, 240, 255, 0.4);
}

.page-size-select:focus {
  border-color: #00f0ff;
  box-shadow: 0 0 0 3px rgba(0, 240, 255, 0.15);
}

.page-size-select option {
  background-color: #161b22;
  color: #f1f5f9;
}

.select-chevron {
  position: absolute;
  right: 9px;
  pointer-events: none;
  font-size: 0.75rem;
  color: #8b949e;
  transition: transform 0.2s ease;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.page-numbers {
  display: flex;
  align-items: center;
  gap: 4px;
}

.page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  padding: 0 7px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #c9d1d9;
  font-size: 0.82rem;
  font-weight: 600;
  font-family: inherit;
  cursor: pointer;
  user-select: none;
  transition: all 0.18s cubic-bezier(0.16, 1, 0.3, 1);
}

.page-btn:hover:not(:disabled) {
  border-color: rgba(0, 240, 255, 0.5);
  color: #00f0ff;
  background-color: rgba(0, 240, 255, 0.09);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 240, 255, 0.18);
}

.page-btn:active:not(:disabled) {
  transform: translateY(0);
}

.page-btn.active {
  background: linear-gradient(135deg, #00f0ff 0%, #0072ff 100%);
  border-color: transparent;
  color: #050b14;
  font-weight: 700;
  box-shadow: 0 3px 12px rgba(0, 240, 255, 0.45);
}

.page-btn:disabled {
  opacity: 0.25;
  cursor: not-allowed;
  pointer-events: none;
  border-color: rgba(255, 255, 255, 0.04);
}

.page-nav-btn {
  color: #94a3b8;
}

.page-nav-btn svg {
  display: block;
}

.page-ellipsis {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  min-width: 22px;
  padding: 0 4px;
  color: #64748b;
  font-weight: 700;
  font-size: 0.8rem;
  letter-spacing: 1.5px;
  user-select: none;
}

/* Light Theme Pagination Styles */
.process-container.light-theme .table-pagination {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(250, 247, 241, 0.98) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid #e2ddd4;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.03), inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.process-container.light-theme .pagination-info {
  color: #6b635c;
}

.process-container.light-theme .pagination-info strong {
  color: #14110f;
  background: #f1ece3;
  border: 1px solid #e2ddd4;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
}

.process-container.light-theme .page-size-label {
  color: #6b635c;
}

.process-container.light-theme .page-size-select {
  background-color: #ffffff;
  border: 1px solid #d3cdc1;
  color: #2c2825;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.process-container.light-theme .page-size-select:hover {
  background-color: #faf7f1;
  border-color: #2c2825;
}

.process-container.light-theme .page-size-select:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 3px rgba(20, 17, 15, 0.15);
}

.process-container.light-theme .page-size-select option {
  background-color: #ffffff;
  color: #2c2825;
}

.process-container.light-theme .select-chevron {
  color: #6b635c;
}

.process-container.light-theme .page-btn {
  background-color: #ffffff;
  border: 1px solid #e2ddd4;
  color: #3d3833;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.process-container.light-theme .page-btn:hover:not(:disabled) {
  border-color: #2c2825;
  color: #2c2825;
  background-color: #f3ede3;
  box-shadow: 0 2px 8px rgba(20, 17, 15, 0.14);
}

.process-container.light-theme .page-btn.active {
  background: linear-gradient(135deg, #2c2825 0%, #2c2825 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 3px 12px rgba(20, 17, 15, 0.35);
}

.process-container.light-theme .page-btn:disabled {
  opacity: 0.3;
  border-color: #e2ddd4;
}

.process-container.light-theme .page-nav-btn {
  color: #6b635c;
}

.process-container.light-theme .page-ellipsis {
  color: #a39a90;
}


.process-container.light-theme .info-summary {
  color: #6b635c;
}
.process-container.light-theme .info-summary b {
  color: #2c2825;
}

</style>