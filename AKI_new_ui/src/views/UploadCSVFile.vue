<template>
  <div class="lucrative-dashboard" :class="{ 'light-theme': !isDarkTheme }">
    <!-- Ambient lights (dark mode decorative elements) -->
    <div class="ambient-light light-1" v-if="isDarkTheme"></div>
    <div class="ambient-light light-2" v-if="isDarkTheme"></div>

    <div class="glass-container">      
      <header class="dashboard-header">
        <div class="brand">
          <div class="logo-box">
            <i class="fa-solid fa-shapes"></i>
          </div>
          <div class="brand-text">
            <h1>AKI</h1>
            <small>Artificial Kinetic Intelligence</small>
          </div>
        </div>

        <div class="header-buttons">
          <button class="btn-gradient small btn-prev" @click="goPrevious" title="Back to Previous Page">
            <i class="fa-solid fa-arrow-left"></i>
            <span>Go Back</span>
          </button>
          <!-- Theme Toggle Button -->
          <button class="theme-toggle-btn" @click="toggleTheme" :title="isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'">
            <i :class="isDarkTheme ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i>
            <span>{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>
          <button class="btn-gradient small" @click="viewProfile">
            <i class="fa-solid fa-user"></i>
            <span>Profile</span>
          </button>
          <button class="btn-gradient small" @click="logout">
            <i class="fa-solid fa-right-from-bracket"></i>
            <span>Logout</span>
          </button>
        </div>
      </header>

      <main class="content-grid">
        
        <section class="panel left-panel">
          <div class="panel-header">
            <h2>Select Your Existing Project</h2>
          </div>

          <div class="control-group">
            <label>Select Project</label>
            <div class="select-wrapper">
              <select v-model="selectedProject" @change="clearUpload">
                <option value="">-- Select Your Project --</option>
                <option v-for="p in projects" :key="p._id" :value="p._id">
                  {{ p.project_name }} ({{ p.problem_type }})
                </option>
              </select>
              <i class="fa-solid fa-chevron-down arrow"></i>
            </div>
          </div>

          <!-- Info cards shown when no project is selected -->
          <div class="project-info-card" v-if="!selectedProject">
            <div class="info-card-icon">
              <i class="fa-solid fa-folder-open"></i>
            </div>
            <div class="info-card-text">
              <span class="info-card-title">Continue where you left off</span>
              <span class="info-card-desc">Select an existing project to reload your dataset and previous configurations instantly.</span>
            </div>
          </div>

          <div class="project-info-card" v-if="!selectedProject">
            <div class="info-card-icon">
              <i class="fa-solid fa-bolt"></i>
            </div>
            <div class="info-card-text">
              <span class="info-card-title">Pick up right where you paused</span>
              <span class="info-card-desc">Your dataset, column mappings, and model settings are all saved — just select a project and jump back in.</span>
            </div>
          </div>

          <!-- Selected project card shown when a project is chosen -->
          <div class="selected-project-card" v-if="selectedProject">
            <div class="sp-header">
              <i class="fa-solid fa-circle-check sp-check"></i>
              <span class="sp-label">Project Selected</span>
            </div>
            <div class="sp-name">{{ selectedProjectName }}</div>
            <div class="sp-meta">
              <span><i class="fa-solid fa-chart-pie"></i> {{ problemTypeShort }}</span>
              <span><i class="fa-solid fa-clock"></i> Ready to process</span>
            </div>

            <!-- Dataset Version Selector for Existing Projects -->
            <div class="dataset-version-box" v-if="selectedProjectHasData">
              <div class="dv-title"><i class="fa-solid fa-database"></i> Which Dataset to Load:</div>
              <div class="dv-options">
                <label 
                  class="dv-option" 
                  :class="{ active: selectedDatasetVersion === 'modified' }"
                  @click="selectedDatasetVersion = 'modified'"
                >
                  <input type="radio" value="modified" v-model="selectedDatasetVersion" />
                  <span class="dv-radio-custom"></span>
                  <div class="dv-text">
                    <span class="dv-opt-title">Modified Dataset</span>
                    <span class="dv-opt-sub">Retains saved cleaning &amp; transformations</span>
                  </div>
                </label>
                <label 
                  class="dv-option" 
                  :class="{ active: selectedDatasetVersion === 'raw' }"
                  @click="selectedDatasetVersion = 'raw'"
                >
                  <input type="radio" value="raw" v-model="selectedDatasetVersion" />
                  <span class="dv-radio-custom"></span>
                  <div class="dv-text">
                    <span class="dv-opt-title">Raw Dataset</span>
                    <span class="dv-opt-sub">Original unmodified dataset (resets previous steps)</span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </section>

        <div class="orb-divider">
          <div class="line"></div>
          <div class="orb">OR</div>
          <div class="line"></div>
        </div>

        <section class="panel right-panel">
          <div class="panel-header">
            <h2>Upload New Data</h2>
          </div>

          <!-- Project Name as single-line input (UploadCSVFile1 design) -->
          <div class="control-group">
            <label>Project Name</label>
            <div class="input-wrapper">
              <input 
                type="text" 
                v-model="projectname" 
                placeholder="Enter project name..."
                class="project-name-input"
                :disabled="!!selectedProject"
              />
            </div>
          </div>

          <!-- Side-by-side dropzone and description (UploadCSVFile1 layout) -->
          <div class="upload-description-row">
            <div class="upload-col">
              <label class="col-label"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Dataset</label>
              <label 
                class="cyber-dropzone" 
                :class="{ 'active': uploadedFile }"
                for="file-input"
              >
                <div class="glow-border"></div>
                <div class="drop-content">
                  <div class="icon-stack">
                    <i class="fa-solid fa-cloud-arrow-up bg-icon"></i>
                    <i class="fa-solid fa-cloud-arrow-up fg-icon"></i>
                  </div>
                  
                  <div v-if="!uploadedFile" class="text-stack">
                    <span class="primary-text"><i class="fa-solid fa-cloud-arrow-up"></i> Drag &amp; Drop Dataset</span>
                    <span class="secondary-text">or click to browse local files</span>
                  </div>

                  <div v-else class="file-success">
                    <i class="fa-solid fa-file-csv"></i>
                    <span class="filename">{{ uploadedFile.name }}</span>
                    <span class="filesize">Ready for ingestion</span>
                  </div>
                </div>
              </label>
            </div>

            <div class="desc-col">
              <label class="col-label"><i class="fa-solid fa-pen-to-square"></i> Description <span class="optional-tag">(Optional)</span></label>
              <textarea 
                v-model="projectDescription" 
                placeholder="Describe your dataset or analysis goals..."
                class="description-textarea"
                :disabled="!!selectedProject"
              ></textarea>
            </div>
          </div>

          <input type="file" id="file-input" accept=".csv, .xlsx" @change="handleFileSelect" ref="fileInput">

          <div class="action-area">
            <div class="problem-type-selector">
              <div class="dropdown-label">Select Problem Type</div>
              <select id="problem-type" v-model="selectedType" class="type-dropdown" :disabled="!!selectedProject">
                <option value="">Choose problem type</option>
                <option value="regression">Regression</option>
                <option value="classification">Classification</option>
              </select>
              <div class="selected-display">
                {{ selectedType ? (selectedType === 'regression' ? ' Regression' : ' Classification') : 'Choose problem type' }}
              </div>
            </div>

            <button class="btn-gradient large" @click="submitProject" :disabled="isLoading">
              <span>{{ isLoading ? statusMessage || 'Processing...' : 'Initialize Processing' }}</span>
              <i class="fa-solid fa-rocket"></i>
            </button>
          </div>
        </section>

      </main>
    </div>
  </div>
</template>

<script>
import { getProjects, createProject, uploadCSV, setProjectId, getToken, removeToken, selectDataset, setActiveDataset, getActiveDataset } from '../api.js'

export default {
  name: 'UploadCSVFile',
  data() {
    return {
      // ── Original backend state (completely unchanged) ──
      projects: [],
      selectedProject: '',
      selectedDatasetVersion: 'modified',
      uploadedFile: null,
      projectDescription: '',
      projectname: '',
      selectedType: '',
      isLoading: false,
      uploadProgress: 0,
      statusMessage: '',

      // ── UploadCSVFile1 UI state ──
      isDarkTheme: true,
      problemTypeShort: 'WAITING INPUT'
    }
  },
  computed: {
    // Derives display name for selected project from the real projects list
    selectedProjectName() {
      if (!this.selectedProject) return ''
      const project = this.projects.find(p => p._id === this.selectedProject)
      return project ? project.project_name : this.selectedProject
    },
    selectedProjectHasData() {
      if (!this.selectedProject) return false
      const project = this.projects.find(p => p._id === this.selectedProject)
      return !!(project && (project.raw_dataset_path || project.modified_dataset_path))
    }
  },
  async mounted() {
    // ── Original backend lifecycle (completely unchanged) ──
    if (!getToken()) { this.$router.push('/signin'); return }
    await this.loadProjects()

    // ── UploadCSVFile1: restore saved theme preference ──
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) {
      this.isDarkTheme = saved === 'dark'
    } else {
      this.isDarkTheme = true
      localStorage.setItem('aki-theme-v3', 'dark')
    }
  },
  watch: {
    // ── Original backend watcher (completely unchanged) ──
    selectedProject(newVal) {
      if (newVal) {
        const project = this.projects.find(p => p._id === newVal)
        if (project) {
          this.projectname = project.project_name || ''
          this.projectDescription = project.description || ''
          this.selectedType = project.problem_type ? project.problem_type.toLowerCase() : ''
          // Update UI problemTypeShort from real project data
          this.problemTypeShort = project.problem_type ? project.problem_type.toUpperCase() : 'WAITING INPUT'
          this.selectedDatasetVersion = project.active_dataset || getActiveDataset(newVal) || 'modified'
        }
      } else {
        this.projectname = ''
        this.projectDescription = ''
        this.selectedType = ''
        this.problemTypeShort = 'WAITING INPUT'
        this.selectedDatasetVersion = 'modified'
      }
    }
  },
  methods: {
    // ── Original backend methods (completely unchanged) ──
    async loadProjects() {
      try {
        const data = await getProjects()
        this.projects = data.projects || []
      } catch (err) {
        console.error('Failed to load projects:', err)
      }
    },
    handleFileSelect(event) {
      const file = event.target.files[0]
      if (file) {
        this.uploadedFile = file
        this.selectedProject = ''
        this.problemTypeShort = 'NEW ANALYSIS'
      }
    },
    clearUpload() {
      this.uploadedFile = null
      if (this.$refs.fileInput) this.$refs.fileInput.value = ''
    },
    async submitProject() {
      if (!this.uploadedFile && !this.selectedProject) {
        alert("Action Required: Select a project or upload a new file.")
        return
      }
      if (!this.selectedType) {
        alert("Please select a problem type (Regression or Classification).")
        return
      }

      this.isLoading = true
      this.statusMessage = ''

      try {
        let projectId = this.selectedProject

        if (this.uploadedFile) {
          // Create new project first
          if (!this.projectname.trim()) {
            alert("Please enter a project name."); this.isLoading = false; return
          }
          this.statusMessage = 'Creating project...'
          const { project } = await createProject({
            project_name: this.projectname.trim(),
            description: this.projectDescription,
            problem_type: this.selectedType === 'classification' ? 'Classification' : 'Regression'
          })
          projectId = project._id

          // Upload file
          this.statusMessage = 'Uploading file...'
          await uploadCSV(projectId, this.uploadedFile, (pct) => { this.uploadProgress = pct })
          setActiveDataset(projectId, 'raw')
          this.statusMessage = 'Upload complete!'
        } else {
          // Existing project — activate selected dataset version (raw vs modified)
          this.statusMessage = `Loading ${this.selectedDatasetVersion === 'raw' ? 'original raw' : 'modified'} dataset...`
          if (this.selectedDatasetVersion) {
            await selectDataset(projectId, this.selectedDatasetVersion).catch(err => {
              console.warn('Dataset selection sync error:', err.message)
            })
          }
        }

        setProjectId(projectId)
        await this.loadProjects()
        setTimeout(() => this.$router.push('/data-processing'), 400)
      } catch (err) {
        alert('Error: ' + (err.message || 'Something went wrong'))
      } finally {
        this.isLoading = false
        this.uploadProgress = 0
      }
    },
    goPrevious() {
      if (window.history.length > 1) {
        this.$router.go(-1)
      } else {
        this.$router.push('/')
      }
    },
    logout() { removeToken(); this.$router.push('/signin') },
    viewProfile() { this.$router.push('/user-profile') },

    // ── UploadCSVFile1 UI methods ──
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light')
    }
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap');

/* ===== LIGHT THEME — ACADEMIC JOURNAL STYLE (IDENTICAL TO DATA-PROCESSING) ===== */
.lucrative-dashboard.light-theme,
.lucrative-dashboard.light-theme *:not(i):not([class*="fa-"]):not([class^="fa-"]) {
  font-family: 'Georgia', 'Times New Roman', serif !important;
}

/* Ensure FontAwesome icons always render correctly in both themes */
.lucrative-dashboard i.fa-solid,
.lucrative-dashboard i.fas,
.lucrative-dashboard i.fa-regular,
.lucrative-dashboard i.far,
.lucrative-dashboard [class*="fa-"],
.lucrative-dashboard [class^="fa-"] {
  font-family: 'Font Awesome 6 Free', 'FontAwesome' !important;
  font-style: normal !important;
  font-weight: 900 !important;
  display: inline-block;
  line-height: 1;
}

.lucrative-dashboard.light-theme {
  --bg-deep: #f5f1ea;
  --glass-bg: #ffffff;
  --glass-border: #d8d0c0;
  --neon-start: #2c2825;
  --neon-end: #4f4842;
  --neon-glow: rgba(20, 17, 15, 0.25);
  --text-main: #2c2825;
  --text-muted: #6b635c;
  background-color: var(--bg-deep);
  background-image: radial-gradient(circle at 50% 0%, rgba(20, 17, 15, 0.06), transparent 50%);
}

/* Glass container — light */
.lucrative-dashboard.light-theme .glass-container {
  background: #ffffff;
  border: 1px solid #d8d0c0;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.06);
  border-radius: 12px;
}

.lucrative-dashboard.light-theme .glass-container::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: linear-gradient(90deg, transparent, #2c2825, transparent);
  z-index: 20;
}

/* Header — light (Matches Data-Processing Card Header) */
.lucrative-dashboard.light-theme .dashboard-header {
  background-color: #2c2825;
  border-bottom: none;
  border-radius: 11px 11px 0 0;
  padding: 0 28px;
}

.lucrative-dashboard.light-theme .logo-box {
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.35);
  box-shadow: none;
}

.lucrative-dashboard.light-theme .logo-box i,
.lucrative-dashboard.light-theme .logo-box ion-icon {
  color: #ffffff;
}

.lucrative-dashboard.light-theme .brand-text h1 {
  color: #ffffff;
  font-weight: 700;
  letter-spacing: 0.5px;
}

.lucrative-dashboard.light-theme .brand-text small {
  color: rgba(255, 255, 255, 0.85);
  letter-spacing: 1.5px;
}

/* Buttons in Header — light */
.lucrative-dashboard.light-theme .btn-gradient.small {
  background: linear-gradient(135deg, #fc6b33 0%, #f25d22 100%);
  color: #ffffff;
  border: none;
  box-shadow: 0 4px 15px rgba(201, 87, 43, 0.35);
  letter-spacing: 0.8px;
  font-weight: 600;
  border-radius: 8px;
}

.lucrative-dashboard.light-theme .btn-gradient.small i {
  color: #ffffff !important;
  font-size: 0.88rem;
}

.lucrative-dashboard.light-theme .btn-gradient.small:hover {
  box-shadow: 0 8px 22px rgba(201, 87, 43, 0.45);
  transform: translateY(-1px);
}

/* Theme Toggle Button — light */
.lucrative-dashboard.light-theme .theme-toggle-btn {
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  font-weight: 600;
  letter-spacing: 0.8px;
}

.lucrative-dashboard.light-theme .theme-toggle-btn i {
  color: #ffd54f !important;
  font-size: 0.95rem;
}

.lucrative-dashboard.light-theme .theme-toggle-btn:hover {
  background: rgba(255, 255, 255, 0.25);
  border-color: #ffffff;
  color: #ffffff;
}

/* Content grid & Panels — light */
.lucrative-dashboard.light-theme .content-grid {
  background: #ffffff;
}

.lucrative-dashboard.light-theme .panel {
  background: #ffffff;
  border: none;
  padding: 0;
}

.lucrative-dashboard.light-theme .panel-header h2 {
  color: #2c2825;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.lucrative-dashboard.light-theme .panel-header p {
  color: #6b635c;
}

/* Labels — light */
.lucrative-dashboard.light-theme label,
.lucrative-dashboard.light-theme .col-label,
.lucrative-dashboard.light-theme .dropdown-label {
  color: #2c2825;
  font-size: 0.72rem;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  font-weight: 700;
}

.lucrative-dashboard.light-theme .optional-tag {
  color: #6b635c;
  font-weight: 400;
}

/* Inputs — light */
.lucrative-dashboard.light-theme select,
.lucrative-dashboard.light-theme textarea,
.lucrative-dashboard.light-theme .project-name-input,
.lucrative-dashboard.light-theme .description-textarea {
  background: #fbf9f5;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  border-radius: 8px;
  font-size: 0.88rem;
}

.lucrative-dashboard.light-theme .type-dropdown {
  background: #fbf9f5;
  border: 1px solid #c8c0b0;
  color: transparent !important;
  border-radius: 8px;
  font-size: 0.88rem;
}

.lucrative-dashboard.light-theme select:focus,
.lucrative-dashboard.light-theme textarea:focus,
.lucrative-dashboard.light-theme .project-name-input:focus,
.lucrative-dashboard.light-theme .description-textarea:focus,
.lucrative-dashboard.light-theme .type-dropdown:focus {
  border-color: #2c2825;
  box-shadow: 0 0 0 2px rgba(20, 17, 15, 0.15);
  background: #ffffff;
}

.lucrative-dashboard.light-theme select option,
.lucrative-dashboard.light-theme .type-dropdown option {
  background-color: #ffffff;
  color: #2c2825;
}

.lucrative-dashboard.light-theme .arrow {
  color: #2c2825;
}

.lucrative-dashboard.light-theme .project-name-input::placeholder,
.lucrative-dashboard.light-theme .description-textarea::placeholder {
  color: #8a8178;
  font-style: italic;
}

/* Hide ambient lights in light theme */
.lucrative-dashboard.light-theme .ambient-light {
  display: none !important;
}

/* OR Divider — light */
.lucrative-dashboard.light-theme .orb-divider .line {
  background: linear-gradient(to bottom, transparent, #d8d0c0, transparent);
}

.lucrative-dashboard.light-theme .orb-divider .orb {
  background: #f0ece4;
  border: 1px solid #c8c0b0;
  color: #2c2825;
  font-weight: 700;
  font-size: 0.75rem;
}

/* Dropzone — light */
.lucrative-dashboard.light-theme .cyber-dropzone {
  background: #fbf9f5;
  border-radius: 14px;
}

.lucrative-dashboard.light-theme .glow-border {
  border: 2px dashed #c8c0b0;
  border-radius: 14px;
}

.lucrative-dashboard.light-theme .cyber-dropzone:hover .glow-border,
.lucrative-dashboard.light-theme .cyber-dropzone.active .glow-border {
  border-color: #fc6b33;
  box-shadow: inset 0 0 20px rgba(252, 107, 51, 0.15);
  background: #fff4ec;
}

.lucrative-dashboard.light-theme .bg-icon {
  color: #fc6b33;
  opacity: 0.25;
  filter: blur(5px);
}

.lucrative-dashboard.light-theme .fg-icon {
  background: linear-gradient(135deg, #fc6b33 0%, #f25d22 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  color: #fc6b33;
}

.lucrative-dashboard.light-theme .primary-text {
  color: #2c2825;
  font-weight: 700;
}

.lucrative-dashboard.light-theme .primary-text i {
  color: #fc6b33;
  margin-right: 6px;
}

.lucrative-dashboard.light-theme .col-label i {
  color: #fc6b33;
}

.lucrative-dashboard.light-theme .secondary-text {
  color: #6b635c;
}

.lucrative-dashboard.light-theme .file-success .filename {
  color: #2c2825;
  font-weight: 700;
}

.lucrative-dashboard.light-theme .file-success .filesize {
  color: #6b635c;
}

.lucrative-dashboard.light-theme .file-success i,
.lucrative-dashboard.light-theme .file-success ion-icon {
  color: #10b981;
}

/* Problem type selector — light */
.lucrative-dashboard.light-theme .selected-display {
  color: #2c2825;
  font-weight: 600;
}

.lucrative-dashboard.light-theme .problem-type-selector::before {
  background: linear-gradient(135deg, rgba(20, 17, 15, 0.08), rgba(20, 17, 15, 0.04));
}

.lucrative-dashboard.light-theme .problem-type-selector::after {
  border-right-color: #2c2825;
  border-bottom-color: #2c2825;
}

/* Initialize button — light */
.lucrative-dashboard.light-theme .btn-gradient.large {
  background: linear-gradient(135deg, #fc6b33 0%, #f25d22 100%);
  color: #ffffff;
  border: none;
  box-shadow: 0 4px 15px rgba(201, 87, 43, 0.35);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1px;
  border-radius: 8px;
}

.lucrative-dashboard.light-theme .btn-gradient.large i {
  color: #ffffff !important;
  font-size: 1.1rem;
}

.lucrative-dashboard.light-theme .btn-gradient.large:hover {
  box-shadow: 0 8px 22px rgba(201, 87, 43, 0.45);
  transform: translateY(-1px);
}

/* Left panel info/selected cards — light */
.lucrative-dashboard.light-theme .project-info-card {
  background: #fbf9f5;
  border: 1px solid #d8d0c0;
  border-radius: 10px;
}

.lucrative-dashboard.light-theme .info-card-icon {
  color: #2c2825;
}

.lucrative-dashboard.light-theme .info-card-title {
  color: #2c2825;
  font-weight: 700;
}

.lucrative-dashboard.light-theme .info-card-desc {
  color: #6b635c;
}

.lucrative-dashboard.light-theme .selected-project-card {
  background: linear-gradient(135deg, rgba(20, 17, 15, 0.08), rgba(20, 17, 15, 0.04));
  border: 1px solid rgba(20, 17, 15, 0.25);
  border-radius: 10px;
}

.lucrative-dashboard.light-theme .sp-name {
  color: #2c2825;
  font-weight: 700;
}

.lucrative-dashboard.light-theme .sp-meta span {
  color: #6b635c;
}

.lucrative-dashboard.light-theme .sp-meta i,
.lucrative-dashboard.light-theme .sp-meta ion-icon {
  color: #2c2825;
}

/* Feature list — light */
.lucrative-dashboard.light-theme .left-features {
  border-top: 1px solid #d8d0c0;
}

.lucrative-dashboard.light-theme .feature-item {
  color: #6b635c;
}

.lucrative-dashboard.light-theme .feature-item i,
.lucrative-dashboard.light-theme .feature-item ion-icon {
  color: #2c2825;
}

/* Scrollbar in Light Theme */
.lucrative-dashboard.light-theme .content-grid::-webkit-scrollbar-track {
  background: #f0ece4;
}

.lucrative-dashboard.light-theme .content-grid::-webkit-scrollbar-thumb {
  background: #c8c0b0;
  border: 2px solid #f0ece4;
  border-radius: 4px;
}

.lucrative-dashboard.light-theme .content-grid::-webkit-scrollbar-thumb:hover {
  background: #2c2825;
}

/* ============================
   Variables & Reset (Dark Mode Base)
   ============================ */
.lucrative-dashboard {
  --bg-deep: #050505;
  --glass-bg: rgba(18, 18, 20, 0.7);
  --glass-border: rgba(255, 255, 255, 0.08);
  
  /* The "Eye-Catchy" Gradient Scheme using brand colors */
  --neon-start: #FF4F44;
  --neon-end: #FF3B30;
  --neon-glow: rgba(255, 59, 48, 0.4);
  
  --text-main: #ffffff;
  --text-muted: #8b8b95;
  
  font-family: 'Outfit', sans-serif;
  width: 100vw;
  height: 100vh; height: 100dvh;
  overflow: hidden;
  background-color: var(--bg-deep);
  color: var(--text-main);
  position: relative;
  display: flex;
  justify-content: center;
  align-items: center;
  transition: background-color 0.3s ease, color 0.3s ease;
}

/* ============================
   Ambient Background Animation (dark mode only)
   ============================ */
.ambient-light {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  z-index: 0;
  opacity: 0.4;
  animation: float 10s infinite alternate ease-in-out;
}

.light-1 {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, var(--neon-start), transparent);
  top: -100px;
  left: -100px;
}

.light-2 {
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, #4200ff, transparent);
  bottom: -150px;
  right: -150px;
  animation-delay: -5s;
}

@keyframes float {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(30px, 50px) scale(1.1); }
}

/* ============================
   Main Glass Container
   ============================ */
.glass-container {
  width: 100%;
  max-width: 1180px;
  height: 90vh;
  max-height: 720px;
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  z-index: 10;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
}

/* ============================
   Header
   ============================ */
.dashboard-header {
  height: 60px;
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 28px;
  border-bottom: 1px solid var(--glass-border);
}

.brand {
  display: flex;
  align-items: center;
  gap: 14px;
}

.logo-box {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, var(--neon-start), var(--neon-end));
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.35rem;
  box-shadow: 0 4px 18px var(--neon-glow);
}

.brand-text h1 {
  font-size: 1.45rem;
  font-weight: 800;
  line-height: 1;
  margin: 0;
  letter-spacing: -0.5px;
}

.brand-text .highlight { color: var(--neon-start); }
.brand-text small { color: var(--text-muted); font-size: 0.75rem; letter-spacing: 1.8px; text-transform: uppercase; }

.header-buttons {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* Theme Toggle Button (dark mode base) */
.theme-toggle-btn {
  background: transparent;
  border: 1px solid var(--glass-border);
  color: var(--text-muted);
  padding: 8px 16px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  transition: all 0.3s;
}

.theme-toggle-btn:hover {
  border-color: var(--neon-start);
  color: var(--text-main);
  background: rgba(255, 65, 108, 0.1);
}

/* ============================
   The Universal Button Style
   ============================ */
.btn-gradient {
  background: linear-gradient(135deg, var(--neon-start) 0%, var(--neon-end) 100%);
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 4px 15px var(--neon-glow);
  position: relative;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  z-index: 1;
}

/* Shine Effect */
.btn-gradient::before {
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

.btn-gradient:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px var(--neon-glow);
}

.btn-gradient:hover::before { left: 100%; }
.btn-gradient:active { transform: translateY(1px); }
.btn-gradient:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

/* Sizes */
.btn-gradient.small {
  padding: 8px 18px;
  font-size: 0.82rem;
  height: 38px;
}

.btn-gradient.large {
  width: 100%;
  padding: 0 24px;
  height: 50px;
  font-size: 1.02rem;
  font-weight: 700;
  border-radius: 11px;
  gap: 10px;
}

/* ============================
   Main Content Layout
   ============================ */
.content-grid {
  flex: 1;
  min-height: 0;
  display: flex;
  padding: 24px 30px;
  gap: 30px;
  box-sizing: border-box;
  overflow-y: auto;
}

.panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.panel.right-panel {
  flex: 1.15;
}

.panel-header { margin-bottom: 14px; }
.panel-header h2 { font-size: 1.35rem; font-weight: 700; margin: 0 0 4px 0; }
.panel-header p { color: var(--text-muted); margin: 0; font-size: 0.88rem; }

/* ============================
   Inputs
   ============================ */
.control-group { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
.control-group.grow { flex: 1; }

label, .col-label {
  font-size: 0.8rem;
  color: var(--neon-start);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.select-wrapper { position: relative; }

select, textarea {
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--glass-border);
  color: white;
  border-radius: 10px;
  padding: 12px 16px;
  font-family: inherit;
  font-size: 0.95rem;
  transition: 0.3s;
  outline: none;
  box-sizing: border-box;
}

select {
  height: 48px;
  padding-right: 40px;
  appearance: none;
  cursor: pointer;
}

select:focus, textarea:focus {
  border-color: var(--neon-start);
  background: rgba(0, 0, 0, 0.4);
  box-shadow: 0 0 15px rgba(255, 65, 108, 0.1);
}

textarea { resize: none; }
select option { background-color: #111; }

.arrow { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); pointer-events: none; }

/* Project name — single line input */
.project-name-input {
  width: 100%;
  height: 48px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--glass-border);
  color: white;
  border-radius: 10px;
  padding: 0 16px;
  font-family: inherit;
  font-size: 0.95rem;
  transition: 0.3s;
  outline: none;
  box-sizing: border-box;
}

.project-name-input:focus {
  border-color: var(--neon-start);
  background: rgba(0, 0, 0, 0.4);
  box-shadow: 0 0 15px rgba(255, 65, 108, 0.1);
}

.project-name-input::placeholder { color: var(--text-muted); }
.project-name-input:disabled { opacity: 0.5; cursor: not-allowed; }
.input-wrapper { position: relative; }

/* Side-by-side dropzone and description */
.upload-description-row {
  display: flex;
  gap: 16px;
  flex: 1;
  min-height: 220px;
  margin-bottom: 16px;
}

.upload-col,
.desc-col {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
  height: 100%;
}

.optional-tag {
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  font-size: 0.72rem;
  opacity: 0.6;
}

.description-textarea {
  flex: 1;
  height: 100%;
  min-height: 190px;
  background: rgba(0, 0, 0, 0.2);
  border: 1px solid var(--glass-border);
  color: white;
  border-radius: 12px;
  padding: 16px;
  font-family: inherit;
  font-size: 0.95rem;
  line-height: 1.5;
  transition: 0.3s;
  outline: none;
  resize: none;
  box-sizing: border-box;
}

.description-textarea:focus {
  border-color: var(--neon-start);
  background: rgba(0, 0, 0, 0.4);
  box-shadow: 0 0 15px rgba(255, 65, 108, 0.1);
}

.description-textarea::placeholder { color: var(--text-muted); }
.description-textarea:disabled { opacity: 0.5; cursor: not-allowed; }

/* ============================
   Divider
   ============================ */
.orb-divider {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.orb-divider .line {
  width: 1px;
  flex: 1;
  background: linear-gradient(to bottom, transparent, var(--glass-border), transparent);
}

.orb-divider .orb {
  background: rgba(255, 255, 255, 0.05);
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid var(--glass-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.78rem;
  font-weight: 800;
  color: var(--text-muted);
}

/* ============================
   Upload Zone (Right Panel)
   ============================ */
.cyber-dropzone {
  flex: 1;
  height: 100%;
  position: relative;
  background: radial-gradient(circle at center, rgba(255, 65, 108, 0.04) 0%, transparent 70%);
  border-radius: 14px;
  cursor: pointer;
  overflow: hidden;
  transition: 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  box-sizing: border-box;
}

/* Animated Border */
.glow-border {
  position: absolute;
  inset: 0;
  border: 2px dashed var(--glass-border);
  border-radius: 14px;
  transition: 0.3s;
}

.cyber-dropzone:hover .glow-border, .cyber-dropzone.active .glow-border {
  border-color: var(--neon-start);
  box-shadow: inset 0 0 20px rgba(255, 65, 108, 0.12);
}

.drop-content {
  position: relative;
  z-index: 2;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.icon-stack {
  position: relative;
  height: 62px;
  width: 62px;
  margin: 0 auto 12px auto;
  display: flex;
  align-items: center;
  justify-content: center;
}

.bg-icon {
  font-size: 3.8rem;
  color: var(--neon-start);
  opacity: 0.22;
  position: absolute;
  filter: blur(5px);
}

.fg-icon {
  font-size: 3.8rem;
  background: linear-gradient(135deg, #fff, var(--text-muted));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  position: absolute;
}

.text-stack { display: flex; flex-direction: column; gap: 4px; }
.primary-text { font-size: 1.15rem; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 6px; }
.secondary-text { font-size: 0.85rem; color: var(--text-muted); }

.file-success {
  animation: popIn 0.4s ease;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.file-success i { font-size: 2.8rem; color: #10b981; margin-bottom: 8px; }
.file-success .filename { font-size: 1.1rem; font-weight: 700; color: white; }
.file-success .filesize { color: var(--text-muted); font-size: 0.85rem; }

@keyframes popIn {
  0% { opacity: 0; transform: scale(0.9); }
  100% { opacity: 1; transform: scale(1); }
}

#file-input { display: none; }

/* ============================
   Action Footer
   ============================ */
.action-area {
  display: flex;
  gap: 16px;
  align-items: flex-end;
  margin-top: auto;
}

.info-tag {
  background: rgba(255,255,255,0.05);
  padding: 0 16px;
  height: 50px;
  border-radius: 11px;
  border: 1px solid var(--glass-border);
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--text-muted);
  font-size: 0.88rem;
  white-space: nowrap;
}

.info-tag i, .info-tag ion-icon { color: var(--neon-start); font-size: 1.15rem; }

/* ============================
   Problem Type Selector
   ============================ */
.problem-type-selector {
  position: relative;
  min-width: 240px;
  flex: 0.85;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.dropdown-label {
  font-size: 0.8rem;
  color: var(--neon-start);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  line-height: 1;
}

.selected-display {
  position: absolute;
  bottom: 0;
  left: 16px;
  right: 38px;
  height: 50px;
  display: flex;
  align-items: center;
  font-size: 0.95rem;
  font-weight: 500;
  color: white;
  pointer-events: none;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  z-index: 3;
}

.problem-type-selector::before {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 50px;
  background: linear-gradient(135deg, rgba(255, 65, 108, 0.1), rgba(255, 75, 43, 0.05));
  border-radius: 11px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
  z-index: 0;
}

.problem-type-selector:hover::before,
.problem-type-selector .type-dropdown:focus ~ ::before {
  opacity: 1;
}

.type-dropdown {
  width: 100%;
  height: 50px;
  background: rgba(0, 0, 0, 0.3);
  border: 1px solid var(--glass-border);
  color: transparent !important;
  border-radius: 11px;
  padding: 0 38px 0 16px;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 500;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  z-index: 2;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  outline: none;
  box-sizing: border-box;
}

.type-dropdown:hover {
  border-color: var(--neon-start);
  background: rgba(0, 0, 0, 0.4);
  box-shadow: 0 0 15px rgba(255, 65, 108, 0.15);
}

.type-dropdown:focus {
  border-color: var(--neon-start);
  background: rgba(0, 0, 0, 0.5);
  box-shadow: 0 0 20px rgba(255, 65, 108, 0.2);
}

.type-dropdown option {
  background-color: #1a1a1a;
  color: white;
  padding: 10px;
  font-weight: 500;
}

.type-dropdown option:hover {
  background-color: rgba(255, 65, 108, 0.2);
}

/* Custom dropdown arrow */
.problem-type-selector::after {
  content: '';
  position: absolute;
  right: 16px;
  bottom: 22px;
  width: 6px;
  height: 6px;
  border-right: 2px solid var(--neon-start);
  border-bottom: 2px solid var(--neon-start);
  transform: rotate(45deg);
  pointer-events: none;
  z-index: 3;
  opacity: 0.7;
  transition: opacity 0.3s ease;
}

.type-dropdown:hover ~ ::after,
.type-dropdown:focus ~ ::after {
  opacity: 1;
}

/* ============================
   Left Panel Info / Selected Cards
   ============================ */
.project-info-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: rgba(255,255,255,0.03);
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  padding: 18px 20px;
  margin-bottom: 14px;
  transition: 0.3s;
  flex: 1;
}

.info-card-icon {
  font-size: 1.8rem;
  color: var(--neon-start);
  opacity: 0.8;
  flex-shrink: 0;
  margin-top: 2px;
}

.info-card-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.info-card-title {
  font-size: 1rem;
  font-weight: 700;
  color: var(--text-main);
}

.info-card-desc {
  font-size: 0.85rem;
  color: var(--text-muted);
  line-height: 1.5;
}

/* Selected project card */
.selected-project-card {
  background: linear-gradient(135deg, rgba(255,65,108,0.08), rgba(255,75,43,0.04));
  border: 1px solid rgba(255,65,108,0.25);
  border-radius: 12px;
  padding: 20px 22px;
  margin-bottom: 14px;
  animation: popIn 0.35s ease;
  flex: 1;
}

.sp-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.sp-check {
  color: #10b981;
  font-size: 1.15rem;
}

.sp-label {
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  color: #10b981;
}

.sp-name {
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--text-main);
  margin-bottom: 8px;
}

.sp-meta {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}

.sp-meta span {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.sp-meta i, .sp-meta ion-icon {
  font-size: 0.92rem;
  color: var(--neon-start);
}

/* Dataset version box within selected project card */
.dataset-version-box {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px dashed rgba(255, 65, 108, 0.25);
}
.lucrative-dashboard.light-theme .dataset-version-box {
  border-top-color: rgba(20, 17, 15, 0.25);
}

.dv-title {
  font-size: 0.8rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--text-muted);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.lucrative-dashboard.light-theme .dv-title {
  color: #2c2825;
}

.dv-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.dv-option {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: all 0.2s ease;
}
.dv-option:hover {
  border-color: rgba(255, 65, 108, 0.4);
  background: rgba(255, 65, 108, 0.05);
}
.dv-option.active {
  border-color: #ff5252;
  background: rgba(255, 82, 82, 0.12);
}
.lucrative-dashboard.light-theme .dv-option {
  background: #faf7f1;
  border-color: #e2ddd4;
}
.lucrative-dashboard.light-theme .dv-option:hover {
  border-color: #4f4842;
  background: #f3ede3;
}
.lucrative-dashboard.light-theme .dv-option.active {
  border-color: #2c2825;
  background: rgba(20, 17, 15, 0.08);
}

.dv-option input[type="radio"] {
  display: none;
}

.dv-radio-custom {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid #71717a;
  margin-top: 2px;
  flex-shrink: 0;
  position: relative;
  transition: all 0.2s ease;
}
.dv-option.active .dv-radio-custom {
  border-color: #ff5252;
}
.dv-option.active .dv-radio-custom::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #ff5252;
}
.lucrative-dashboard.light-theme .dv-option.active .dv-radio-custom {
  border-color: #2c2825;
}
.lucrative-dashboard.light-theme .dv-option.active .dv-radio-custom::after {
  background: #2c2825;
}

.dv-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.dv-opt-title {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--text-main);
}
.dv-opt-sub {
  font-size: 0.75rem;
  color: var(--text-muted);
}

/* Feature list */
.left-features {
  margin-top: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid var(--glass-border);
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.82rem;
  color: var(--text-muted);
}

.feature-item i, .feature-item ion-icon {
  font-size: 0.92rem;
  color: var(--neon-start);
  opacity: 0.75;
  flex-shrink: 0;
}

/* File type tag inside dropzone */
.file-types-tag {
  display: inline-block;
  margin-top: 6px;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 1.2px;
  color: var(--neon-start);
  opacity: 0.7;
  text-transform: uppercase;
}

/* ============================
   Responsive
   ============================ */
@media (max-width: 1024px) {
  .content-grid { flex-direction: column; overflow-y: auto; padding: 20px; }
  .orb-divider { flex-direction: row; width: 100%; height: 40px; }
  .orb-divider .line { width: auto; height: 1px; }
  .dashboard-header { padding: 0 20px; }
  .header-buttons .btn-gradient span { display: none; }
  .upload-description-row { flex-direction: column; }
}
</style>