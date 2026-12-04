<template>
  <div class="lucrative-dashboard" :class="{ 'light-theme': !isDarkTheme }">
    <div class="ambient-light light-1" v-if="isDarkTheme"></div>
    <div class="ambient-light light-2" v-if="isDarkTheme"></div>

    <div class="glass-container">
      <header class="dashboard-header">
        <div class="brand">
          <div class="logo-box">
            <i class="fa-solid fa-eye"></i>
          </div>
          <div class="brand-text">
            <h1>AKI <span class="highlight">VISION</span></h1>
            <small>Explore CNNs • Image Pipeline</small>
          </div>
        </div>

        <div class="header-buttons">
          <button class="btn-gradient small" @click="$router.push('/')" title="Back to Home Page">
            <i class="fa-solid fa-arrow-left"></i>
            <span>Go Back</span>
          </button>
          <button class="theme-toggle-btn" @click="toggleTheme" :title="isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'">
            <i :class="isDarkTheme ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i>
            <span>{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>
          <button class="btn-gradient small" @click="downloadSampleZip" :disabled="isLoading" title="Download a sample labeled .zip archive">
            <i class="fa-solid fa-file-zipper"></i>
            <span>Sample ZIP</span>
          </button>
        </div>
      </header>

      <main class="content-grid">
        <!-- LEFT PANEL: Existing Projects & Sample Presets -->
        <section class="panel left-panel">
          <div class="panel-header">
            <h2>Select Existing Project or Sample</h2>
          </div>

          <div class="control-group">
            <label>Saved Image Projects</label>
            <div class="select-wrapper">
              <select v-model="selectedProject" @change="onSelectProjectChange">
                <option value="">-- Select Saved Image Project --</option>
                <option v-for="p in projects" :key="p.id" :value="p.id">
                  {{ p.project_name }} ({{ (p.modified_images || p.raw_images || []).length }} imgs)
                </option>
              </select>
              <i class="fa-solid fa-chevron-down arrow"></i>
            </div>
          </div>

          <!-- Sample Quick-Start Presets when no saved project selected -->
          <div v-if="!selectedProject" class="sample-presets-box">
            <label class="preset-section-label">
              <i class="fa-solid fa-wand-magic-sparkles"></i> Quick-Start Vision Presets (Instant Load)
            </label>
            <div
              v-for="preset in samplePresets"
              :key="preset.id"
              class="project-info-card preset-card"
              :class="{ active: selectedSamplePreset === preset.id }"
              @click="selectSamplePreset(preset.id)"
            >
              <div class="info-card-icon">
                <i class="fa-solid fa-images"></i>
              </div>
              <div class="info-card-text">
                <span class="info-card-title">{{ preset.name }}</span>
                <span class="info-card-desc">{{ preset.description }} ({{ preset.classes.join(', ') }})</span>
              </div>
              <i v-if="selectedSamplePreset === preset.id" class="fa-solid fa-circle-check preset-check"></i>
            </div>
          </div>

          <!-- Selected Existing Project Card -->
          <div class="selected-project-card" v-if="selectedProject && activeSavedProject">
            <div class="sp-header">
              <i class="fa-solid fa-circle-check sp-check"></i>
              <span class="sp-label">Project Selected</span>
            </div>
            <div class="sp-name">{{ activeSavedProject.project_name }}</div>
            <div class="sp-meta">
              <span><i class="fa-solid fa-images"></i> {{ (activeSavedProject.modified_images || activeSavedProject.raw_images || []).length }} Images</span>
              <span><i class="fa-solid fa-brain"></i> {{ Object.keys(activeSavedProject.runs || {}).length }} CNN Runs</span>
            </div>

            <div class="dataset-version-box">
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
                    <span class="dv-opt-sub">Retains saved cleaning &amp; image transforms</span>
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
                    <span class="dv-opt-sub">Original extracted ZIP images (resets steps)</span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </section>

        <!-- OR Divider -->
        <div class="orb-divider">
          <div class="line"></div>
          <div class="orb">OR</div>
          <div class="line"></div>
        </div>

        <!-- RIGHT PANEL: Upload New Image ZIP -->
        <section class="panel right-panel">
          <div class="panel-header">
            <h2>Upload Image Dataset (.zip)</h2>
          </div>

          <div class="control-group">
            <label>Project Name</label>
            <div class="input-wrapper">
              <input
                type="text"
                v-model="projectName"
                placeholder="e.g., Lung_XRay_Classifier"
                class="project-name-input"
                :disabled="!!selectedProject"
              />
            </div>
          </div>

          <div class="upload-description-row">
            <div class="upload-col">
              <label class="col-label"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Image ZIP</label>
              <label
                class="cyber-dropzone"
                :class="{ active: uploadedZipFile }"
                for="image-zip-input"
                @dragover.prevent
                @drop.prevent="handleFileDrop"
              >
                <div class="glow-border"></div>
                <div class="drop-content">
                  <div class="icon-stack">
                    <i class="fa-solid fa-file-zipper bg-icon"></i>
                    <i class="fa-solid fa-file-zipper fg-icon"></i>
                  </div>

                  <div v-if="!uploadedZipFile" class="text-stack">
                    <span class="primary-text"><i class="fa-solid fa-cloud-arrow-up"></i> Drag &amp; Drop .ZIP</span>
                    <span class="secondary-text">Folders per class (e.g., classA/img.jpg)</span>
                  </div>

                  <div v-else class="file-success">
                    <i class="fa-solid fa-file-zipper"></i>
                    <span class="filename">{{ uploadedZipFile.name }}</span>
                    <span class="filesize">{{ (uploadedZipFile.size / (1024 * 1024)).toFixed(2) }} MB • Ready</span>
                  </div>
                </div>
              </label>
            </div>

            <div class="desc-col">
              <label class="col-label"><i class="fa-solid fa-pen-to-square"></i> Description <span class="optional-tag">(Optional)</span></label>
              <textarea
                v-model="projectDescription"
                placeholder="Describe classes, imaging modality (MRI, X-Ray, RGB), or CNN goals..."
                class="description-textarea"
                :disabled="!!selectedProject"
              ></textarea>
            </div>
          </div>

          <input
            type="file"
            id="image-zip-input"
            accept=".zip,application/zip"
            @change="handleFileSelect"
            ref="fileInput"
            style="display: none;"
          />

          <div class="action-area">
            <div class="problem-type-selector">
              <div class="dropdown-label">Vision Task</div>
              <select v-model="selectedTask" class="type-dropdown" :disabled="!!selectedProject">
                <option value="Image Classification">Image Classification (Multi-Class)</option>
                <option value="Binary Diagnosis">Binary Classification (CNN)</option>
                <option value="Fine-Grained Vision">Fine-Grained Vision Recognition</option>
              </select>
              <div class="selected-display">{{ selectedTask }}</div>
            </div>

            <button class="btn-gradient large" @click="submitProject" :disabled="isLoading">
              <span>{{ isLoading ? statusMessage : 'Initialize CNN Pipeline' }}</span>
              <i class="fa-solid fa-rocket"></i>
            </button>
          </div>
        </section>
      </main>
    </div>
  </div>
</template>

<script>
import {
  imagePipelineState,
  initImagePipelineStore,
  createImageProject,
  setActiveImageProject,
  switchImageDatasetVersion
} from '../store/imagePipelineStore.js'
import { parseImageZipFile } from '../utils/zipReader.js'
import { SAMPLE_DATASET_PRESETS, generateSampleDatasetImages, buildSampleZipBlob } from '../utils/sampleDatasets.js'

export default {
  name: 'ImageUploadView',
  data() {
    return {
      isDarkTheme: true,
      selectedProject: '',
      selectedDatasetVersion: 'modified',
      selectedSamplePreset: '',
      uploadedZipFile: null,
      projectName: '',
      projectDescription: '',
      selectedTask: 'Image Classification',
      isLoading: false,
      statusMessage: '',
      samplePresets: SAMPLE_DATASET_PRESETS
    }
  },
  computed: {
    projects() {
      return imagePipelineState.projects
    },
    activeSavedProject() {
      return this.projects.find(p => p.id === this.selectedProject) || null
    }
  },
  async mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) this.isDarkTheme = saved === 'dark'
    await initImagePipelineStore()
  },
  methods: {
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light')
    },
    onSelectProjectChange() {
      this.uploadedZipFile = null
      this.selectedSamplePreset = ''
      if (this.$refs.fileInput) this.$refs.fileInput.value = ''
      if (this.activeSavedProject) {
        this.projectName = this.activeSavedProject.project_name
        this.projectDescription = this.activeSavedProject.description || ''
        this.selectedDatasetVersion = this.activeSavedProject.active_dataset || 'modified'
      } else {
        this.projectName = ''
        this.projectDescription = ''
      }
    },
    selectSamplePreset(presetId) {
      this.selectedProject = ''
      this.uploadedZipFile = null
      this.selectedSamplePreset = this.selectedSamplePreset === presetId ? '' : presetId
      const preset = this.samplePresets.find(p => p.id === this.selectedSamplePreset)
      if (preset) {
        this.projectName = preset.name
        this.projectDescription = preset.description
      }
    },
    handleFileSelect(e) {
      const file = e.target.files?.[0]
      if (file) {
        this.uploadedZipFile = file
        this.selectedProject = ''
        this.selectedSamplePreset = ''
        if (!this.projectName.trim()) {
          this.projectName = file.name.replace(/\.zip$/i, '')
        }
      }
    },
    handleFileDrop(e) {
      const file = e.dataTransfer?.files?.[0]
      if (file) {
        if (!file.name.toLowerCase().endsWith('.zip')) {
          alert('Please upload a .zip archive containing image class folders.')
          return
        }
        this.uploadedZipFile = file
        this.selectedProject = ''
        this.selectedSamplePreset = ''
        if (!this.projectName.trim()) {
          this.projectName = file.name.replace(/\.zip$/i, '')
        }
      }
    },
    async downloadSampleZip() {
      this.isLoading = true
      this.statusMessage = 'Packaging sample ZIP...'
      try {
        const { filename, blob } = await buildSampleZipBlob('chest_xray')
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      } catch (err) {
        alert('Failed to build sample ZIP: ' + err.message)
      } finally {
        this.isLoading = false
        this.statusMessage = ''
      }
    },
    async submitProject() {
      if (!this.selectedProject && !this.uploadedZipFile && !this.selectedSamplePreset) {
        alert('Action Required: Upload a .zip image dataset, select a Quick-Start sample preset, or pick an existing project.')
        return
      }

      this.isLoading = true
      try {
        if (this.selectedProject) {
          setActiveImageProject(this.selectedProject)
          this.statusMessage = `Loading ${this.selectedDatasetVersion} image dataset...`
          await switchImageDatasetVersion(this.selectedDatasetVersion)
        } else if (this.uploadedZipFile) {
          const name = this.projectName.trim() || this.uploadedZipFile.name.replace(/\.zip$/i, '')
          this.statusMessage = 'Extracting ZIP images (0%)...'
          const { images } = await parseImageZipFile(this.uploadedZipFile, (pct) => {
            this.statusMessage = `Extracting & analyzing images (${pct}%)...`
          })
          await createImageProject({
            project_name: name,
            description: this.projectDescription,
            problem_type: this.selectedTask,
            images
          })
        } else if (this.selectedSamplePreset) {
          this.statusMessage = 'Generating sample dataset (0%)...'
          const { preset, images } = await generateSampleDatasetImages(this.selectedSamplePreset, (pct) => {
            this.statusMessage = `Generating ${pct}%...`
          })
          await createImageProject({
            project_name: this.projectName.trim() || preset.name,
            description: this.projectDescription || preset.description,
            problem_type: this.selectedTask,
            images
          })
        }

        this.statusMessage = 'Ready! Opening preview...'
        setTimeout(() => {
          this.$router.push('/image-pipeline/preview')
        }, 250)
      } catch (err) {
        alert('ZIP Processing Error: ' + (err.message || err))
      } finally {
        this.isLoading = false
      }
    }
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap');

.lucrative-dashboard {
  --bg-deep: #050505;
  --glass-bg: rgba(18, 18, 20, 0.72);
  --glass-border: rgba(255, 255, 255, 0.08);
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
}

.ambient-light { position: absolute; border-radius: 50%; filter: blur(80px); z-index: 0; opacity: 0.4; }
.light-1 { width: 500px; height: 500px; background: radial-gradient(circle, var(--neon-start), transparent); top: -100px; left: -100px; }
.light-2 { width: 600px; height: 600px; background: radial-gradient(circle, #4200ff, transparent); bottom: -150px; right: -150px; }

.glass-container {
  width: 96%;
  max-width: 1180px;
  height: 90vh;
  max-height: 740px;
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
  display: flex;
  flex-direction: column;
  z-index: 10;
  overflow: hidden;
}

.dashboard-header {
  height: 62px;
  flex-shrink: 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 28px;
  border-bottom: 1px solid var(--glass-border);
}

.brand { display: flex; align-items: center; gap: 14px; }
.logo-box {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, var(--neon-start), var(--neon-end));
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  color: #fff;
  box-shadow: 0 4px 18px var(--neon-glow);
}

.brand-text h1 { font-size: 1.35rem; font-weight: 800; line-height: 1; margin: 0; }
.brand-text .highlight { color: var(--neon-start); }
.brand-text small { color: var(--text-muted); font-size: 0.72rem; letter-spacing: 1.6px; text-transform: uppercase; }

.header-buttons { display: flex; align-items: center; gap: 10px; }

.theme-toggle-btn {
  background: transparent;
  border: 1px solid var(--glass-border);
  color: var(--text-muted);
  padding: 8px 14px;
  border-radius: 10px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
}

.theme-toggle-btn:hover { border-color: var(--neon-start); color: var(--text-main); }

.btn-gradient {
  background: linear-gradient(135deg, var(--neon-start), var(--neon-end));
  color: white;
  border: none;
  border-radius: 10px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.7px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  box-shadow: 0 4px 15px var(--neon-glow);
  transition: transform 0.2s, box-shadow 0.2s;
}

.btn-gradient:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 8px 20px var(--neon-glow); }
.btn-gradient:disabled { opacity: 0.6; cursor: not-allowed; }
.btn-gradient.small { padding: 8px 16px; font-size: 0.78rem; height: 38px; }
.btn-gradient.large { width: 100%; height: 48px; font-size: 0.96rem; font-weight: 700; border-radius: 11px; }

.content-grid {
  flex: 1;
  min-height: 0;
  display: flex;
  padding: 22px 28px;
  gap: 26px;
  overflow-y: auto;
}

.panel { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.panel.right-panel { flex: 1.15; }
.panel-header { margin-bottom: 14px; }
.panel-header h2 { font-size: 1.25rem; font-weight: 700; margin: 0; }

.control-group { margin-bottom: 14px; display: flex; flex-direction: column; gap: 6px; }
label, .col-label, .dropdown-label, .preset-section-label {
  font-size: 0.76rem;
  color: var(--neon-start);
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.select-wrapper { position: relative; }
select, textarea, .project-name-input {
  width: 100%;
  background: rgba(0, 0, 0, 0.25);
  border: 1px solid var(--glass-border);
  color: white;
  border-radius: 10px;
  padding: 11px 14px;
  font-family: inherit;
  font-size: 0.9rem;
  outline: none;
  box-sizing: border-box;
}

select { height: 44px; padding-right: 36px; appearance: none; cursor: pointer; }
select option { background: #141414; color: #fff; }
.arrow { position: absolute; right: 14px; top: 50%; transform: translateY(-50%); pointer-events: none; }

.sample-presets-box { display: flex; flex-direction: column; gap: 9px; overflow-y: auto; }
.project-info-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid var(--glass-border);
  border-radius: 11px;
  cursor: pointer;
  transition: all 0.2s;
}
.project-info-card:hover { border-color: rgba(255, 79, 68, 0.5); background: rgba(255, 79, 68, 0.06); }
.project-info-card.active { border-color: #10b981; background: rgba(16, 185, 129, 0.1); }
.info-card-icon { font-size: 1.25rem; color: var(--neon-start); width: 32px; text-align: center; }
.info-card-text { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.info-card-title { font-weight: 700; font-size: 0.88rem; }
.info-card-desc { font-size: 0.76rem; color: var(--text-muted); line-height: 1.35; }
.preset-check { color: #10b981; font-size: 1.1rem; }

.selected-project-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 79, 68, 0.3);
  border-radius: 12px;
  padding: 16px;
}
.sp-header { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.sp-check { color: #10b981; }
.sp-label { font-size: 0.75rem; text-transform: uppercase; font-weight: 700; color: #10b981; }
.sp-name { font-size: 1.1rem; font-weight: 700; margin-bottom: 8px; }
.sp-meta { display: flex; gap: 16px; font-size: 0.8rem; color: var(--text-muted); margin-bottom: 14px; }

.dataset-version-box { border-top: 1px solid var(--glass-border); padding-top: 12px; }
.dv-title { font-size: 0.78rem; font-weight: 700; margin-bottom: 8px; }
.dv-options { display: flex; flex-direction: column; gap: 8px; }
.dv-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 8px;
  border: 1px solid var(--glass-border);
  cursor: pointer;
  text-transform: none;
  color: inherit;
}
.dv-option.active { border-color: var(--neon-start); background: rgba(255, 79, 68, 0.08); }
.dv-text { display: flex; flex-direction: column; }
.dv-opt-title { font-size: 0.84rem; font-weight: 700; }
.dv-opt-sub { font-size: 0.72rem; color: var(--text-muted); font-weight: 400; }

.orb-divider { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; }
.orb-divider .line { width: 1px; flex: 1; background: linear-gradient(to bottom, transparent, var(--glass-border), transparent); }
.orb-divider .orb {
  background: rgba(255, 255, 255, 0.05);
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--glass-border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--text-muted);
}

.upload-description-row { display: flex; gap: 14px; flex: 1; min-height: 190px; margin-bottom: 14px; }
.upload-col, .desc-col { flex: 1; display: flex; flex-direction: column; gap: 6px; }
.optional-tag { font-weight: 400; text-transform: none; font-size: 0.7rem; opacity: 0.65; }
.description-textarea { flex: 1; resize: none; }

.cyber-dropzone {
  flex: 1;
  position: relative;
  border-radius: 14px;
  background: rgba(0, 0, 0, 0.28);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px;
  text-align: center;
  text-transform: none;
}

.glow-border {
  position: absolute;
  inset: 0;
  border: 2px dashed rgba(255, 255, 255, 0.16);
  border-radius: 14px;
  transition: all 0.3s;
}
.cyber-dropzone:hover .glow-border,
.cyber-dropzone.active .glow-border {
  border-color: var(--neon-start);
  box-shadow: inset 0 0 24px rgba(255, 59, 48, 0.15);
}

.drop-content { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.icon-stack { position: relative; font-size: 2.4rem; }
.bg-icon { color: var(--neon-start); opacity: 0.25; filter: blur(4px); }
.fg-icon { position: absolute; left: 0; top: 0; color: var(--neon-start); }
.text-stack { display: flex; flex-direction: column; gap: 4px; }
.primary-text { font-size: 0.92rem; font-weight: 700; color: #fff; }
.secondary-text { font-size: 0.76rem; color: var(--text-muted); }

.file-success { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.file-success i { font-size: 2rem; color: #10b981; }
.file-success .filename { font-weight: 700; font-size: 0.88rem; color: #10b981; word-break: break-all; }
.file-success .filesize { font-size: 0.74rem; color: var(--text-muted); }

.action-area { display: flex; flex-direction: column; gap: 10px; }
.problem-type-selector { position: relative; }
.type-dropdown { color: transparent !important; background: rgba(0, 0, 0, 0.25); }
.selected-display {
  position: absolute;
  left: 14px;
  bottom: 12px;
  pointer-events: none;
  font-size: 0.88rem;
  font-weight: 600;
}

/* Light Theme — Academic Journal */
.lucrative-dashboard.light-theme,
.lucrative-dashboard.light-theme *:not(i):not([class*="fa-"]) {
  font-family: 'Georgia', 'Times New Roman', serif !important;
}

.lucrative-dashboard.light-theme {
  --bg-deep: #f5f1ea;
  --glass-bg: #ffffff;
  --glass-border: #d8d0c0;
  --neon-start: #2c2825;
  --neon-end: #4f4842;
  --text-main: #2c2825;
  --text-muted: #6b635c;
}

.lucrative-dashboard.light-theme .glass-container { background: #fff; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.08); }
.lucrative-dashboard.light-theme .dashboard-header { background: #2c2825; border-bottom: none; }
.lucrative-dashboard.light-theme .brand-text h1,
.lucrative-dashboard.light-theme .brand-text small,
.lucrative-dashboard.light-theme .brand-text .highlight { color: #ffffff; }
.lucrative-dashboard.light-theme .logo-box { background: rgba(255, 255, 255, 0.18); box-shadow: none; }
.lucrative-dashboard.light-theme .theme-toggle-btn { color: #fff; border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.12); }
.lucrative-dashboard.light-theme .panel-header h2 { color: #2c2825; }
.lucrative-dashboard.light-theme select,
.lucrative-dashboard.light-theme textarea,
.lucrative-dashboard.light-theme .project-name-input { background: #fbf9f5; border-color: #c8c0b0; color: #2c2825; }
.lucrative-dashboard.light-theme select option { background: #fff; color: #2c2825; }
.lucrative-dashboard.light-theme .project-info-card { background: #fbf9f5; border-color: #d8d0c0; }
.lucrative-dashboard.light-theme .cyber-dropzone { background: #fbf9f5; }
.lucrative-dashboard.light-theme .glow-border { border-color: #c8c0b0; }
.lucrative-dashboard.light-theme .primary-text { color: #2c2825; }
.lucrative-dashboard.light-theme .btn-gradient { background: linear-gradient(135deg, #fc6b33, #f25d22); }
.lucrative-dashboard.light-theme .selected-project-card { background: rgba(20, 17, 15, 0.06); border-color: rgba(20, 17, 15, 0.25); }

@media (max-width: 900px) {
  .content-grid { flex-direction: column; }
  .orb-divider { flex-direction: row; }
  .orb-divider .line { height: 1px; width: auto; }
}
</style>
