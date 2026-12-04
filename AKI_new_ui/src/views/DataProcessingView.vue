<template>
  <div class="data-processing-container" :class="{ 'light-theme': !isDarkTheme }">
    <div class="container">
      
      <!-- Top Navigation & Action Bar -->
      <header class="nav-bar">
        <div class="nav-group left-group">
          <button class="btn-primary" @click="goBack" title="Back to Upload CSV">
            <i class="fa-solid fa-arrow-left"></i>
            <span>Go Back</span>
          </button>
        </div>

        <div class="nav-group center-group">
          <div class="custom-select-wrapper">
            <label class="select-label">Which Dataset you want to use?</label>
            
            <div class="custom-dropdown" :class="{ 'active': isDropdownOpen }">
              <div class="dropdown-trigger" @click="toggleDropdown">
                <span>{{ getDatasetLabel(selectedDataset) }}</span>
                <i class="fa-solid fa-chevron-down dropdown-arrow"></i>
              </div>

              <transition name="fade">
                <div v-if="isDropdownOpen" class="dropdown-menu">
                  <div 
                    class="dropdown-item" 
                    :class="{ 'selected': selectedDataset === 'modified' }"
                    @click="selectOption('modified')"
                  >
                    Modified Dataset
                  </div>
                  <div 
                    class="dropdown-item" 
                    :class="{ 'selected': selectedDataset === 'raw' }"
                    @click="selectOption('raw')"
                  >
                    Raw Dataset
                  </div>
                </div>
              </transition>
            </div>

            <div v-if="isDropdownOpen" class="click-outside-overlay" @click="isDropdownOpen = false"></div>
          </div>
        </div>

        <div class="nav-group right-group">
          <!-- Theme Toggle Button -->
          <button class="theme-toggle-btn" @click="toggleTheme" :title="isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'">
            <i :class="isDarkTheme ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i>
            <span>{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>
          <button class="btn-primary" @click="goToCleaning" title="Proceed to Data Cleaning">
            <span>Next: Processing</span>
            <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </header>

      <!-- Non-overlapping Floating Toast Notification -->
      <transition name="toast-slide">
        <div v-if="notification.show" class="floating-toast">
          <i class="fa-solid fa-circle-check toast-icon"></i>
          <span class="toast-message">{{ notification.message }}</span>
          <button class="toast-dismiss" @click="notification.show = false">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </transition>

      <!-- Confirmation Modal -->
      <transition name="fade">
        <div v-if="showConfirmationModal" class="modal-overlay" @click="cancelDatasetChange">
          <div class="modal-content" @click.stop>
            <div class="modal-header">
              <h3>Confirm Action</h3>
            </div>
            <div class="modal-body">
              <p>If you proceed with the Raw Dataset, all previous modifications will be reset and the original unmodified raw dataset will be loaded across all application pages.</p>
            </div>
            <div class="modal-actions">
              <button class="btn-secondary" @click="cancelDatasetChange">
                <i class="fa-solid fa-xmark"></i>
                <span>Cancel</span>
              </button>
              <button class="btn-primary" @click="confirmDatasetChange">
                <i class="fa-solid fa-check"></i>
                <span>Proceed</span>
              </button>
            </div>
          </div>
        </div>
      </transition>

      <!-- Main Data Card -->
      <main class="data-card">
        <div class="card-header">
          <div class="header-title-wrap">
            <h2>Data Preview</h2>
            <span class="dataset-badge">{{ selectedDataset === 'modified' ? 'Modified Dataset' : 'Raw Dataset' }}</span>
          </div>

          <div class="header-tools-wrap">
            <!-- Search bar within table -->
            <div class="search-box" v-if="dataRows.length">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input 
                type="text" 
                v-model="searchQuery" 
                @input="onSearchInput" 
                placeholder="Search in dataset..." 
                class="search-input"
              />
              <button v-if="searchQuery" class="search-clear-btn" @click="searchQuery = ''; onSearchInput()">
                <i class="fa-solid fa-circle-xmark"></i>
              </button>
            </div>

            <!-- Header Row and Col count -->
            <div class="header-meta" v-if="dataHeaders.length">
              <span class="meta-item">
                <strong>{{ totalRows || dataRows.length }}</strong> Rows
              </span>
              <span class="meta-dot">•</span>
              <span class="meta-item">
                <strong>{{ dataHeaders.length }}</strong> Columns
              </span>
            </div>
          </div>
        </div>

        <!-- Table Container -->
        <div class="table-wrapper">
          <div class="table-responsive">
            <table id="previewTable">
              <thead>
                <tr>
                  <th class="col-index">#</th>
                  <th v-for="header in dataHeaders" :key="header">{{ header }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-if="isLoading">
                  <td :colspan="(dataHeaders.length || 0) + 1" class="empty-state-cell">
                    <div class="loading-state">
                      <div class="table-spinner"></div>
                      <span>Loading dataset...</span>
                    </div>
                  </td>
                </tr>
                <tr v-else-if="!dataRows.length">
                  <td :colspan="(dataHeaders.length || 0) + 1" class="empty-state-cell">
                    <span>No data available. Please upload a CSV file.</span>
                  </td>
                </tr>
                <tr v-else-if="!paginatedRows.length">
                  <td :colspan="(dataHeaders.length || 0) + 1" class="empty-state-cell">
                    <span>No matching rows found for "{{ searchQuery }}"</span>
                  </td>
                </tr>
                <tr v-else v-for="(row, rowIndex) in paginatedRows" :key="rowIndex">
                  <td class="col-index">{{ (currentPage - 1) * pageSize + rowIndex + 1 }}</td>
                  <td v-for="(cell, cellIndex) in row" :key="cellIndex">
                    {{ formatCellValue(cell) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Pagination Controls Footer -->
        <footer class="table-pagination" v-if="dataRows.length > 0">
          <div class="pagination-info">
            <span>Showing <strong>{{ startRow }}</strong> to <strong>{{ endRow }}</strong> of <strong>{{ filteredRows.length }}</strong> rows</span>
            <span v-if="searchQuery" class="filter-count-note">(filtered from {{ totalRows || dataRows.length }})</span>
          </div>

          <div class="pagination-center">
            <label class="page-size-label">Rows per page:</label>
            <div class="page-size-select-wrap">
              <select class="page-size-select" v-model="pageSize" @change="onPageSizeChange">
                <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
              </select>
              <i class="fa-solid fa-chevron-down select-chevron"></i>
            </div>
          </div>

          <div class="pagination-controls">
            <button 
              class="page-btn page-nav-btn page-nav-prev" 
              :disabled="currentPage <= 1" 
              @click="setPage(currentPage - 1)"
              title="Previous page"
              aria-label="Previous page"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>

            <!-- Page Number Pills -->
            <div class="page-numbers">
              <template v-for="(p, idx) in visiblePages" :key="idx">
                <span v-if="p === '...'" class="page-ellipsis">•••</span>
                <button 
                  v-else 
                  class="page-btn page-number-btn" 
                  :class="{ active: currentPage === p }" 
                  @click="setPage(p)"
                >
                  {{ p }}
                </button>
              </template>
            </div>

            <button 
              class="page-btn page-nav-btn page-nav-next" 
              :disabled="currentPage >= totalPages" 
              @click="setPage(currentPage + 1)"
              title="Next page"
              aria-label="Next page"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>
          </div>
        </footer>

      </main>
    </div>
  </div>
</template>

<script>
import { getModifiedData, getRawData, getProjectId, getToken, removeToken, selectDataset, getActiveDataset, setActiveDataset } from '../api.js'

export default {
  name: 'DataProcessingView',
  data() {
    return {
      isDarkTheme: true, // Theme state (default: dark)
      selectedDataset: 'modified',
      isDropdownOpen: false,
      showConfirmationModal: false,
      isLoading: false,
      notification: { show: false, message: '' },
      dataHeaders: [],
      dataRows: [],
      totalRows: 0,
      projectId: null,

      // Pagination & Filter State
      currentPage: 1,
      pageSize: 25,
      pageSizeOptions: [10, 25, 50, 100],
      searchQuery: ''
    }
  },
  computed: {
    filteredRows() {
      if (!this.searchQuery.trim()) {
        return this.dataRows;
      }
      const q = this.searchQuery.toLowerCase().trim();
      return this.dataRows.filter(row => {
        return row.some(cell => {
          if (cell === null || cell === undefined) return false;
          return String(cell).toLowerCase().includes(q);
        });
      });
    },
    totalPages() {
      return Math.ceil(this.filteredRows.length / this.pageSize) || 1;
    },
    paginatedRows() {
      const start = (this.currentPage - 1) * this.pageSize;
      return this.filteredRows.slice(start, start + this.pageSize);
    },
    startRow() {
      if (this.filteredRows.length === 0) return 0;
      return (this.currentPage - 1) * this.pageSize + 1;
    },
    endRow() {
      return Math.min(this.currentPage * this.pageSize, this.filteredRows.length);
    },
    visiblePages() {
      const total = this.totalPages;
      const current = this.currentPage;
      const delta = 2;
      const range = [];
      const rangeWithDots = [];
      let l;

      for (let i = 1; i <= total; i++) {
        if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) {
          range.push(i);
        }
      }

      for (let i of range) {
        if (l) {
          if (i - l === 2) {
            rangeWithDots.push(l + 1);
          } else if (i - l !== 1) {
            rangeWithDots.push('...');
          }
        }
        rangeWithDots.push(i);
        l = i;
      }

      return rangeWithDots;
    }
  },
  async mounted() {
    // Restore saved theme preference
    const saved = localStorage.getItem('aki-theme-v3');
    if (saved !== null) this.isDarkTheme = saved === 'dark';

    if (!getToken()) { this.$router.push('/signin'); return }
    this.projectId = getProjectId()
    if (!this.projectId) {
      this.$router.push('/upload-csv'); return
    }
    const active = getActiveDataset(this.projectId) || 'modified';
    this.selectedDataset = active;
    await this.loadDataset(active)
  },
  methods: {
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme;
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light');
    },
    async loadDataset(type) {
      this.isLoading = true
      try {
        const data = type === 'raw'
          ? await getRawData(this.projectId)
          : await getModifiedData(this.projectId)
        this.dataHeaders = data.columns || []
        this.dataRows = (data.rows || []).map(row => this.dataHeaders.map(h => row[h]))
        this.totalRows = data.total_rows || this.dataRows.length
        this.currentPage = 1
        this.searchQuery = ''
        this.showNotification(`Loaded ${type} dataset (${this.totalRows} rows)`)
      } catch (err) {
        this.showNotification('Failed to load data: ' + err.message)
      } finally {
        this.isLoading = false
      }
    },
    formatCellValue(cell) {
      if (cell === null || cell === undefined) return 'N/A'
      if (typeof cell === 'number' && cell > 100000) return cell.toLocaleString()
      return cell
    },
    showNotification(message) {
      this.notification = { show: true, message }
      setTimeout(() => { this.notification.show = false }, 4000)
    },
    goBack() { this.$router.push('/upload-csv') },
    goToCleaning() { this.$router.push('/cleaning') },
    getDatasetLabel(val) {
      return val === 'modified' ? 'Modified Dataset' : 'Raw Dataset'
    },
    toggleDropdown() { this.isDropdownOpen = !this.isDropdownOpen },
    async selectOption(value) {
      this.isDropdownOpen = false
      if (value === this.selectedDataset) return
      if (value === 'raw') {
        this.showConfirmationModal = true
      } else {
        this.isLoading = true
        try {
          await selectDataset(this.projectId, 'modified')
          this.selectedDataset = 'modified'
          setActiveDataset(this.projectId, 'modified')
          await this.loadDataset('modified')
          this.showNotification('Restored Modified Dataset with previous transformations intact across all pages.')
        } catch (err) {
          this.showNotification('Failed to restore Modified Dataset: ' + err.message)
        } finally {
          this.isLoading = false
        }
      }
    },
    async confirmDatasetChange() {
      this.showConfirmationModal = false
      this.isLoading = true
      try {
        await selectDataset(this.projectId, 'raw')
        this.selectedDataset = 'raw'
        setActiveDataset(this.projectId, 'raw')
        await this.loadDataset('raw')
        this.showNotification('Raw Dataset activated. Original data loaded across all pages and modifications reset.')
      } catch (err) {
        this.showNotification('Failed to activate Raw Dataset: ' + err.message)
      } finally {
        this.isLoading = false
      }
    },
    cancelDatasetChange() { this.showConfirmationModal = false },
    logout() { removeToken(); this.$router.push('/signin') },

    // Pagination Methods
    setPage(page) {
      if (page === '...') return;
      const p = parseInt(page);
      if (!isNaN(p) && p >= 1 && p <= this.totalPages) {
        this.currentPage = p;
      }
    },
    prevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
      }
    },
    nextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
      }
    },
    firstPage() {
      this.currentPage = 1;
    },
    lastPage() {
      this.currentPage = this.totalPages;
    },
    onPageSizeChange() {
      this.currentPage = 1;
    },
    onSearchInput() {
      this.currentPage = 1;
    }
  }
}
</script>

<style scoped>
/* ===== PAGE FONT =====
   Dark theme uses the app's sans-serif (same as every other workspace page);
   the light "academic" theme uses the serif face shared by the light pages. */
.data-processing-container,
.data-processing-container *:not(i):not([class*="fa-"]):not([class^="fa-"]) {
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif !important;
}
.data-processing-container.light-theme,
.data-processing-container.light-theme *:not(i):not([class*="fa-"]):not([class^="fa-"]) {
  font-family: 'Georgia', 'Times New Roman', Times, serif !important;
}
.data-processing-container .search-input,
.data-processing-container .page-size-select,
.data-processing-container td {
  font-variant-numeric: tabular-nums;
}

/* Ensure FontAwesome icons always render correctly in all themes */
.data-processing-container i.fa-solid,
.data-processing-container i.fas,
.data-processing-container i.fa-regular,
.data-processing-container i.far,
.data-processing-container [class*="fa-"],
.data-processing-container [class^="fa-"] {
  font-family: 'Font Awesome 6 Free', 'FontAwesome' !important;
  font-style: normal !important;
  font-weight: 900 !important;
  display: inline-block;
  line-height: 1;
}

/* =========================================
   Global Variables & Root Setup
   ========================================= */
:host {
  --bg-color: #0d0d0d;
  --card-bg: #141414;
  --input-bg: #1f1f1f;
  --primary-gradient: linear-gradient(135deg, #d32f2f 0%, #ff5252 100%);
  --primary-glow: 0 4px 20px rgba(229, 57, 53, 0.5);
  --primary-red: #e53935;
  --text-white: #ffffff;
  --text-gray: #a1a1aa;
  --border-color: #333333;
  --success-color: #10b981;
}

/* ===== LIGHT THEME OVERRIDES — ACADEMIC JOURNAL STYLE ===== */
.data-processing-container.light-theme {
  --bg-color: #f5f1ea;
  --card-bg: #ffffff;
  --input-bg: #fbf9f5;
  --primary-gradient: linear-gradient(135deg, #2c2825 0%, #4f4842 100%);
  --primary-glow: 0 4px 20px rgba(20, 17, 15, 0.25);
  --primary-red: #2c2825;
  --text-white: #2c2825;
  --text-gray: #6b635c;
  --border-color: #d8d0c0;
  --success-color: #10b981;
  background-color: var(--bg-color);
  background-image: radial-gradient(circle at 50% 0%, rgba(20, 17, 15, 0.06), transparent 50%);
  font-family: 'Georgia', 'Times New Roman', serif;
}

/* Nav bar */
.data-processing-container.light-theme .nav-bar {
  position: relative;
  z-index: 1000;
  background: #ffffff;
  border: 1px solid #d8d0c0;
  border-bottom: 2px solid #2c2825;
  box-shadow: 0 4px 16px rgba(0,0,0,0.05);
  padding: 12px 20px;
  border-radius: 12px;
  margin-bottom: 16px;
}

/* Buttons */
.data-processing-container.light-theme .btn-primary {
  background: linear-gradient(135deg, #fc6b33 0%, #f25d22 100%);
  color: #ffffff;
  box-shadow: 0 4px 15px rgba(201, 87, 43, 0.3);
}

.data-processing-container.light-theme .btn-primary i {
  color: #ffffff !important;
  font-size: 0.95rem;
}

.data-processing-container.light-theme .btn-primary:hover {
  box-shadow: 0 10px 25px rgba(201, 87, 43, 0.4);
  transform: translateY(-1px);
}

.data-processing-container.light-theme .btn-secondary {
  background-color: #f5f1ea;
  color: #58514c;
  border-color: #c8c0b0;
  font-family: 'Georgia', serif;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.data-processing-container.light-theme .btn-secondary i {
  color: #58514c !important;
  font-size: 0.9rem;
}

.data-processing-container.light-theme .btn-secondary:hover {
  border-color: #2c2825;
  color: #2c2825;
  background-color: rgba(20, 17, 15, 0.06);
}

.data-processing-container.light-theme .btn-secondary:hover i {
  color: #2c2825 !important;
}

/* Dropdown */
.data-processing-container.light-theme .select-label {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.75rem;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  font-weight: 700;
}

.data-processing-container.light-theme .dropdown-trigger {
  background-color: #ffffff;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-size: 0.88rem;
}

.data-processing-container.light-theme .dropdown-trigger:hover {
  border-color: #2c2825;
}

.data-processing-container.light-theme .dropdown-menu {
  background-color: #ffffff;
  border: 1px solid #c8c0b0;
  box-shadow: 0 12px 36px rgba(0,0,0,0.15);
  z-index: 1050;
}

.data-processing-container.light-theme .dropdown-item {
  color: #58514c;
  border-bottom: 1px solid #ede8de;
  font-family: 'Georgia', serif;
  font-size: 0.88rem;
}

.data-processing-container.light-theme .dropdown-item:hover {
  background-color: #f3ede3;
  color: #2c2825;
}

.data-processing-container.light-theme .dropdown-item.selected {
  background-color: rgba(20, 17, 15, 0.08);
  color: #2c2825;
  font-weight: 700;
}

/* Toast in light theme */
.data-processing-container.light-theme .floating-toast {
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.95) 0%, rgba(5, 150, 105, 0.95) 100%);
  color: #ffffff;
  box-shadow: 0 8px 24px rgba(0,0,0,0.15);
  font-family: 'Georgia', serif;
}

/* Modal */
.data-processing-container.light-theme .modal-content {
  background-color: #ffffff;
  border: 1px solid #d8d0c0;
  border-top: 3px solid #2c2825;
  box-shadow: 0 8px 32px rgba(0,0,0,0.12);
}

.data-processing-container.light-theme .modal-header h3 {
  color: #2c2825;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.data-processing-container.light-theme .modal-body p {
  color: #58514c;
  font-family: 'Georgia', serif;
  line-height: 1.7;
}

/* Card header badge & meta in light theme */
.data-processing-container.light-theme .dataset-badge {
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.35);
  color: #ffffff;
  font-family: 'Georgia', serif;
}

.data-processing-container.light-theme .header-meta {
  color: rgba(255, 255, 255, 0.85);
  font-family: 'Georgia', serif;
}

.data-processing-container.light-theme .header-meta strong {
  color: #ffffff;
}

.data-processing-container.light-theme .meta-dot {
  color: rgba(255, 255, 255, 0.6);
}

/* Search Box in Light Theme */
.data-processing-container.light-theme .search-box {
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.38);
}

.data-processing-container.light-theme .search-box:focus-within {
  border-color: #ffffff;
  box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.3);
  background: rgba(255, 255, 255, 0.28);
}

.data-processing-container.light-theme .search-icon {
  color: rgba(255, 255, 255, 0.85);
}

.data-processing-container.light-theme .search-input {
  color: #ffffff;
  font-family: 'Georgia', serif;
}

.data-processing-container.light-theme .search-input::placeholder {
  color: rgba(255, 255, 255, 0.7);
}

.data-processing-container.light-theme .search-clear-btn {
  color: rgba(255, 255, 255, 0.85);
}

.data-processing-container.light-theme .search-clear-btn:hover {
  color: #ffffff;
}

/* Data card */
.data-processing-container.light-theme .data-card {
  background-color: #ffffff;
  border: 1px solid #d8d0c0;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0,0,0,0.05);
  margin-bottom: 8px;
  position: relative;
  z-index: 10;
}

.data-processing-container.light-theme .data-card::before {
  background: linear-gradient(90deg, transparent, #2c2825, transparent);
}

.data-processing-container.light-theme .card-header {
  background-color: #2c2825;
  border-bottom: none;
  border-radius: 11px 11px 0 0;
  padding: 14px 22px;
}

.data-processing-container.light-theme .card-header h2 {
  color: #ffffff;
  font-family: 'Georgia', serif;
  font-weight: 700;
  letter-spacing: 0.5px;
}

/* Table in Light Theme */
.data-processing-container.light-theme table thead th {
  background-color: #f0ece4;
  color: #2c2825;
  border-bottom: 2px solid #c8c0b0;
  font-family: 'Georgia', serif;
  font-weight: 700;
  font-size: 0.75rem;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}

.data-processing-container.light-theme tbody tr {
  background-color: #ffffff;
}

.data-processing-container.light-theme tbody tr:nth-child(even) {
  background-color: #faf8f4;
}

.data-processing-container.light-theme tbody tr:hover {
  background-color: #f3ede3;
}

.data-processing-container.light-theme tbody td {
  color: #2c2825;
  border-bottom: 1px solid #ede8de;
  font-family: 'Georgia', serif;
  font-size: 0.85rem;
}

.data-processing-container.light-theme .col-index {
  color: #6b635c;
  background-color: #f5f1ea;
  border-right: 1px solid #d8d0c0;
  font-family: 'Georgia', serif;
}

.data-processing-container.light-theme .empty-state-cell {
  color: #6b635c;
  font-family: 'Georgia', serif;
}

.data-processing-container.light-theme .table-spinner {
  border: 2px solid rgba(20, 17, 15, 0.2);
  border-top-color: #2c2825;
}

/* Pagination in Light Theme */
.data-processing-container.light-theme .table-pagination {
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95) 0%, rgba(250, 247, 241, 0.98) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid #e2ddd4;
  box-shadow: 0 -2px 12px rgba(0, 0, 0, 0.03), inset 0 1px 0 rgba(255, 255, 255, 0.9);
  border-radius: 0 0 11px 11px;
}

.data-processing-container.light-theme .pagination-info {
  color: #6b635c;
}

.data-processing-container.light-theme .pagination-info strong {
  color: #14110f;
  background: #f1ece3;
  border: 1px solid #e2ddd4;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.03);
}

.data-processing-container.light-theme .filter-count-note {
  color: #a39a90;
}

.data-processing-container.light-theme .page-size-label {
  color: #6b635c;
}

.data-processing-container.light-theme .page-size-select {
  background-color: #ffffff;
  border: 1px solid #d3cdc1;
  color: #2c2825;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.data-processing-container.light-theme .page-size-select:hover {
  background-color: #faf7f1;
  border-color: #2c2825;
}

.data-processing-container.light-theme .page-size-select:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 3px rgba(20, 17, 15, 0.15);
}

.data-processing-container.light-theme .page-size-select option {
  background-color: #ffffff;
  color: #2c2825;
}

.data-processing-container.light-theme .select-chevron {
  color: #6b635c;
}

.data-processing-container.light-theme .page-btn {
  background-color: #ffffff;
  border: 1px solid #e2ddd4;
  color: #3d3833;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.03);
}

.data-processing-container.light-theme .page-btn:hover:not(:disabled) {
  border-color: #2c2825;
  color: #2c2825;
  background-color: #f3ede3;
  box-shadow: 0 2px 8px rgba(20, 17, 15, 0.14);
}

.data-processing-container.light-theme .page-btn.active {
  background: linear-gradient(135deg, #2c2825 0%, #2c2825 100%);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 3px 12px rgba(20, 17, 15, 0.35);
}

.data-processing-container.light-theme .page-btn:disabled {
  opacity: 0.3;
  border-color: #e2ddd4;
}

.data-processing-container.light-theme .page-nav-btn {
  color: #6b635c;
}

.data-processing-container.light-theme .page-ellipsis {
  color: #a39a90;
}

/* Scrollbar */
.data-processing-container.light-theme .table-responsive::-webkit-scrollbar-track {
  background: #f0ece4;
}

.data-processing-container.light-theme .table-responsive::-webkit-scrollbar-thumb {
  background: #c8c0b0;
  border: 2px solid #f0ece4;
}

.data-processing-container.light-theme .table-responsive::-webkit-scrollbar-thumb:hover {
  background: #2c2825;
}

/* Theme Toggle Button */
.data-processing-container.light-theme .theme-toggle-btn {
  color: #2c2825;
  border: 1px solid #d8d0c0;
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.data-processing-container.light-theme .theme-toggle-btn i {
  color: #2c2825 !important;
  font-size: 0.95rem;
}

.data-processing-container.light-theme .theme-toggle-btn:hover {
  color: #fc6b33;
  border-color: #fc6b33;
  background: rgba(252, 107, 51, 0.08);
}

.data-processing-container.light-theme .theme-toggle-btn:hover i {
  color: #fc6b33 !important;
}

.data-processing-container {
  background-color: var(--bg-color);
  color: var(--text-white);
  height: 100vh; height: 100dvh;
  width: 100vw;
  overflow: hidden; 
  padding: 16px 20px;
  box-sizing: border-box;
  background-image: radial-gradient(circle at 50% 0%, rgba(229, 57, 53, 0.1), transparent 50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  transition: background-color 0.3s ease, color 0.3s ease;
}

.container {
  width: 100%;
  max-width: 1180px;
  height: 100%;
  display: flex;
  flex-direction: column;
  animation: fadeIn 0.8s ease-out;
  position: relative;
  min-height: 0;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}

/* =========================================
   Navigation Bar
   ========================================= */
.nav-bar {
  position: relative;
  z-index: 1000;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: end;
  gap: 16px;
  margin-bottom: 16px;
  flex-shrink: 0;
  padding: 12px 20px;
  border-radius: 12px;
  background: rgba(20, 20, 20, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid var(--border-color);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
}

.nav-group {
  display: flex;
  align-items: flex-end;
}

.left-group {
  justify-content: flex-start;
  height: 100%;
}

.center-group {
  justify-content: center;
  min-width: 280px;
  max-width: 400px;
  margin: 0 auto;
  z-index: 1010;
  height: 100%;
}

.right-group {
  justify-content: flex-end;
  gap: 10px;
  height: 100%;
}

/* =========================================
   Custom Dropdown Styles
   ========================================= */
.custom-select-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 5px;
  position: relative;
  align-items: center;
  z-index: 1010;
}

.select-label {
  font-size: 0.75rem;
  color: var(--text-gray);
  text-align: center;
  width: 100%;
  margin: 0;
  line-height: 1;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.custom-dropdown {
  position: relative;
  width: 100%;
  cursor: pointer;
  z-index: 1020;
}

/* Trigger Box */
.dropdown-trigger {
  width: 100%;
  height: 40px;
  box-sizing: border-box;
  background-color: transparent;
  border: 1px solid var(--border-color);
  color: var(--text-white);
  padding: 0 16px;
  border-radius: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.3s;
  font-size: 0.92rem;
  background-color: rgba(255, 255, 255, 0.02);
}

.custom-dropdown.active .dropdown-trigger,
.dropdown-trigger:hover {
  border-color: var(--primary-red);
  box-shadow: 0 0 0 2px rgba(229, 57, 53, 0.1);
}

.dropdown-arrow {
  color: var(--text-gray);
  font-size: 0.85rem;
  transition: transform 0.3s ease;
}

.custom-dropdown.active .dropdown-arrow {
  transform: rotate(180deg);
}

/* Dropdown Menu Options */
.dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: 0 14px 40px rgba(0, 0, 0, 0.65);
  overflow: hidden;
  z-index: 1050;
}

.dropdown-item {
  padding: 11px 16px;
  color: var(--text-gray);
  font-size: 0.92rem;
  transition: all 0.2s;
  border-bottom: 1px solid rgba(255, 255, 255, 0.03);
}

.dropdown-item:last-child {
  border-bottom: none;
}

.dropdown-item:hover {
  background-color: rgba(255, 255, 255, 0.08);
  color: var(--text-white);
}

.dropdown-item.selected {
  background-color: rgba(229, 57, 53, 0.15);
  color: var(--primary-red);
  font-weight: 600;
}

/* Transitions */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
  transform: translateY(-5px);
}

.click-outside-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh; height: 100dvh;
  z-index: 990;
  background: transparent;
}

/* =========================================
   Buttons
   ========================================= */
.btn-secondary {
  padding: 0 20px;
  height: 40px;
  box-sizing: border-box;
  border-radius: 10px;
  font-weight: 600;
  cursor: pointer;
  font-size: 0.88rem;
  background-color: rgba(255, 255, 255, 0.03);
  color: var(--text-gray);
  border: 1px solid var(--border-color);
  backdrop-filter: blur(5px);
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.btn-secondary:hover {
  border-color: var(--primary-red);
  color: var(--text-white);
  background-color: rgba(229, 57, 53, 0.1);
}

.btn-primary {
  background: linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.82rem;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 20px;
  height: 40px;
  box-sizing: border-box;
  box-shadow: 0 4px 15px rgba(255, 75, 43, 0.4);
  position: relative;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  z-index: 1;
  white-space: nowrap;
}

.btn-primary::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent);
  transition: 0.5s;
  z-index: -1;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 22px rgba(255, 75, 43, 0.45);
}

.btn-primary:hover::before { left: 100%; }
.btn-primary:active { transform: translateY(1px); }

/* Theme Toggle Button */
.theme-toggle-btn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.08);
  color: #8b8b95;
  padding: 0 16px;
  border-radius: 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  transition: all 0.3s;
  margin: 0;
  height: 40px;
  box-sizing: border-box;
}

.theme-toggle-btn:hover {
  border-color: #ff416c;
  color: #ffffff;
  background: rgba(255, 65, 108, 0.1);
}

/* =========================================
   Floating Toast Notification (Non-overlapping)
   ========================================= */
.floating-toast {
  position: fixed;
  top: 24px;
  right: 24px;
  z-index: 3000;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 18px;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.95) 0%, rgba(5, 150, 105, 0.95) 100%);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-left: 5px solid #10b981;
  color: #ffffff;
  border-radius: 10px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(12px);
  max-width: 440px;
}

.toast-icon {
  font-size: 1.3rem;
  flex-shrink: 0;
}

.toast-message {
  font-size: 0.88rem;
  font-weight: 600;
  line-height: 1.4;
}

.toast-dismiss {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.8);
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.15rem;
  border-radius: 4px;
  transition: all 0.2s;
  margin-left: 4px;
}

.toast-dismiss:hover {
  color: #ffffff;
  background: rgba(255, 255, 255, 0.2);
}

.toast-slide-enter-active,
.toast-slide-leave-active {
  transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
}

.toast-slide-enter-from {
  opacity: 0;
  transform: translateY(-20px) scale(0.95);
}

.toast-slide-leave-to {
  opacity: 0;
  transform: translateX(30px) scale(0.95);
}

/* =========================================
   Modal (Confirmation)
   ========================================= */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  z-index: 200;
  display: flex;
  justify-content: center;
  align-items: center;
  animation: fadeIn 0.3s ease;
}

.modal-content {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  width: 90%;
  max-width: 440px;
  border-radius: 12px;
  padding: 22px 24px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8);
  border-top: 3px solid var(--primary-red);
}

.modal-header h3 {
  margin: 0 0 10px 0;
  color: var(--text-white);
  font-size: 1.15rem;
}

.modal-body p {
  color: var(--text-gray);
  margin-bottom: 20px;
  line-height: 1.6;
  font-size: 0.92rem;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
}

.modal-actions .btn-secondary,
.modal-actions .btn-primary {
  height: 38px;
  padding: 0 18px;
}

/* =========================================
   Data Card
   ========================================= */
.data-card {
  background-color: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  padding: 0;
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
  position: relative;
  z-index: 10;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  margin-bottom: 8px;
}

.data-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--primary-red), transparent);
  z-index: 20;
}

.card-header {
  padding: 14px 22px;
  background-color: var(--card-bg);
  border-bottom: 1px solid var(--border-color);
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}

.card-header h2 {
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text-white);
  margin: 0;
}

.dataset-badge {
  background: rgba(229, 57, 53, 0.12);
  border: 1px solid rgba(229, 57, 53, 0.3);
  color: var(--primary-red);
  padding: 3px 10px;
  border-radius: 16px;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.header-tools-wrap {
  display: flex;
  align-items: center;
  gap: 16px;
}

/* Search Box */
.search-box {
  display: flex;
  align-items: center;
  position: relative;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 0 10px;
  height: 34px;
  transition: all 0.2s ease;
}

.search-box:focus-within {
  border-color: var(--primary-red);
  box-shadow: 0 0 0 2px rgba(229, 57, 53, 0.15);
  background: rgba(255, 255, 255, 0.08);
}

.search-icon {
  color: var(--text-gray);
  font-size: 1rem;
  margin-right: 6px;
  flex-shrink: 0;
}

.search-input {
  background: transparent;
  border: none;
  color: var(--text-white);
  font-size: 0.85rem;
  outline: none;
  width: 170px;
  transition: width 0.25s ease;
}

.search-input:focus {
  width: 220px;
}

.search-input::placeholder {
  color: var(--text-gray);
  opacity: 0.7;
}

.search-clear-btn {
  background: transparent;
  border: none;
  color: var(--text-gray);
  cursor: pointer;
  padding: 0 2px;
  display: flex;
  align-items: center;
  font-size: 1rem;
  transition: color 0.2s;
}

.search-clear-btn:hover {
  color: var(--primary-red);
}

.header-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: var(--text-gray);
  white-space: nowrap;
}

.header-meta strong {
  color: var(--text-white);
}

.meta-dot {
  color: var(--text-gray);
  opacity: 0.6;
}

/* =========================================
   Table
   ========================================= */
.table-wrapper {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

.table-responsive {
  height: 100%;
  width: 100%;
  overflow-y: auto;
  overflow-x: auto;
}

/* Custom Scrollbar */
.table-responsive::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}
.table-responsive::-webkit-scrollbar-track {
  background: #141414;
}
.table-responsive::-webkit-scrollbar-thumb {
  background: #2a2a2a;
  border-radius: 4px;
}
.table-responsive::-webkit-scrollbar-thumb:hover {
  background: var(--primary-red);
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  text-align: left;
  white-space: nowrap;
}

th, td {
  padding: 12px 18px;
  border-bottom: 1px solid var(--border-color);
  vertical-align: middle;
}

thead th {
  background-color: #1a1a1a;
  color: var(--text-gray);
  font-weight: 700;
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.6px;
  position: sticky;
  top: 0;
  z-index: 10;
  box-shadow: 0 1px 4px rgba(0,0,0,0.2);
}

tbody tr {
  background-color: var(--input-bg);
  transition: background-color 0.15s;
}

tbody tr:hover {
  background-color: rgba(255, 255, 255, 0.06);
}

tbody td {
  font-size: 0.9rem;
  color: var(--text-white);
}

.col-index {
  width: 50px;
  min-width: 50px;
  text-align: center;
  font-weight: 700;
  color: var(--text-gray);
  background-color: rgba(255, 255, 255, 0.02);
  border-right: 1px solid var(--border-color);
}

.empty-state-cell {
  text-align: center;
  padding: 48px 16px !important;
  color: var(--text-gray);
  font-size: 0.95rem;
}

.loading-state {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  justify-content: center;
}

.table-spinner {
  width: 22px;
  height: 22px;
  border: 2px solid rgba(229, 57, 53, 0.2);
  border-top-color: var(--primary-red);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

/* =========================================
   Table Pagination Footer
   ========================================= */
/* =========================================
   Table Pagination Footer
   ========================================= */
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

.filter-count-note {
  font-size: 0.78rem;
  color: #64748b;
  margin-left: 2px;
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
  border-color: var(--primary-red);
}

.page-size-select:focus {
  border-color: var(--primary-red);
  box-shadow: 0 0 0 3px rgba(229, 57, 53, 0.2);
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
  border-color: var(--primary-red);
  color: var(--primary-red);
  background-color: rgba(229, 57, 53, 0.1);
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(229, 57, 53, 0.2);
}

.page-btn:active:not(:disabled) {
  transform: translateY(0);
}

.page-btn.active {
  background: var(--primary-gradient);
  border-color: transparent;
  color: #ffffff;
  font-weight: 700;
  box-shadow: 0 3px 12px rgba(229, 57, 53, 0.45);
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

/* =========================================
   Responsive
   ========================================= */
@media (max-width: 900px) {
  .nav-bar {
    grid-template-columns: 1fr;
    gap: 12px;
    align-items: stretch;
  }
  .left-group {
    order: 1;
    justify-content: flex-start;
  }
  .center-group {
    order: 2;
    width: 100%;
    max-width: 100%;
    margin: 0;
  }
  .right-group {
    order: 3;
    justify-content: space-between;
    width: 100%;
  }
  .card-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }
  .header-tools-wrap {
    width: 100%;
    justify-content: space-between;
    flex-wrap: wrap;
  }
  .search-box {
    flex: 1;
    min-width: 140px;
  }
  .search-input {
    width: 100%;
  }
  .search-input:focus {
    width: 100%;
  }
  .table-pagination {
    flex-direction: column;
    align-items: center;
    gap: 10px;
  }
}
</style>