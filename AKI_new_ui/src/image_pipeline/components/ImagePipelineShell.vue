<template>
  <div
    class="img-pipeline-root"
    :class="{ 'desktop-collapsed': isCollapsed, 'light-theme': !isDarkTheme }"
  >
    <!-- Processing Overlay -->
    <transition name="fade">
      <div v-if="isLoading" class="processing-overlay">
        <div class="processing-card">
          <div class="orbit-spinner">
            <div class="orbit orbit-1"></div>
            <div class="orbit orbit-2"></div>
            <div class="orbit orbit-3"></div>
            <div class="core"></div>
          </div>
          <div class="processing-label">{{ loadingText || 'Processing image pipeline...' }}</div>
          <div class="processing-dots"><span></span><span></span><span></span></div>
        </div>
      </div>
    </transition>

    <!-- Floating Notification Toast -->
    <transition name="fade">
      <div v-if="toastMessage" class="floating-toast">
        <i class="fa-solid fa-circle-check"></i>
        <span>{{ toastMessage }}</span>
      </div>
    </transition>

    <!-- Mobile Backdrop -->
    <div
      class="mobile-overlay"
      :class="{ active: showMobileSidebar }"
      @click="showMobileSidebar = false"
    ></div>

    <!-- Collapsible Sidebar -->
    <nav class="sidebar" :class="{ 'mobile-open': showMobileSidebar }">
      <div class="logo-container">
        <i :class="['fa-solid', brandIcon]" style="font-size: 1.3rem; color: var(--aki-primary);"></i>
        <span class="logo-text hide-on-collapse">{{ brandTitle }}</span>
        <button class="mobile-close-btn" @click="showMobileSidebar = false">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <div class="tools-wrapper">
        <slot name="sidebar-tools"></slot>
      </div>

      <div class="sidebar-footer">
        <slot name="sidebar-footer"></slot>
      </div>
    </nav>

    <!-- Main View -->
    <main class="main-view">
      <header class="top-header">
        <div class="header-left">
          <button class="menu-toggle" @click="toggleSidebar" title="Toggle Sidebar">
            <span class="hamburger-line"></span>
            <span class="hamburger-line"></span>
            <span class="hamburger-line"></span>
          </button>
        </div>

        <div class="header-center">
          <div class="pipeline-scroll">
            <div class="pipeline">
              <div
                v-for="step in pipelineSteps"
                :key="step.key"
                class="step"
                :class="{
                  active: activeStep === step.key,
                  completed: stepOrder(step.key) < stepOrder(activeStep)
                }"
                @click="$router.push(step.route)"
                :title="'Go to ' + step.label"
              >
                {{ step.label }}
              </div>
            </div>
          </div>
        </div>

        <div class="header-right">
          <button
            v-if="showAutoPreprocess"
            class="auto-preprocess-btn"
            @click="$emit('open-auto-preprocess')"
            title="One-Click Automatic Image Preprocessing"
          >
            <i class="fa-solid fa-wand-magic-sparkles"></i>
            <span class="desktop-text">Auto Preprocess</span>
          </button>

          <button
            class="theme-toggle-btn"
            @click="toggleTheme"
            :title="isDarkTheme ? 'Switch to Light Theme' : 'Switch to Dark Theme'"
          >
            <i :class="isDarkTheme ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i>
            <span class="desktop-text">{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>

          <button class="top-nav-btn" @click="$router.push('/')" title="Back to Home">
            <i class="fa-solid fa-house"></i>
            <span class="desktop-text">Home</span>
          </button>

          <button class="top-nav-btn" @click="handleUploadNew" title="Switch or Upload ZIP Dataset">
            <i class="fa-solid fa-folder-open"></i>
            <span class="desktop-text">Datasets</span>
          </button>
        </div>
      </header>

      <div class="content-scroll">
        <slot></slot>
      </div>
    </main>
  </div>
</template>

<script>
import './imagePipelineTheme.css'

export default {
  name: 'ImagePipelineShell',
  props: {
    activeStep: { type: String, required: true },
    brandTitle: { type: String, default: 'AKI IMAGE PIPELINE' },
    brandIcon: { type: String, default: 'fa-eye' },
    showAutoPreprocess: { type: Boolean, default: false },
    isLoading: { type: Boolean, default: false },
    loadingText: { type: String, default: '' },
    toastMessage: { type: String, default: '' }
  },
  emits: ['open-auto-preprocess', 'theme-changed'],
  data() {
    return {
      isCollapsed: false,
      showMobileSidebar: false,
      isDarkTheme: true,
      pipelineSteps: [
        { key: 'cleaning', label: 'CLEANING', route: '/image-pipeline/cleaning' },
        { key: 'filtering', label: 'FILTERING', route: '/image-pipeline/filtering' },
        { key: 'preprocessing', label: 'PREPROCESSING', route: '/image-pipeline/process' },
        { key: 'training', label: 'TRAINING', route: '/image-pipeline/training' },
        { key: 'xai', label: 'PREDICT & XAI', route: '/image-pipeline/xai' }
      ]
    }
  },
  mounted() {
    const saved = localStorage.getItem('aki-theme-v3')
    if (saved !== null) {
      this.isDarkTheme = saved === 'dark'
    }
  },
  methods: {
    stepOrder(key) {
      return this.pipelineSteps.findIndex(s => s.key === key)
    },
    toggleSidebar() {
      if (window.innerWidth <= 1024) {
        this.showMobileSidebar = !this.showMobileSidebar
      } else {
        this.isCollapsed = !this.isCollapsed
      }
    },
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light')
      this.$emit('theme-changed', this.isDarkTheme)
    },
    handleUploadNew() {
      this.$router.push('/image-pipeline')
    }
  }
}
</script>
