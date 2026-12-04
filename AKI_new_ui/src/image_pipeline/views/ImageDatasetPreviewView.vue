<template>
  <div class="data-processing-container" :class="{ 'light-theme': !isDarkTheme }">
    <div class="container">
      <!-- Top Navigation Bar (mirrors DataProcessingView.vue) -->
      <header class="nav-bar">
        <div class="nav-group left-group">
          <button class="btn-primary" @click="$router.push('/image-pipeline')" title="Back to Upload Image ZIP">
            <i class="fa-solid fa-arrow-left"></i>
            <span>Go Back</span>
          </button>
        </div>

        <div class="nav-group center-group">
          <div class="custom-select-wrapper">
            <label class="select-label">Which Dataset you want to use?</label>
            <div class="custom-dropdown" :class="{ active: isDropdownOpen }">
              <div class="dropdown-trigger" @click="isDropdownOpen = !isDropdownOpen">
                <span>{{ selectedDataset === 'modified' ? 'Modified Dataset' : 'Raw Dataset' }}</span>
                <i class="fa-solid fa-chevron-down dropdown-arrow"></i>
              </div>

              <transition name="fade">
                <div v-if="isDropdownOpen" class="dropdown-menu">
                  <div
                    class="dropdown-item"
                    :class="{ selected: selectedDataset === 'modified' }"
                    @click="selectOption('modified')"
                  >
                    Modified Dataset
                  </div>
                  <div
                    class="dropdown-item"
                    :class="{ selected: selectedDataset === 'raw' }"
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
          <button class="theme-toggle-btn" @click="toggleTheme">
            <i :class="isDarkTheme ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i>
            <span>{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>
          <button class="btn-primary" @click="$router.push('/image-pipeline/cleaning')">
            <span>Next: Cleaning</span>
            <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </header>

      <!-- Floating Toast -->
      <transition name="fade">
        <div v-if="notification.show" class="floating-toast">
          <i class="fa-solid fa-circle-check"></i>
          <span>{{ notification.message }}</span>
        </div>
      </transition>

      <!-- Raw Dataset Confirmation Modal -->
      <transition name="fade">
        <div v-if="showConfirmationModal" class="modal-overlay" @click="showConfirmationModal = false">
          <div class="modal-content" @click.stop>
            <div class="modal-header">
              <h3>Confirm Action</h3>
            </div>
            <div class="modal-body">
              <p>If you proceed with the Raw Dataset, previous image cleaning and preprocessing transformations will be reset to the original extracted ZIP images.</p>
            </div>
            <div class="modal-actions">
              <button class="btn-secondary" @click="showConfirmationModal = false">Cancel</button>
              <button class="btn-primary" @click="confirmRawSwitch">Proceed</button>
            </div>
          </div>
        </div>
      </transition>

      <!-- Main Data Card -->
      <main class="data-card">
        <div class="card-header">
          <div class="header-title-wrap">
            <h2>Image Dataset Preview</h2>
            <span class="dataset-badge">{{ selectedDataset === 'modified' ? 'Modified Dataset' : 'Raw Dataset' }}</span>
            <div class="view-mode-pills">
              <button :class="{ active: viewMode === 'grid' }" @click="viewMode = 'grid'"><i class="fa-solid fa-grip"></i> Gallery</button>
              <button :class="{ active: viewMode === 'table' }" @click="viewMode = 'table'"><i class="fa-solid fa-table"></i> Metadata Table</button>
            </div>
          </div>

          <div class="header-tools-wrap">
            <div class="search-box" v-if="images.length">
              <i class="fa-solid fa-magnifying-glass search-icon"></i>
              <input
                type="text"
                v-model="searchQuery"
                @input="currentPage = 1"
                placeholder="Search filename or class..."
                class="search-input"
              />
              <button v-if="searchQuery" class="search-clear-btn" @click="searchQuery = ''; currentPage = 1">
                <i class="fa-solid fa-circle-xmark"></i>
              </button>
            </div>

            <div class="header-meta" v-if="images.length">
              <span><strong>{{ summary.total }}</strong> Images</span>
              <span>•</span>
              <span><strong>{{ summary.classCount }}</strong> Classes</span>
              <span>•</span>
              <span><strong>{{ summary.avgWidth }}×{{ summary.avgHeight }}</strong> Avg px</span>
            </div>
          </div>
        </div>

        <!-- Gallery View -->
        <div v-if="viewMode === 'grid'" class="gallery-scroll">
          <div v-if="!paginatedImages.length" class="empty-msg">
            No images match your query. Upload a ZIP dataset first.
          </div>
          <div v-else class="preview-grid">
            <div v-for="img in paginatedImages" :key="img.id" class="preview-card">
              <div class="thumb-wrap">
                <img v-if="img.dataUrl" :src="img.dataUrl" :alt="img.filename" />
                <div v-else class="corrupt-placeholder"><i class="fa-solid fa-triangle-exclamation"></i></div>
                <span class="badge-status" :class="(img.status || 'Valid').toLowerCase()">{{ img.status }}</span>
              </div>
              <div class="card-meta">
                <span class="class-tag">{{ img.label }}</span>
                <span class="fname" :title="img.filename">{{ img.filename }}</span>
                <span class="dims">{{ img.width }}×{{ img.height }} • {{ img.colorMode }} • {{ img.sizeKB }}KB</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Metadata Table View -->
        <div v-else class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Preview</th>
                <th>Filename</th>
                <th>Class Label</th>
                <th>Resolution</th>
                <th>Channels</th>
                <th>Format</th>
                <th>Size (KB)</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(img, idx) in paginatedImages" :key="img.id">
                <td>{{ (currentPage - 1) * pageSize + idx + 1 }}</td>
                <td><img v-if="img.dataUrl" :src="img.dataUrl" class="table-thumb" /></td>
                <td>{{ img.filename }}</td>
                <td><span class="class-tag">{{ img.label }}</span></td>
                <td>{{ img.width }} × {{ img.height }}</td>
                <td>{{ img.colorMode }} ({{ img.channels }})</td>
                <td>{{ img.format }}</td>
                <td>{{ img.sizeKB }}</td>
                <td><span class="badge-status inline" :class="(img.status || 'Valid').toLowerCase()">{{ img.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>

        <ImagePaginationBar
          :total-items="filteredImages.length"
          v-model:currentPage="currentPage"
          v-model:pageSize="pageSize"
          :is-dark-theme="isDarkTheme"
        />
      </main>
    </div>
  </div>
</template>

<script>
import {
  initImagePipelineStore,
  getActiveImageProject,
  getActiveImagesList,
  switchImageDatasetVersion
} from '../store/imagePipelineStore.js'
import { computeDatasetSummary } from '../utils/imageProcessor.js'
import ImagePaginationBar from '../components/ImagePaginationBar.vue'

export default {
  name: 'ImageDatasetPreviewView',
  components: { ImagePaginationBar },
  data() {
    return {
      isDarkTheme: true,
      selectedDataset: 'modified',
      isDropdownOpen: false,
      showConfirmationModal: false,
      viewMode: 'grid',
      searchQuery: '',
      currentPage: 1,
      pageSize: 24,
      images: [],
      notification: { show: false, message: '' }
    }
  },
  computed: {
    filteredImages() {
      const q = this.searchQuery.trim().toLowerCase()
      if (!q) return this.images
      return this.images.filter(img =>
        (img.filename || '').toLowerCase().includes(q) ||
        (img.label || '').toLowerCase().includes(q)
      )
    },
    paginatedImages() {
      const start = (this.currentPage - 1) * this.pageSize
      return this.filteredImages.slice(start, start + this.pageSize)
    },
    summary() {
      return computeDatasetSummary(this.images)
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'

    await initImagePipelineStore()
    const proj = getActiveImageProject()
    if (!proj) {
      this.$router.push('/image-pipeline')
      return
    }
    this.selectedDataset = proj.active_dataset || 'modified'
    this.images = getActiveImagesList(proj)
    this.showToast(`Loaded ${this.selectedDataset} dataset (${this.images.length} images)`)
  },
  methods: {
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light')
    },
    showToast(message) {
      this.notification = { show: true, message }
      setTimeout(() => { this.notification.show = false }, 3500)
    },
    async selectOption(val) {
      this.isDropdownOpen = false
      if (val === this.selectedDataset) return
      if (val === 'raw') {
        this.showConfirmationModal = true
      } else {
        const proj = await switchImageDatasetVersion('modified')
        this.selectedDataset = 'modified'
        this.images = getActiveImagesList(proj)
        this.showToast('Restored Modified Dataset.')
      }
    },
    async confirmRawSwitch() {
      this.showConfirmationModal = false
      const proj = await switchImageDatasetVersion('raw')
      this.selectedDataset = 'raw'
      this.images = getActiveImagesList(proj)
      this.showToast('Raw Dataset activated across all image pipeline pages.')
    }
  }
}
</script>

<style scoped>
.data-processing-container {
  --bg-color: #0d0d0d;
  --card-bg: #141414;
  --primary-red: #e53935;
  --text-white: #ffffff;
  --text-gray: #a1a1aa;
  --border-color: #333333;

  background-color: var(--bg-color);
  color: var(--text-white);
  height: 100vh; height: 100dvh;
  width: 100vw;
  overflow: hidden;
  padding: 16px 20px;
  background-image: radial-gradient(circle at 50% 0%, rgba(229, 57, 53, 0.1), transparent 50%);
  display: flex;
  justify-content: center;
  font-family: 'Inter', 'Segoe UI', sans-serif;
}

.container { width: 100%; max-width: 1220px; height: 100%; display: flex; flex-direction: column; min-height: 0; }

.nav-bar {
  position: relative;
  z-index: 1000;
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: end;
  gap: 16px;
  margin-bottom: 14px;
  padding: 12px 20px;
  border-radius: 12px;
  background: rgba(20, 20, 20, 0.75);
  border: 1px solid var(--border-color);
}

.nav-group { display: flex; align-items: flex-end; gap: 10px; }
.left-group { justify-content: flex-start; }
.center-group { justify-content: center; min-width: 260px; }
.right-group { justify-content: flex-end; }

.custom-select-wrapper { display: flex; flex-direction: column; width: 100%; gap: 5px; position: relative; }
.select-label { font-size: 0.72rem; color: var(--text-gray); text-align: center; font-weight: 700; }
.custom-dropdown { position: relative; cursor: pointer; z-index: 1020; }
.dropdown-trigger {
  height: 38px;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  padding: 0 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.88rem;
  background: rgba(255, 255, 255, 0.03);
}
.dropdown-menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  width: 100%;
  background: #141414;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  overflow: hidden;
  z-index: 1050;
}
.dropdown-item { padding: 10px 14px; font-size: 0.88rem; color: var(--text-gray); cursor: pointer; }
.dropdown-item:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
.dropdown-item.selected { background: rgba(229, 57, 53, 0.16); color: #ff5252; font-weight: 700; }
.click-outside-overlay { position: fixed; inset: 0; z-index: 990; }

.btn-primary {
  background: linear-gradient(135deg, #ff416c, #ff4b2b);
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  font-size: 0.8rem;
  text-transform: uppercase;
  padding: 0 18px;
  height: 38px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.btn-secondary {
  padding: 0 16px;
  height: 38px;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background: transparent;
  color: var(--text-gray);
  cursor: pointer;
}

.theme-toggle-btn {
  background: transparent;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: var(--text-gray);
  padding: 0 14px;
  height: 38px;
  border-radius: 10px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.78rem;
  font-weight: 600;
}

.floating-toast {
  position: fixed;
  top: 22px;
  right: 22px;
  z-index: 3000;
  padding: 11px 18px;
  background: linear-gradient(135deg, #10b981, #059669);
  color: #fff;
  border-radius: 10px;
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 0.85rem;
  font-weight: 600;
}

.modal-overlay { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.7); z-index: 2000; display: flex; align-items: center; justify-content: center; }
.modal-content { background: #141414; border: 1px solid #333; border-top: 3px solid #e53935; border-radius: 12px; padding: 22px; max-width: 440px; width: 90%; }
.modal-header h3 { margin: 0 0 10px; }
.modal-body p { color: #aaa; font-size: 0.9rem; line-height: 1.5; margin-bottom: 18px; }
.modal-actions { display: flex; justify-content: flex-end; gap: 10px; }

.data-card {
  background: var(--card-bg);
  border: 1px solid var(--border-color);
  border-radius: 12px;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.card-header {
  padding: 13px 20px;
  border-bottom: 1px solid var(--border-color);
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.header-title-wrap { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.card-header h2 { font-size: 1.1rem; font-weight: 700; margin: 0; }
.dataset-badge { background: rgba(229, 57, 53, 0.14); border: 1px solid rgba(229, 57, 53, 0.35); color: #ff5252; padding: 3px 10px; border-radius: 99px; font-size: 0.7rem; font-weight: 700; text-transform: uppercase; }

.view-mode-pills { display: flex; gap: 4px; background: rgba(255, 255, 255, 0.04); padding: 3px; border-radius: 8px; border: 1px solid var(--border-color); }
.view-mode-pills button { background: transparent; border: none; color: #9ca3af; font-size: 0.74rem; padding: 4px 10px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 5px; font-weight: 600; }
.view-mode-pills button.active { background: #e53935; color: #fff; }

.header-tools-wrap { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }
.search-box { display: flex; align-items: center; background: rgba(255, 255, 255, 0.05); border: 1px solid var(--border-color); border-radius: 8px; padding: 0 10px; height: 34px; }
.search-icon { color: #888; font-size: 0.85rem; margin-right: 6px; }
.search-input { background: transparent; border: none; color: #fff; outline: none; font-size: 0.84rem; width: 170px; }
.search-clear-btn { background: transparent; border: none; color: #888; cursor: pointer; }
.header-meta { display: flex; gap: 8px; font-size: 0.8rem; color: var(--text-gray); }
.header-meta strong { color: #fff; }

.gallery-scroll { flex: 1; overflow-y: auto; padding: 18px; }
.empty-msg { text-align: center; padding: 60px 20px; color: #888; }
.preview-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 14px; }
.preview-card { background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 12px; overflow: hidden; transition: transform 0.2s, border-color 0.2s; }
.preview-card:hover { transform: translateY(-2px); border-color: rgba(255, 79, 68, 0.5); }
.thumb-wrap { position: relative; aspect-ratio: 1 / 1; background: #070709; display: flex; align-items: center; justify-content: center; }
.thumb-wrap img { width: 100%; height: 100%; object-fit: cover; }
.corrupt-placeholder { color: #ef4444; font-size: 1.8rem; }

.badge-status { position: absolute; top: 6px; right: 6px; font-size: 0.62rem; font-weight: 700; padding: 2px 7px; border-radius: 99px; text-transform: uppercase; }
.badge-status.inline { position: static; }
.badge-status.valid { background: rgba(16, 185, 129, 0.88); color: #fff; }
.badge-status.duplicate { background: rgba(245, 158, 11, 0.92); color: #111; }
.badge-status.corrupt, .badge-status.low-res { background: rgba(239, 68, 68, 0.9); color: #fff; }
.badge-status.augmented { background: rgba(168, 85, 247, 0.9); color: #fff; }

.card-meta { padding: 9px 10px; display: flex; flex-direction: column; gap: 3px; }
.class-tag { display: inline-block; align-self: flex-start; font-size: 0.68rem; font-weight: 700; padding: 2px 7px; border-radius: 5px; background: rgba(255, 79, 68, 0.16); color: #ff6b6b; }
.fname { font-size: 0.76rem; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dims { font-size: 0.68rem; color: #888; }

.table-wrapper { flex: 1; overflow: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.84rem; white-space: nowrap; }
thead th { position: sticky; top: 0; background: #1a1a1a; padding: 11px 14px; text-align: left; color: #aaa; font-size: 0.74rem; text-transform: uppercase; border-bottom: 1px solid #333; }
tbody td { padding: 9px 14px; border-bottom: 1px solid #262626; vertical-align: middle; }
.table-thumb { width: 40px; height: 40px; object-fit: cover; border-radius: 6px; border: 1px solid #333; }

/* Light Theme — Academic Journal */
.data-processing-container.light-theme,
.data-processing-container.light-theme *:not(i):not([class*="fa-"]) {
  font-family: 'Georgia', 'Times New Roman', serif !important;
}
.data-processing-container.light-theme { background: #f5f1ea; color: #2c2825; }
.data-processing-container.light-theme .nav-bar { background: #fff; border: 1px solid #d8d0c0; border-bottom: 2px solid #2c2825; }
.data-processing-container.light-theme .select-label { color: #2c2825; }
.data-processing-container.light-theme .dropdown-trigger { background: #fff; border-color: #c8c0b0; color: #2c2825; }
.data-processing-container.light-theme .dropdown-menu { background: #fff; border-color: #c8c0b0; }
.data-processing-container.light-theme .dropdown-item { color: #58514c; }
.data-processing-container.light-theme .dropdown-item.selected { background: rgba(20, 17, 15, 0.1); color: #2c2825; }
.data-processing-container.light-theme .theme-toggle-btn { background: #fff; border-color: #d8d0c0; color: #2c2825; }
.data-processing-container.light-theme .data-card { background: #fff; border-color: #d8d0c0; }
.data-processing-container.light-theme .card-header { background: #2c2825; color: #fff; }
.data-processing-container.light-theme .card-header h2,
.data-processing-container.light-theme .header-meta,
.data-processing-container.light-theme .header-meta strong { color: #fff; }
.data-processing-container.light-theme .dataset-badge { background: rgba(255, 255, 255, 0.2); border-color: rgba(255, 255, 255, 0.4); color: #fff; }
.data-processing-container.light-theme .view-mode-pills button.active { background: #fff; color: #2c2825; }
.data-processing-container.light-theme .preview-card { background: #fbf9f5; border-color: #d8d0c0; }
.data-processing-container.light-theme .class-tag { background: rgba(20, 17, 15, 0.12); color: #2c2825; }
.data-processing-container.light-theme thead th { background: #f0ece4; color: #2c2825; border-color: #c8c0b0; }
.data-processing-container.light-theme tbody td { border-color: #ede8de; color: #2c2825; }
.data-processing-container.light-theme .modal-content { background: #fff; border-color: #d8d0c0; border-top-color: #2c2825; }
</style>
