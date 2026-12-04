<template>
  <div class="filtering-container" :class="{ 'desktop-collapsed': isCollapsed, 'light-theme': !isDarkTheme }">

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

    <nav class="sidebar" :class="{ 'mobile-open': showMobileSidebar }">
      <div class="logo-container">
        <ion-icon name="filter-outline" style="font-size: 1.5rem; color: var(--aki-primary); vertical-align: middle;"></ion-icon>
        <span class="logo-text hide-on-collapse" style="margin-left: 10px;">AKI DATA FILTER</span>
        
        <button class="mobile-close-btn" @click="closeMobileSidebar">
          <ion-icon name="close-outline"></ion-icon>
        </button>
      </div>

      <div class="tools-wrapper">
        <div class="section-title hide-on-collapse">TRANSFORMATION  TOOLS</div>

        <!-- Numeric Filter -->
        <div class="tool-item" :class="{ active: activeTool === 'numeric' }">
          <div class="tool-header" @click="toggleTool('numeric')">
            <ion-icon name="calculator-outline"></ion-icon>
            <span class="tool-label">Numeric Filter</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'numeric' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'numeric' ? '2000px' : '0' }">
            <div class="form-pad hide-on-collapse">
              <div class="input-group">
                <label class="sub-label">Select Column</label>
                <div class="custom-select-wrapper">
                  <select class="f-input" v-model="numericFilter.column">
                    <option value="" disabled selected>Choose numeric column...</option>
                    <option v-for="col in numericColumns" :key="col" :value="col">{{ col }}</option>
                  </select>
                  <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                </div>
              </div>
              <div class="input-group">
                <label class="sub-label">Min Value</label>
                <input type="number" class="f-input" v-model="numericFilter.min" placeholder="Minimum...">
              </div>
              <div class="input-group">
                <label class="sub-label">Max Value</label>
                <input type="number" class="f-input" v-model="numericFilter.max" placeholder="Maximum...">
              </div>
              <button class="btn-action primary-btn" @click="applyNumericFilter">Apply Numeric Filter</button>
            </div>
          </div>
        </div>

        <!-- Categorical Filter -->
        <div class="tool-item" :class="{ active: activeTool === 'categorical' }">
          <div class="tool-header" @click="toggleTool('categorical')">
            <ion-icon name="grid-outline"></ion-icon>
            <span class="tool-label">Categorical Filter</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'categorical' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'categorical' ? '2000px' : '0' }">
             <div class="form-pad hide-on-collapse">
                <div class="input-group">
                  <label class="sub-label">Select Column</label>
                  <div class="custom-select-wrapper">
                    <select class="f-input" v-model="categoricalFilter.column">
                      <option value="" disabled selected>Choose categorical column...</option>
                      <option v-for="col in categoricalColumns" :key="col" :value="col">{{ col }}</option>
                    </select>
                    <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                  </div>
                </div>

                <div class="input-group" v-if="categoricalFilter.column">
                  <label class="sub-label">Select Values</label>
                  <select multiple class="f-input" v-model="categoricalFilter.selectedValues" style="height: 120px;">
                    <option v-for="val in categoricalOptions" :key="val" :value="val">{{ val }}</option>
                  </select>
                  <small style="color: #666; font-size: 0.75rem;">Hold CMD/CTRL to select multiple</small>
                </div>

                <button class="btn-action primary-btn" @click="applyCategoricalFilter">Apply Filter</button>
            </div>
          </div>
        </div>

        <!-- Date Filter -->
        <div class="tool-item" :class="{ active: activeTool === 'date' }">
          <div class="tool-header" @click="toggleTool('date')">
            <ion-icon name="calendar-outline"></ion-icon>
            <span class="tool-label">Date Filter</span>
            <ion-icon name="chevron-forward-outline" class="chevron" :class="{ rotated: activeTool === 'date' }" style="margin-left: auto; font-size: 1rem; color: white;"></ion-icon>
          </div>
          <div class="tool-content" :style="{ maxHeight: activeTool === 'date' ? '2000px' : '0' }">
             <div class="form-pad hide-on-collapse">
                <div class="input-group">
                  <label class="sub-label">Select Column</label>
                  <div class="custom-select-wrapper">
                    <select class="f-input" v-model="dateFilter.column">
                      <option value="" disabled selected>Choose date column...</option>
                      <option v-for="col in dateColumns" :key="col" :value="col">{{ col }}</option>
                    </select>
                    <ion-icon name="chevron-down-outline" class="select-icon"></ion-icon>
                  </div>
                </div>
                <div class="input-group">
                  <label class="sub-label">From Date</label>
                  <input type="date" class="f-input" v-model="dateFilter.from">
                </div>
                <div class="input-group">
                  <label class="sub-label">To Date</label>
                  <input type="date" class="f-input" v-model="dateFilter.to">
                </div>
                <button class="btn-action primary-btn" @click="applyDateFilter">Apply Date Filter</button>
            </div>
          </div>
        </div>

        <!-- Reset All Filters -->
        <div class="tool-item" :class="{ active: activeTool === 'clear' }">
          <div class="tool-header" @click="resetFilters">
            <ion-icon name="refresh-outline"></ion-icon>
            <span class="tool-label">Reset All Filters</span>
          </div>
        </div>

      </div>

      <div class="sidebar-footer">
        <button class="nav-prev" @click="goToPrevious">
          <ion-icon name="arrow-back-outline"></ion-icon>
          <span class="nav-btn-text">PREVIOUS</span>
        </button>
        <button class="nav-next" @click="goToProcess">
          <span class="nav-btn-text">NEXT STEP</span>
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
              <div class="step active">FILTERING</div>
              <div class="step">PREPROCESSING</div>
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
        
        <div class="glass-panel">
          <div class="panel-head">
            <span class="panel-label" style="color: var(--aki-primary);">Before Modification</span>
            <ion-icon name="expand-outline" style="color:#666;"></ion-icon>
          </div>
          
          <div class="sub-tabs">
            <span class="tab" :class="{ active: activeTabLeft === 'preview' }" @click="activeTabLeft = 'preview'">Preview</span>
            <span class="tab" :class="{ active: activeTabLeft === 'info' }" @click="activeTabLeft = 'info'">Info</span>
            <span class="tab" :class="{ active: activeTabLeft === 'features' }" @click="activeTabLeft = 'features'">Features</span>
            <span class="tab" :class="{ active: activeTabLeft === 'describe' }" @click="activeTabLeft = 'describe'">Describe</span>
          </div>

          <div class="table-wrap" v-if="activeTabLeft === 'preview'">
            <table id="table-before">
              <thead>
                <tr>
                  <th>Index</th>
                  <th v-for="h in rawHeaders" :key="h">{{ h }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in paginatedRawData" :key="index">
                  <td>{{ (currentPageRaw - 1) * pageSizeRaw + index + 1 }}</td>
                  <td v-for="h in rawHeaders" :key="h">
                    {{ formatCellValue(row, h) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <footer class="table-pagination" v-if="activeTabLeft === 'preview' && rawData.length > 0">
            <div class="pagination-info">
              <span>Showing <strong>{{ startRowRaw }}</strong> to <strong>{{ endRowRaw }}</strong> of <strong>{{ rawData.length }}</strong> rows</span>
            </div>

            <div class="pagination-center">
              <label class="page-size-label">Rows per page:</label>
              <div class="page-size-select-wrap">
                <select class="page-size-select" v-model="pageSizeRaw" @change="onPageSizeChangeRaw">
                  <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
                </select>
                <ion-icon name="chevron-down-outline" class="select-chevron"></ion-icon>
              </div>
            </div>

            <div class="pagination-controls">
              <button 
                class="page-btn page-nav-btn page-nav-prev" 
                :disabled="currentPageRaw <= 1" 
                @click="setPageRaw(currentPageRaw - 1)"
                title="Previous page"
                aria-label="Previous page"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>

              <div class="page-numbers">
                <template v-for="(p, idx) in visiblePagesRaw" :key="idx">
                  <span v-if="p === '...'" class="page-ellipsis">•••</span>
                  <button 
                    v-else 
                    class="page-btn page-number-btn" 
                    :class="{ active: currentPageRaw === p }" 
                    @click="setPageRaw(p)"
                  >
                    {{ p }}
                  </button>
                </template>
              </div>

              <button 
                class="page-btn page-nav-btn page-nav-next" 
                :disabled="currentPageRaw >= totalPagesRaw" 
                @click="setPageRaw(currentPageRaw + 1)"
                title="Next page"
                aria-label="Next page"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            </div>
          </footer>

          <div class="tab-content-panel" v-if="activeTabLeft === 'info'">
            <div class="info-summary" style="padding: 10px; color: var(--aki-primary);">
              <strong>Total Rows:</strong> {{ rawTotal }} | <strong>Total Columns:</strong> {{ rawHeaders.length }}
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Column</th><th>Data Type</th><th>Nulls</th><th>Unique</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo" :key="col.column">
                    <td>{{ col.column }}</td><td>{{ col.type || col.dtype }}</td>
                    <td>{{ col.null_count !== undefined ? col.null_count : '?' }}</td>
                    <td>{{ col.unique_count !== undefined ? col.unique_count : (col.unique_values ? col.unique_values.length : '?') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="tab-content-panel" v-if="activeTabLeft === 'features'">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Feature Name</th><th>Type</th><th>Sample Values</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td><span class="badge" style="background: rgba(0,240,255,0.1); padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;">{{ col.type || col.dtype }}</span></td>
                    <td>{{ (col.unique_values || []).join(', ') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="tab-content-panel" v-if="activeTabLeft === 'describe'">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Column</th><th>Min</th><th>Max</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo.filter(c => c.type === 'numeric' || c.dtype === 'numeric')" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td>{{ col.min !== null && col.min !== undefined ? col.min : 'N/A' }}</td>
                    <td>{{ col.max !== null && col.max !== undefined ? col.max : 'N/A' }}</td>
                  </tr>
                  <tr v-if="!columnInfo.some(c => c.type === 'numeric' || c.dtype === 'numeric')">
                    <td colspan="3" style="text-align: center; color: #888;">No numerical columns found.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div class="glass-panel">
          <div class="panel-head">
            <span class="panel-label" style="color: var(--aki-primary);">After Modification</span>
            <ion-icon name="download-outline" style="color:#666; cursor: pointer;" @click="downloadFiltered"></ion-icon>
          </div>

          <div class="sub-tabs">
            <span class="tab" :class="{ active: activeTabRight === 'preview' }" @click="activeTabRight = 'preview'">Preview</span>
            <span class="tab" :class="{ active: activeTabRight === 'info' }" @click="activeTabRight = 'info'">Info</span>
            <span class="tab" :class="{ active: activeTabRight === 'features' }" @click="activeTabRight = 'features'">Features</span>
            <span class="tab" :class="{ active: activeTabRight === 'describe' }" @click="activeTabRight = 'describe'">Describe</span>
          </div>

          <div class="table-wrap" v-if="activeTabRight === 'preview'">
            <table id="table-after">
              <thead>
                <tr>
                  <th>Index</th>
                  <th v-for="h in filteredHeaders" :key="h">{{ h }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(row, index) in paginatedFilteredData" :key="index">
                  <td>{{ (currentPageFiltered - 1) * pageSizeFiltered + index + 1 }}</td>
                  <td v-for="h in filteredHeaders" :key="h">
                    {{ formatCellValue(row, h) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <footer class="table-pagination" v-if="activeTabRight === 'preview' && filteredData.length > 0">
            <div class="pagination-info">
              <span>Showing <strong>{{ startRowFiltered }}</strong> to <strong>{{ endRowFiltered }}</strong> of <strong>{{ filteredData.length }}</strong> rows</span>
            </div>

            <div class="pagination-center">
              <label class="page-size-label">Rows per page:</label>
              <div class="page-size-select-wrap">
                <select class="page-size-select" v-model="pageSizeFiltered" @change="onPageSizeChangeFiltered">
                  <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
                </select>
                <ion-icon name="chevron-down-outline" class="select-chevron"></ion-icon>
              </div>
            </div>

            <div class="pagination-controls">
              <button 
                class="page-btn page-nav-btn page-nav-prev" 
                :disabled="currentPageFiltered <= 1" 
                @click="setPageFiltered(currentPageFiltered - 1)"
                title="Previous page"
                aria-label="Previous page"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="15 18 9 12 15 6"></polyline>
                </svg>
              </button>

              <div class="page-numbers">
                <template v-for="(p, idx) in visiblePagesFiltered" :key="idx">
                  <span v-if="p === '...'" class="page-ellipsis">•••</span>
                  <button 
                    v-else 
                    class="page-btn page-number-btn" 
                    :class="{ active: currentPageFiltered === p }" 
                    @click="setPageFiltered(p)"
                  >
                    {{ p }}
                  </button>
                </template>
              </div>

              <button 
                class="page-btn page-nav-btn page-nav-next" 
                :disabled="currentPageFiltered >= totalPagesFiltered" 
                @click="setPageFiltered(currentPageFiltered + 1)"
                title="Next page"
                aria-label="Next page"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              </button>
            </div>
          </footer>

          <div class="tab-content-panel" v-if="activeTabRight === 'info'">
            <div class="info-summary" style="padding: 10px; color: var(--aki-primary);">
              <strong>Total Rows:</strong> {{ modifiedTotal }} | <strong>Total Columns:</strong> {{ filteredHeaders.length }}
            </div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Column</th><th>Data Type</th><th>Nulls</th><th>Unique</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo" :key="col.column">
                    <td>{{ col.column }}</td><td>{{ col.type || col.dtype }}</td>
                    <td>{{ col.null_count !== undefined ? col.null_count : '?' }}</td>
                    <td>{{ col.unique_count !== undefined ? col.unique_count : (col.unique_values ? col.unique_values.length : '?') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="tab-content-panel" v-if="activeTabRight === 'features'">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Feature Name</th><th>Type</th><th>Sample Values</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td><span class="badge" style="background: rgba(0,240,255,0.1); padding: 4px 8px; border-radius: 4px; font-size: 0.8rem;">{{ col.type || col.dtype }}</span></td>
                    <td>{{ (col.unique_values || []).join(', ') }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div class="tab-content-panel" v-if="activeTabRight === 'describe'">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Column</th><th>Min</th><th>Max</th></tr></thead>
                <tbody>
                  <tr v-for="col in columnInfo.filter(c => c.type === 'numeric' || c.dtype === 'numeric')" :key="col.column">
                    <td>{{ col.column }}</td>
                    <td>{{ col.min !== null && col.min !== undefined ? col.min : 'N/A' }}</td>
                    <td>{{ col.max !== null && col.max !== undefined ? col.max : 'N/A' }}</td>
                  </tr>
                  <tr v-if="!columnInfo.some(c => c.type === 'numeric' || c.dtype === 'numeric')">
                    <td colspan="3" style="text-align: center; color: #888;">No numerical columns found.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </main>

    <!-- Optional Automatic Preprocessing Modal -->
    <AutoPreprocessModal 
      v-if="showAutoPreprocessModal" 
      :project-id="projectId" 
      @close="showAutoPreprocessModal = false" 
      @completed="onAutoPreprocessCompleted" 
    />
  </div>
</template>

<script>
import AutoPreprocessModal from '../components/AutoPreprocessModal.vue'
import { getModifiedData, getDataInfo, getProjectId, getToken, createJob, pollJob, applyJob, removeToken, resetData } from '../api.js'

export default {
  name: 'FilteringView',
  components: {
    AutoPreprocessModal
  },
  data() {
    return {
      showAutoPreprocessModal: false,
      isCollapsed: false,
      showMobileSidebar: false,
      isDarkTheme: true,
      activeTool: '',
      activeTabLeft: 'preview',
      activeTabRight: 'preview',
      isLoading: false,
      jobStatus: '',
      projectId: null,

      columns: [],
      columnInfo: [],
      rawHeaders: [],
      rawData: [],
      rawTotal: 0,
      filteredHeaders: [],
      filteredData: [],
      filteredTotal: 0,

      currentPageRaw: 1,
      pageSizeRaw: 25,
      currentPageFiltered: 1,
      pageSizeFiltered: 25,
      pageSizeOptions: [10, 25, 50, 100],

      // Numeric filter config
      numericFilter: { column: '', min: '', max: '' },
      // Categorical filter config
      categoricalFilter: { column: '', selectedValues: [] },
      // Date filter config
      dateFilter: { column: '', from: '', to: '' },

      // Computed from columnInfo
      numericColumns: [],
      categoricalColumns: [],
      dateColumns: []
    }
  },
  async mounted() {
    console.log('=== [FilteringView] MOUNTED ===')
    const token = getToken()
    console.log('[mounted] Token exists:', !!token)
    if (!token) { this.$router.push('/signin'); return }

    this.projectId = getProjectId()
    console.log('[mounted] Project ID from localStorage:', this.projectId)
    if (!this.projectId) {
      console.warn('[mounted] No project ID found! Redirecting to upload...')
      this.$router.push('/upload-csv')
      return
    }

    // Restore theme preference
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'

    window.addEventListener('resize', this.handleResize)
    console.log('[mounted] Calling loadData()...')
    await this.loadData()
    console.log('[mounted] loadData() completed.')
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.handleResize)
  },
  computed: {
    categoricalOptions() {
      if (!this.categoricalFilter.column) return []
      const col = this.columnInfo.find(c => c.column === this.categoricalFilter.column)
      console.log('[categoricalOptions] Looking for column:', this.categoricalFilter.column, '→ found:', col)
      const opts = col ? (col.unique_values || []) : []
      console.log('[categoricalOptions] Returning options:', opts)
      return opts
    },
    totalPagesRaw() { return Math.ceil(this.rawData.length / this.pageSizeRaw) || 1; },
    paginatedRawData() {
      const start = (this.currentPageRaw - 1) * this.pageSizeRaw;
      return this.rawData.slice(start, start + Number(this.pageSizeRaw));
    },
    startRowRaw() { return this.rawData.length === 0 ? 0 : (this.currentPageRaw - 1) * Number(this.pageSizeRaw) + 1; },
    endRowRaw() { return Math.min(this.currentPageRaw * Number(this.pageSizeRaw), this.rawData.length); },
    visiblePagesRaw() { return this.getVisiblePages(this.totalPagesRaw, this.currentPageRaw); },

    totalPagesFiltered() { return Math.ceil(this.filteredData.length / this.pageSizeFiltered) || 1; },
    paginatedFilteredData() {
      const start = (this.currentPageFiltered - 1) * this.pageSizeFiltered;
      return this.filteredData.slice(start, start + Number(this.pageSizeFiltered));
    },
    startRowFiltered() { return this.filteredData.length === 0 ? 0 : (this.currentPageFiltered - 1) * Number(this.pageSizeFiltered) + 1; },
    endRowFiltered() { return Math.min(this.currentPageFiltered * Number(this.pageSizeFiltered), this.filteredData.length); },
    visiblePagesFiltered() { return this.getVisiblePages(this.totalPagesFiltered, this.currentPageFiltered); }
  },
  methods: {
    async onAutoPreprocessCompleted() {
      this.showAutoPreprocessModal = false;
      await this.loadData();
    },
    async loadData() {
      console.log('--- [loadData] START ---')
      console.log('[loadData] projectId:', this.projectId)
      this.isLoading = true
      this.jobStatus = 'Loading dataset...'
      try {
        console.log('[loadData] Fetching modified data...')
        const rawRes = await getModifiedData(this.projectId)

        console.log('[loadData] Raw data response:', {
          columns: rawRes.columns,
          rowCount: rawRes.rows?.length,
          total_rows: rawRes.total_rows
        })

        const cols = rawRes.columns || []
        const rows = rawRes.rows || []

        this.rawHeaders = cols
        this.rawData = rows
        this.rawTotal = rawRes.total_rows || 0
        this.filteredHeaders = [...cols]
        this.filteredData = [...rows]
        this.filteredTotal = this.rawTotal
        this.columns = cols

        // ── Detect column types from backend info ──────────────────────────
        try {
          const infoRes = await getDataInfo(this.projectId)
          if (infoRes && infoRes.info) {
            this.columnInfo = infoRes.info
            this.numericColumns = infoRes.info.filter(c => c.type === 'numeric' || c.dtype === 'numeric').map(c => c.column)
            this.dateColumns = infoRes.info.filter(c => c.type === 'date').map(c => c.column)
            this.categoricalColumns = infoRes.info.filter(c => c.type === 'categorical' || c.dtype === 'object' && c.type !== 'date').map(c => c.column)
          }
        } catch (e) {
          console.error('[loadData] Failed to fetch data info:', e)
        }

        console.log('[loadData] ✅ numericColumns:', this.numericColumns)
        console.log('[loadData] ✅ categoricalColumns:', this.categoricalColumns)
        console.log('[loadData] ✅ dateColumns:', this.dateColumns)
        console.log('[loadData] ✅ total rows loaded:', this.rawTotal)

        this.jobStatus = ''

        // Reset pagination
        this.currentPageRaw = 1
        this.currentPageFiltered = 1
      } catch (err) {
        console.error('[loadData] ERROR:', err)
        console.error('[loadData] Error message:', err.message)
        this.jobStatus = '❌ Failed to load: ' + err.message
      } finally {
        this.isLoading = false
        console.log('--- [loadData] END ---')
      }
    },

    getVisiblePages(total, current) {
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
    },
    setPageRaw(page) { if (page !== '...') { this.currentPageRaw = parseInt(page); } },
    onPageSizeChangeRaw() { this.currentPageRaw = 1; },
    setPageFiltered(page) { if (page !== '...') { this.currentPageFiltered = parseInt(page); } },
    onPageSizeChangeFiltered() { this.currentPageFiltered = 1; },

    async runFilterJob(filters) {
      console.log('=== [runFilterJob] START ===')
      console.log('[runFilterJob] projectId:', this.projectId)
      console.log('[runFilterJob] filters payload:', JSON.stringify(filters, null, 2))

      if (!this.projectId) {
        console.error('[runFilterJob] ABORT: No project ID!')
        alert('No project selected. Please upload a dataset first.')
        return
      }

      this.isLoading = true
      this.jobStatus = 'Applying filters...'
      try {
        console.log('[runFilterJob] Step 1: Calling createJob("filter", projectId, { filters })...')
        const createRes = await createJob('filter', this.projectId, { filters })
        console.log('[runFilterJob] Step 1 ✅ createJob response:', createRes)
        const { job_id } = createRes

        if (!job_id) {
          throw new Error('No job_id returned from createJob!')
        }
        console.log('[runFilterJob] job_id:', job_id)

        console.log('[runFilterJob] Step 2: Polling for job completion...')
        const job = await pollJob(job_id, {
          onProgress: (j) => {
            console.log(`[runFilterJob] Polling... status=${j.status} progress=${j.progress || 0}%`, j)
            this.jobStatus = `Filtering... (${j.progress || 0}%)`
          }
        })

        console.log('[runFilterJob] Step 2 ✅ Job completed. Full result:', job)
        console.log('[runFilterJob] job.status:', job.status)
        console.log('[runFilterJob] job.result:', job.result)
        console.log('[runFilterJob] job.error:', job.error)

        if (job.status === 'failed' || job.error) {
          throw new Error(job.error || 'Worker reported job as failed')
        }

        if (job.result) {
          console.log('[runFilterJob] Step 3: Updating UI with filtered results...')
          console.log('[runFilterJob] result.columns:', job.result.columns)
          console.log('[runFilterJob] result.rows count:', job.result.rows?.length)
          console.log('[runFilterJob] result.total_rows:', job.result.total_rows)

          this.filteredHeaders = job.result.columns || this.filteredHeaders
          this.filteredData = job.result.rows || []
          this.filteredTotal = job.result.total_rows || 0
          console.log('[runFilterJob] Step 3 ✅ UI updated.')

          console.log('[runFilterJob] Step 4: Applying job to backend...')
          try { await applyJob(job_id) } catch(e) { console.warn('applyJob failed (non-critical):', e.message) }
          console.log('[runFilterJob] Step 4 ✅ Job applied.')
        } else {
          console.warn('[runFilterJob] job.result is empty/null. No UI update.')
        }

        this.jobStatus = `✅ Done! (${this.filteredTotal} rows remaining)`
        setTimeout(() => { this.jobStatus = '' }, 3000)
      } catch (err) {
        console.error('[runFilterJob] ❌ ERROR:', err)
        console.error('[runFilterJob] Error message:', err.message)
        console.error('[runFilterJob] Error stack:', err.stack)
        this.jobStatus = '❌ Error: ' + (err.message || 'Job failed')
      } finally {
        this.isLoading = false
        console.log('=== [runFilterJob] END ===')
      }
    },

    async applyNumericFilter() {
      console.log('=== [applyNumericFilter] TRIGGERED ===')
      console.log('[applyNumericFilter] config:', JSON.stringify(this.numericFilter))
      console.log('[applyNumericFilter] available numericColumns:', this.numericColumns)

      if (!this.numericFilter.column) {
        console.warn('[applyNumericFilter] ABORT: No column selected.')
        alert('Select a numeric column first.')
        return
      }
      if (this.numericFilter.min === '' && this.numericFilter.max === '') {
        console.warn('[applyNumericFilter] ABORT: No min or max value set.')
        alert('Enter at least a Min or Max value.')
        return
      }

      const payload = [{
        column: this.numericFilter.column,
        type: 'numeric',
        min_val: this.numericFilter.min !== '' ? Number(this.numericFilter.min) : undefined,
        max_val: this.numericFilter.max !== '' ? Number(this.numericFilter.max) : undefined
      }]
      console.log('[applyNumericFilter] Final payload:', JSON.stringify(payload, null, 2))
      await this.runFilterJob(payload)
    },

    async applyCategoricalFilter() {
      console.log('=== [applyCategoricalFilter] TRIGGERED ===')
      console.log('[applyCategoricalFilter] config:', JSON.stringify(this.categoricalFilter))
      console.log('[applyCategoricalFilter] available categoricalColumns:', this.categoricalColumns)

      if (!this.categoricalFilter.column) {
        console.warn('[applyCategoricalFilter] ABORT: No column selected.')
        alert('Select a categorical column first.')
        return
      }
      if (!this.categoricalFilter.selectedValues.length) {
        console.warn('[applyCategoricalFilter] ABORT: No values selected.')
        alert('Select at least one value to filter by.')
        return
      }

      const payload = [{
        column: this.categoricalFilter.column,
        type: 'categorical',
        selected_values: this.categoricalFilter.selectedValues
      }]
      console.log('[applyCategoricalFilter] Final payload:', JSON.stringify(payload, null, 2))
      await this.runFilterJob(payload)
    },

    async applyDateFilter() {
      console.log('=== [applyDateFilter] TRIGGERED ===')
      console.log('[applyDateFilter] config:', JSON.stringify(this.dateFilter))
      console.log('[applyDateFilter] available dateColumns:', this.dateColumns)

      if (!this.dateFilter.column) {
        console.warn('[applyDateFilter] ABORT: No column selected.')
        alert('Select a date column first.')
        return
      }
      if (!this.dateFilter.from && !this.dateFilter.to) {
        console.warn('[applyDateFilter] ABORT: No date range set.')
        alert('Enter at least a From or To date.')
        return
      }

      const payload = [{
        column: this.dateFilter.column,
        type: 'date',
        from_date: this.dateFilter.from || undefined,
        to_date: this.dateFilter.to || undefined
      }]
      console.log('[applyDateFilter] Final payload:', JSON.stringify(payload, null, 2))
      await this.runFilterJob(payload)
    },

    async resetFilters() {
      console.log('=== [resetFilters] TRIGGERED ===')

      // 1. Clear all local form inputs
      this.numericFilter     = { column: '', min: '', max: '' }
      this.categoricalFilter = { column: '', selectedValues: [] }
      this.dateFilter        = { column: '', from: '', to: '' }

      if (!this.projectId) {
        alert('No project selected.')
        return
      }

      // 2. Tell the backend to reset modified_dataset_path → raw_dataset_path
      this.isLoading = true
      this.jobStatus = 'Resetting to original dataset...'
      try {
        const res = await resetData(this.projectId)
        console.log('[resetFilters] Backend reset response:', res)

        // 3. Update the right-panel ("After Modification") directly from the reset response
        if (res.columns && res.rows) {
          this.filteredHeaders = res.columns
          this.filteredData    = res.rows
          this.filteredTotal   = res.total_rows || res.rows.length
        }

        // 4. Reload both panels fresh from the (now-reset) server data
        await this.loadData()

        this.jobStatus = '✅ Reset complete — showing original dataset'
        setTimeout(() => { this.jobStatus = '' }, 3000)
      } catch (err) {
        console.error('[resetFilters] ERROR:', err)
        this.jobStatus = '❌ Reset failed: ' + err.message
      } finally {
        this.isLoading = false
      }
    },

    formatCellValue(cellOrObj, colName) {
      const cell = colName !== undefined ? (cellOrObj ? cellOrObj[colName] : '') : cellOrObj
      if (cell === null || cell === undefined) return 'N/A'
      if (typeof cell === 'number' && cell > 100) return cell.toLocaleString()
      return cell
    },

    toggleSidebar() {
      if (window.innerWidth <= 1024) {
        this.showMobileSidebar = !this.showMobileSidebar
      } else {
        this.isCollapsed = !this.isCollapsed
        if (this.isCollapsed) this.activeTool = null
      }
    },

    closeMobileSidebar() { this.showMobileSidebar = false },

    handleResize() { if (window.innerWidth > 1024) this.showMobileSidebar = false },

    toggleTool(toolName) {
      if (this.isCollapsed && window.innerWidth > 1024) {
        this.isCollapsed = false
        setTimeout(() => { this.activeTool = toolName }, 200)
        return
      }
      this.activeTool = this.activeTool === toolName ? null : toolName
    },

    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light')
    },

    goHome() { this.$router.push('/') },
    logout() { removeToken(); this.$router.push('/signin') },
    goToPrevious() { this.$router.push('/cleaning') },
    goToProcess() { this.$router.push('/process') },

    downloadFiltered() {
      if (!this.filteredData.length) { alert('No data to download'); return }
      const headers = this.filteredHeaders
      const csvRows = [headers.join(',')]
      this.filteredData.forEach(row => {
        const values = headers.map(h => {
          const v = row[h] !== undefined ? row[h] : ''
          return `"${String(v).replace(/"/g, '""')}"`
        })
        csvRows.push(values.join(','))
      })
      const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'filtered_data.csv'
      a.click()
      URL.revokeObjectURL(url)
    }
  }
}
</script>

<style scoped>
/* Design tokens — defined on the page root (a scoped `:root` rule never matches) */
.filtering-container {
  --aki-primary: #00f0ff;
  --aki-primary-dim: rgba(0, 240, 255, 0.1);
  --aki-danger: #ff2a6d;
  --border-glass: rgba(255, 255, 255, 0.05);
  --bg-gradient: linear-gradient(135deg, rgba(0,240,255,0.05), rgba(255,42,109,0.02));
  --card-bg: #141414;
  --input-bg: #1f1f1f;
  --primary-gradient: linear-gradient(135deg, #00f0ff 0%, #0080ff 100%);
  --primary-red: #00f0ff;
  --text-white: #ffffff;
  --text-gray: #a1a1aa;
  --border-color: #333333;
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

/* ===== LIGHT THEME — EDITORIAL / JOURNAL QUALITY ===== */
.filtering-container.light-theme {
  --aki-primary: #2c2825;
  --aki-primary-dim: rgba(20, 17, 15, 0.08);
  --aki-danger: #c0392b;
  --border-glass: rgba(0, 0, 0, 0.08);
  background: #f5f1ea;
  font-family: 'Georgia', 'Times New Roman', serif;
}

/* Sidebar */
.filtering-container.light-theme .sidebar {
  background: #ffffff;
  border-right: 2px solid #2c2825;
  box-shadow: 2px 0 16px rgba(0,0,0,0.06);
}

.filtering-container.light-theme .logo-container {
  background: #2c2825;
  border-bottom: none;
  padding: 22px 16px;
}

.filtering-container.light-theme .logo-container ion-icon {
  color: #ffffff !important;
}

.filtering-container.light-theme .logo-text {
  color: #ffffff;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 2px;
  font-size: 0.85rem;
}

.filtering-container.light-theme .mobile-close-btn {
  color: #fff !important;
}

.filtering-container.light-theme .section-title {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.65rem;
  letter-spacing: 2px;
  padding: 16px 16px 8px;
  border-bottom: 1px solid #e8e3da;
  margin-bottom: 4px;
}

.filtering-container.light-theme .tool-item {
  border-bottom: 1px solid #f0ece4;
}

.filtering-container.light-theme .tool-header {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.88rem;
  font-weight: 600;
}

.filtering-container.light-theme .tool-header ion-icon {
  color: #8a8178 !important;
}

.filtering-container.light-theme .tool-header:hover {
  background: #f3ede3;
  color: #2c2825;
}

.filtering-container.light-theme .tool-item.active .tool-header {
  background: #f3ede3;
  color: #2c2825;
  border-left: 3px solid #2c2825;
}

.filtering-container.light-theme .tool-item.active .tool-header ion-icon {
  color: #2c2825 !important;
}

.filtering-container.light-theme .form-pad {
  background: #fbf9f5;
  border-top: 1px solid #e8e3da;
}

.filtering-container.light-theme .sub-label {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.68rem;
  letter-spacing: 0.8px;
  text-transform: uppercase;
}

.filtering-container.light-theme .custom-select-wrapper {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  border-radius: 4px;
}

.filtering-container.light-theme .custom-select-wrapper:hover {
  border-color: #2c2825;
}

.filtering-container.light-theme .custom-select-wrapper select {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.filtering-container.light-theme select.f-input option {
  background: #fff;
  color: #2c2825;
}

.filtering-container.light-theme .select-icon { color: #8a8070; }
.filtering-container.light-theme .custom-select-wrapper:hover .select-icon { color: #2c2825; }

.filtering-container.light-theme .f-input {
  background: #ffffff;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  font-size: 0.82rem;
}

.filtering-container.light-theme .f-input:hover {
  border-color: #2c2825;
  background: #fdfdfc;
}

.filtering-container.light-theme .f-input:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 2px rgba(20, 17, 15, 0.12);
}

.filtering-container.light-theme .btn-action.primary-btn {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 1px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.18);
}

.filtering-container.light-theme .btn-action.primary-btn:hover {
  background: #14110f;
  box-shadow: 0 4px 12px rgba(20, 17, 15,0.28);
}

.filtering-container.light-theme .btn-action.danger-btn {
  background: rgba(192, 57, 43, 0.06);
  border: 1px solid #c0392b;
  color: #c0392b;
  border-radius: 4px;
  font-family: 'Georgia', serif;
}

.filtering-container.light-theme .btn-action.danger-btn:hover {
  background: #c0392b;
  color: white;
}

.filtering-container.light-theme .sidebar-footer {
  border-top: 2px solid #e8e3da;
  background: #fbf9f5;
}

.filtering-container.light-theme .nav-next {
  flex: 1;
  background: #2c2825;
  border-radius: 4px;
  font-family: 'Georgia', serif;
  letter-spacing: 2px;
  box-shadow: 0 2px 8px rgba(20, 17, 15,0.2);
}

/* Header */
.filtering-container.light-theme .top-header {
  background: #ffffff;
  border-bottom: 2px solid #2c2825;
  box-shadow: 0 2px 12px rgba(0,0,0,0.06);
}

.filtering-container.light-theme .menu-toggle {
  background: #f1ece3;
  border: 1px solid #ccc;
}

.filtering-container.light-theme .menu-toggle:hover {
  background: #e2ddd4;
  border-color: #aaa;
}

.filtering-container.light-theme .hamburger-line {
  background: #1a1a1a;
}

.filtering-container.light-theme .pipeline {
  background: #f0ece4;
  border: 1px solid #d8d0c0;
  border-radius: 6px;
  padding: 4px 6px;
}

.filtering-container.light-theme .step {
  color: #a09080;
  font-family: 'Georgia', serif;
  font-size: 0.68rem;
  letter-spacing: 1.5px;
}

.filtering-container.light-theme .step.active {
  background: #2c2825;
  color: #ffffff;
  border: none;
  border-radius: 4px;
}

.filtering-container.light-theme .top-nav-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  font-family: 'Georgia', serif;
  font-size: 0.78rem;
}

.filtering-container.light-theme .top-nav-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
}

.filtering-container.light-theme .user-avatar { color: #b0a898; }

/* Content Panels */
.filtering-container.light-theme .content-grid {
  background: #f5f1ea;
}

.filtering-container.light-theme .glass-panel {
  background: #ffffff;
  border: 1px solid #d8d0c0;
  border-radius: 8px;
  box-shadow: 0 2px 16px rgba(0,0,0,0.06);
}

.filtering-container.light-theme .panel-head {
  background: #2c2825;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  padding: 14px 18px;
}

.filtering-container.light-theme .panel-label {
  color: #ffffff !important;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.filtering-container.light-theme .panel-head ion-icon {
  color: rgba(255,255,255,0.6) !important;
}

.filtering-container.light-theme .sub-tabs {
  background: #f5f1ea;
  border-bottom: 2px solid #e8e3da;
}

.filtering-container.light-theme .tab {
  color: #8a8070;
  font-family: 'Georgia', serif;
  font-size: 0.72rem;
  letter-spacing: 1px;
}

.filtering-container.light-theme .tab.active {
  color: #2c2825;
  border-bottom: 2px solid #2c2825;
  background: linear-gradient(to top, rgba(20, 17, 15,0.04), transparent);
}

/* Table */
.filtering-container.light-theme thead th {
  background: #f0ece4;
  color: #2c2825;
  border-bottom: 2px solid #c8c0b0;
  font-family: 'Georgia', serif;
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.filtering-container.light-theme tbody tr:nth-child(even) td {
  background: #faf8f4;
}

.filtering-container.light-theme tbody td {
  color: #2c2825;
  border-bottom: 1px solid #ede8de;
  font-family: 'Georgia', serif;
  font-size: 0.8rem;
}

.filtering-container.light-theme tbody tr:hover td {
  background: #f3ede3;
}

.filtering-container.light-theme .chart-display-area {
  background: #fbf9f5;
  border-color: #d0c8b8;
  color: #b0a898;
  border-radius: 6px;
}

/* Theme Toggle Button */
.filtering-container.light-theme .theme-toggle-btn {
  color: #58514c;
  border: 1px solid #d0c8b8;
  font-family: 'Georgia', serif;
  background: transparent;
}

.filtering-container.light-theme .theme-toggle-btn:hover {
  color: #2c2825;
  border-color: #2c2825;
  background: rgba(20, 17, 15,0.05);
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

.filtering-container.light-theme .auto-preprocess-btn {
  background: linear-gradient(135deg, rgba(20, 17, 15, 0.15) 0%, rgba(20, 17, 15, 0.25) 100%);
  border-color: rgba(20, 17, 15, 0.4);
  color: #2c2825;
  box-shadow: 0 2px 10px rgba(20, 17, 15, 0.15);
}
.filtering-container.light-theme .auto-preprocess-btn i {
  color: #2c2825;
}
.filtering-container.light-theme .auto-preprocess-btn:hover {
  background: linear-gradient(135deg, #2c2825 0%, #4f4842 100%);
  color: #ffffff;
}
.filtering-container.light-theme .auto-preprocess-btn:hover i {
  color: #ffffff;
}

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
.filtering-container {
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

.filtering-container.desktop-collapsed .sidebar { width: 80px; }
.filtering-container.desktop-collapsed .hide-on-collapse { opacity: 0; display: none; }

.tools-wrapper {
  flex: 1; overflow-y: auto; padding: 12px 0;
}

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

.tool-content {
  overflow: hidden; transition: max-height 0.3s ease;
}

.form-pad {
  padding: 16px; display: flex; flex-direction: column; gap: 12px;
  background: rgba(0, 0, 0, 0.3);
}

.input-group {
  display: flex; flex-direction: column; gap: 6px;
}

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

/* PRIMARY ACTION BUTTONS (Bright White) */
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

.danger-btn {
  background: rgba(255, 42, 109, 0.1);
  border: 1px solid var(--aki-danger);
  color: var(--aki-danger);
}

.danger-btn:hover { background: var(--aki-danger); color: white; }

/* Sidebar Footer */
.sidebar-footer {
  margin-top: auto;
  padding: 15px 12px;
  border-top: 1px solid var(--border-glass);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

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
  gap: 8px; font-weight: 700; font-size: 0.85rem;
  box-shadow: 0 4px 15px rgba(255, 42, 109, 0.2);
}

.nav-next:hover { opacity: 0.9; }

.filtering-container.desktop-collapsed .nav-next .nav-btn-text,
.filtering-container.desktop-collapsed .nav-prev .nav-btn-text { display: none; }
.filtering-container.desktop-collapsed .nav-next span { display: none; }

/* =================================================================
   5. MAIN VIEW & HEADER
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
   6. CONTENT & RESPONSIVE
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

.panel-label { font-size: 1.1rem; font-weight: 700; color: #ddd; }

.panel-content-pad { padding: 20px; flex: 1; display: flex; flex-direction: column; gap: 15px; overflow-y: auto; }

.sub-tabs { display: flex; background: rgba(0, 0, 0, 0.3); border-bottom: 1px solid var(--border-glass); overflow-x: auto; }

.tab {
  flex: 1; text-align: center; padding: 12px 0;
  font-size: 0.75rem; font-weight: 700; text-transform: uppercase;
  color: #666; cursor: pointer; white-space: nowrap; min-width: 80px;
}

.tab.active { color: #ff5e00; border-bottom: 2px solid #ff5e00; background: linear-gradient(to top, rgba(255, 94, 0, 0.05), transparent); }

.chart-controls-wrapper {
  display: flex; flex-direction: column; gap: 12px;
}

.inputs-row {
  display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
}

.input-group-mini {
  display: flex; flex-direction: column; gap: 6px;
}

.input-group-mini label {
  font-size: 0.7rem; color: #888; font-weight: 600; text-transform: uppercase;
}

.chart-display-area {
  flex: 1; background: rgba(0, 0, 0, 0.2); border-radius: 8px;
  border: 1px dashed #333; display: flex; flex-direction: column;
  align-items: center; justify-content: center; color: #555; gap: 10px; min-height: 250px;
}

.chart-display-area ion-icon { font-size: 3rem; opacity: 0.5; }

.table-wrap { flex: 1; overflow: auto; }

table { width: 100%; border-collapse: collapse; font-size: 0.75rem; white-space: nowrap; }

thead th {
  position: sticky; top: 0; background: #141414; color: #888;
  text-align: left; padding: 12px 16px; border-bottom: 1px solid #333; z-index: 5;
}

tbody td { padding: 10px 16px; border-bottom: 1px solid rgba(255, 255, 255, 0.03); color: #ccc; }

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
}
/* Light Theme Pagination Styles */
.filtering-container.light-theme .table-pagination {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(250, 247, 241, 0.98) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid #e2ddd4;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.03), inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.filtering-container.light-theme .pagination-info {
  color: #6b635c;
}

.filtering-container.light-theme .pagination-info strong {
  color: #14110f;
  background: #f1ece3;
  border: 1px solid #e2ddd4;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
}

.filtering-container.light-theme .page-size-label {
  color: #6b635c;
}

.filtering-container.light-theme .page-size-select {
  background-color: #ffffff;
  border: 1px solid #d3cdc1;
  color: #2c2825;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.filtering-container.light-theme .page-size-select:hover {
  background-color: #faf7f1;
  border-color: #2c2825;
}

.filtering-container.light-theme .page-size-select:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 3px rgba(20, 17, 15, 0.15);
}

.filtering-container.light-theme .page-size-select option {
  background-color: #ffffff;
  color: #2c2825;
}

.filtering-container.light-theme .select-chevron {
  color: #6b635c;
}

.filtering-container.light-theme .page-btn {
  background-color: #ffffff;
  border: 1px solid #e2ddd4;
  color: #3d3833;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.filtering-container.light-theme .page-btn:hover:not(:disabled) {
  border-color: #2c2825;
  color: #2c2825;
  background-color: #f3ede3;
  box-shadow: 0 2px 8px rgba(20, 17, 15, 0.14);
}

.filtering-container.light-theme .page-btn.active {
  background: linear-gradient(135deg, #2c2825 0%, #2c2825 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 3px 12px rgba(20, 17, 15, 0.35);
}

.filtering-container.light-theme .page-btn:disabled {
  opacity: 0.3;
  border-color: #e2ddd4;
}

.filtering-container.light-theme .page-nav-btn {
  color: #6b635c;
}

.filtering-container.light-theme .page-ellipsis {
  color: #a39a90;
}
</style>