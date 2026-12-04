<template>
  <section class="hero-section relative pt-40 pb-20 lg:pt-52 lg:pb-32 px-4 overflow-hidden">
    <HeroLava :light="isLight" />
    <div class="hero-survey" aria-hidden="true"></div>
    <div class="max-w-7xl mx-auto text-center relative z-10">

      <div
        class="hero-badge inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm mb-8"
        :class="{ 'animate-fade-in-up': showAnimation }"
      >
        <span class="hero-badge-dot w-2 h-2 rounded-full bg-brand-red animate-pulse"></span>
        <span class="hero-badge-text text-xs font-medium text-gray-300 tracking-wide uppercase">System v2.0 Operational</span>
      </div>

      <h1 class="hero-title font-display text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8 leading-[1.1] reveal"
          :class="{ 'active': showAnimation }">
        Artificial <br />
        <span class="hero-kinetic text-gradient-red relative inline-block">
          Kinetic
          <!-- Decorative Line -->
          <svg class="hero-underline absolute w-full h-3 -bottom-1 left-0 text-brand-red opacity-50" viewBox="0 0 100 10"
              preserveAspectRatio="none">
            <path d="M0 5 Q 50 10 100 5" stroke="currentColor" stroke-width="2" fill="transparent" />
          </svg>
        </span>
        Intelligence
      </h1>

      <p class="hero-sub text-lg md:text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed reveal"
         :class="{ 'active': showAnimation }">
        {{ heroSubtitle }}
      </p>

      <div class="flex flex-col sm:flex-row items-center justify-center gap-4 reveal"
          :class="{ 'active': showAnimation }"
          style="transition-delay: 100ms;">
        <button
          class="hero-primary w-full sm:w-auto px-8 py-4 rounded-xl bg-white text-black font-bold text-lg hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
          @click="openGuidelines">
          User Guidelines
          <i class="fa-solid fa-arrow-right"></i>
        </button>
        <button
          class="hero-secondary w-full sm:w-auto px-8 py-4 rounded-xl bg-white/5 border border-white/10 text-white font-medium text-lg hover:bg-white/10 transition-all flex items-center justify-center gap-2"
          @click="watchDemo">
          <i class="fa-solid fa-play"></i>
          Watch Demo
        </button>
      </div>
    </div>

    <!-- Decorative Floating Elements -->
    <div
      class="hero-deco absolute top-1/3 left-10 w-24 h-24 border border-white/5 rounded-full opacity-20 hidden lg:block"
      :class="{ 'animate-float': showAnimation }">
    </div>
    <div class="hero-deco absolute bottom-1/4 right-10 w-32 h-32 border border-brand-red/10 rounded-full opacity-20 hidden lg:block"
        :class="{ 'animate-float': showAnimation }"
        style="animation-delay: 2s;"></div>

    <!-- ===================== VIDEO MODAL ===================== -->
    <Transition name="modal">
      <div
        v-if="showVideoModal"
        class="fixed inset-0 z-50 flex items-center justify-center p-4"
        @click.self="closeModal"
      >
        <!-- Backdrop -->
        <div class="absolute inset-0 bg-black/80 backdrop-blur-md" @click="closeModal"></div>

        <!-- Modal Container -->
        <div class="relative z-10 w-full max-w-4xl">
          <!-- Close Button -->
          <button
            class="absolute -top-12 right-0 text-white/70 hover:text-white transition-colors flex items-center gap-2 text-sm font-medium"
            @click="closeModal"
          >
            <span>Close</span>
            <i class="fa-solid fa-xmark text-lg"></i>
          </button>

          <!-- Video Wrapper (16:9 aspect ratio) -->
          <div class="relative w-full rounded-2xl overflow-hidden shadow-2xl shadow-black/60"
               style="padding-bottom: 56.25%;">
            <iframe
              v-if="showVideoModal"
              :src="`https://www.youtube.com/embed/${youtubeVideoId}?autoplay=1&rel=0&modestbranding=1`"
              class="absolute inset-0 w-full h-full"
              frameborder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowfullscreen
              title="Demo Video"
            ></iframe>
          </div>
        </div>
      </div>
    </Transition>
    <!-- ====================================================== -->

    <!-- ===================== GUIDELINES MODAL (Theme-Aware) ===================== -->
    <Transition name="modal">
      <div
        v-if="showGuidelines"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        @click.self="showGuidelines = false"
      >
        <!-- Backdrop stays dark for contrast -->
        <div class="absolute inset-0 backdrop-blur-md" :class="isLight ? 'bg-black/40' : 'bg-black/65'" @click="showGuidelines = false"></div>

        <!-- Modal Shell -->
        <div class="guide-shell relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden"
             :class="isLight ? 'bg-white border border-gray-200' : 'bg-[#0d0d10] border border-white/10'"
        >
          <!-- Header -->
          <div class="flex-shrink-0 flex items-center justify-between px-8 py-6 border-b backdrop-blur-sm"
               :class="isLight ? 'border-gray-150 bg-gray-50/90' : 'border-white/10 bg-[#0d0d10]/95'"
          >
            <div class="flex items-center gap-4">
              <div class="guide-mark w-12 h-12 rounded-2xl bg-brand-red/10 flex items-center justify-center shadow-inner shadow-brand-red/20">
                <i class="fa-solid fa-graduation-cap text-brand-red text-xl"></i>
              </div>
              <div>
                <h2 class="font-bold text-2xl leading-none tracking-tight" :class="isLight ? 'text-gray-900' : 'text-white'">How it works</h2>
                <p class="text-sm mt-1.5 font-medium" :class="isLight ? 'text-gray-500' : 'text-gray-400'">Your No-Code ML Journey in 6 Simple Steps</p>
              </div>
            </div>
            <button
              class="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
              :class="isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900' : 'bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white'"
              @click="showGuidelines = false"
            >
              <i class="fa-solid fa-xmark text-lg"></i>
            </button>
          </div>

          <!-- Body with Stepper -->
          <div class="flex-1 overflow-y-auto p-8 custom-scrollbar"
               :class="isLight ? 'bg-white' : 'bg-transparent'"
          >
            <div class="relative">
              <!-- Connecting Line -->
              <div class="guide-line absolute left-[23px] top-4 bottom-8 w-[2px] bg-gradient-to-b from-brand-red via-brand-red/40 to-transparent"></div>

              <div class="space-y-10">
                <div
                  v-for="(node, i) in guidelineTree"
                  :key="i"
                  class="relative flex gap-6 animate-fade-in-up"
                  :style="{ animationDelay: (i * 80) + 'ms' }"
                >
                  <!-- Step Indicator -->
                  <div class="relative flex-shrink-0">
                    <div class="w-12 h-12 rounded-full flex items-center justify-center shadow-lg relative z-10 border-4"
                         :class="isLight ? 'bg-white border-gray-100' : 'bg-[#0d0d10] border-[#1a1a20]'"
                    >
                      <div class="w-full h-full rounded-full flex items-center justify-center" :class="node.color">
                        <i :class="['fa-solid', node.icon, 'text-lg']"></i>
                      </div>
                    </div>
                  </div>

                  <!-- Step Content Card -->
                  <div class="flex-1 pt-1">
                    <div
                      class="guide-card group cursor-pointer rounded-2xl p-5 transition-all duration-300 border"
                      :class="isLight
                        ? 'bg-gray-50 border-gray-100 hover:border-gray-300 hover:shadow-md hover:bg-white'
                        : 'bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]'"
                      @click="toggleNode(i)"
                    >
                      <div class="flex items-center justify-between mb-2">
                        <h3 class="guide-card-title text-lg font-bold group-hover:text-brand-red transition-colors"
                            :class="isLight ? 'text-gray-900' : 'text-white'">{{ node.title }}</h3>
                        <div class="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300"
                             :class="openNodes.includes(i)
                               ? 'rotate-180 bg-brand-red/10 text-brand-red'
                               : (isLight ? 'bg-gray-100 text-gray-400' : 'bg-white/5 text-gray-500')"
                        >
                          <i class="fa-solid fa-chevron-down text-sm"></i>
                        </div>
                      </div>
                      <p class="text-sm leading-relaxed" :class="isLight ? 'text-gray-500' : 'text-gray-400'">{{ node.subtitle }}</p>

                      <!-- Expanded Content -->
                      <Transition name="expand">
                        <div v-show="openNodes.includes(i)" class="mt-4 pt-4 border-t"
                             :class="isLight ? 'border-gray-200' : 'border-white/10'"
                        >
                          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div
                              v-for="(child, j) in node.children" :key="j"
                              class="flex items-start gap-3 p-3 rounded-xl border"
                              :class="isLight ? 'bg-white border-gray-100 shadow-sm' : 'bg-black/20 border-transparent'"
                            >
                              <div class="mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center"
                                   :class="isLight ? 'bg-green-100' : 'bg-green-500/20'">
                                <i class="fa-solid fa-check text-[10px]" :class="isLight ? 'text-green-600' : 'text-green-400'"></i>
                              </div>
                              <div>
                                <h4 class="text-sm font-semibold" :class="isLight ? 'text-gray-800' : 'text-gray-200'">{{ child.title }}</h4>
                                <p class="text-xs mt-0.5 leading-relaxed" :class="isLight ? 'text-gray-500' : 'text-gray-400'">{{ child.desc }}</p>
                              </div>
                            </div>
                          </div>

                          <div v-if="node.note" class="mt-4 flex gap-3 p-4 rounded-xl border"
                               :class="isLight ? 'bg-blue-50 border-blue-100' : 'bg-blue-500/10 border-blue-500/20'"
                          >
                            <i class="fa-solid fa-circle-info text-blue-500 mt-0.5 flex-shrink-0"></i>
                            <p class="text-sm" :class="isLight ? 'text-blue-800' : 'text-blue-300'">{{ node.note }}</p>
                          </div>
                        </div>
                      </Transition>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div class="flex-shrink-0 px-8 py-5 border-t backdrop-blur-sm flex items-center justify-between"
               :class="isLight ? 'border-gray-150 bg-gray-50/90' : 'border-white/10 bg-[#0d0d10]/95'"
          >
            <div class="flex items-center gap-3">
              <span class="relative flex h-3 w-3">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-red opacity-75"></span>
                <span class="relative inline-flex rounded-full h-3 w-3 bg-brand-red"></span>
              </span>
              <span class="text-sm font-medium" :class="isLight ? 'text-gray-600' : 'text-gray-400'">Ready to start your ML journey?</span>
            </div>
            <a href="https://aki.qrarg.com" target="_blank"
               class="guide-cta flex items-center gap-2 bg-brand-red hover:bg-red-600 text-white px-6 py-2.5 rounded-xl font-semibold transition-colors shadow-lg shadow-brand-red/30 text-sm">
              Open App <i class="fa-solid fa-arrow-right"></i>
            </a>
          </div>
        </div>
      </div>
    </Transition>
    <!-- ============================================================ -->

  </section>
</template>

<script>
import { getSettings } from '../api.js'
import { DEMO_VIDEO_ID } from '../ui/media.js'
import HeroLava from './HeroLava.vue'
import { io } from 'socket.io-client'

export default {
  name: 'HeroSection',
  components: { HeroLava },
  computed: {},
  data() {
    return {
      // Dynamic Hero Subtitle & Notice from Admin Settings
      heroSubtitle: 'Advanced data analysis meets intelligent decision-making. Power your projects with the next generation of neural kinetic models.',
      socket: null,

      // ── Original backend state (unchanged) ──
      showAnimation: false,
      isLight: document.body.classList.contains('light-theme'),

      // ── HeroSection1 UI state ──
      showVideoModal: false,
      showGuidelines: false,
      youtubeVideoId: DEMO_VIDEO_ID,
      openNodes: [0],
      guidelineTree: [
        {
          title: 'Step 1 — Upload Your Dataset',
          subtitle: 'Start by importing your raw data file into AKI',
          icon: 'fa-upload',
          color: 'bg-blue-500/15 text-blue-400',
          children: [
            { title: 'Supported Formats', desc: 'CSV, Excel (.xlsx), and other tabular formats are accepted.' },
            { title: 'Drag & Drop', desc: 'Simply drag your file onto the upload zone — no coding needed.' },
            { title: 'Preview Table', desc: 'AKI instantly shows a live preview of your uploaded data rows and columns.' },
          ]
        },
        {
          title: 'Step 2 — Data Preprocessing',
          subtitle: 'Clean and prepare your data for analysis',
          icon: 'fa-sliders',
          color: 'bg-purple-500/15 text-purple-400',
          note: 'Good preprocessing is the foundation of accurate ML models.',
          children: [
            { title: 'Handle Missing Values', desc: 'Fill nulls with mean, median, mode or drop incomplete rows with one click.' },
            { title: 'Encode Categorical Data', desc: 'Convert text labels (e.g. "Yes/No") into numeric form automatically.' },
            { title: 'Feature Scaling', desc: 'Normalize or standardize columns so features are on the same scale.' },
            { title: 'Remove Duplicates', desc: 'Detect and drop duplicate rows to keep your dataset clean.' },
          ]
        },
        {
          title: 'Step 3 — Exploratory Data Analysis',
          subtitle: 'Visualize patterns, distributions, and correlations',
          icon: 'fa-chart-bar',
          color: 'bg-amber-500/15 text-amber-400',
          children: [
            { title: 'Statistical Summary', desc: 'View mean, std, min, max, and quartiles for every numeric column.' },
            { title: 'Correlation Heatmap', desc: 'Instantly see which features are strongly correlated with each other.' },
            { title: 'Distribution Plots', desc: 'Histograms and box plots reveal skewness and outliers visually.' },
          ]
        },
        {
          title: 'Step 4 — Select Features & Target',
          subtitle: 'Choose which columns to use for model training',
          icon: 'fa-table-columns',
          color: 'bg-teal-500/15 text-teal-400',
          children: [
            { title: 'Select Input Features (X)', desc: 'Tick the columns you want the model to learn from.' },
            { title: 'Select Target Column (Y)', desc: 'Pick the output variable your model should predict.' },
            { title: 'Train/Test Split', desc: 'Set the ratio (e.g. 80/20) to split data for training and evaluation.' },
          ]
        },
        {
          title: 'Step 5 — Choose & Train a Model',
          subtitle: 'Pick an ML algorithm and train with a single click',
          icon: 'fa-brain',
          color: 'bg-brand-red/15 text-brand-red',
          children: [
            { title: 'Classification Models', desc: 'Logistic Regression, Decision Tree, Random Forest, SVM, KNN and more.' },
            { title: 'Regression Models', desc: 'Linear Regression, Ridge, Lasso for predicting continuous values.' },
            { title: 'One-Click Training', desc: 'Hit "Train Model" — AKI handles everything behind the scenes.' },
          ]
        },
        {
          title: 'Step 6 — Evaluate & Predict',
          subtitle: 'Review model performance and make new predictions',
          icon: 'fa-gauge-high',
          color: 'bg-green-500/15 text-green-400',
          note: 'Download your trained model or predictions as a CSV for real-world use.',
          children: [
            { title: 'Performance Metrics', desc: 'View Accuracy, Precision, Recall, F1-Score, or R² depending on task.' },
            { title: 'Confusion Matrix', desc: 'Visual breakdown of true/false positives and negatives for classifiers.' },
            { title: 'New Data Prediction', desc: 'Upload fresh data rows and get instant predictions from your trained model.' },
          ]
        },
      ]
    }
  },
  methods: {
    // ── Original backend methods (completely unchanged) ──
    launchConsole() {
      console.log('Launch Console clicked')
      // Add console launch logic here
    },
    // Bridges backend launchConsole logic with the Guidelines modal
    openGuidelines() {
      this.launchConsole()
      // Sync theme state at open time
      this.isLight = document.body.classList.contains('light-theme');
      this.showGuidelines = true
    },
    initAnimations() {
      // Small delay to trigger animations
      setTimeout(() => {
        this.showAnimation = true
      }, 300)
    },

    // ── HeroSection1 UI methods ──
    toggleNode(i) {
      const idx = this.openNodes.indexOf(i)
      if (idx === -1) this.openNodes.push(i)
      else this.openNodes.splice(idx, 1)
    },
    watchDemo() {
      console.log('Watch Demo clicked')
      this.showVideoModal = true
      document.body.style.overflow = 'hidden'
    },
    closeModal() {
      this.showVideoModal = false
      document.body.style.overflow = ''
    },
    handleKeydown(e) {
      if (e.key === 'Escape') {
        if (this.showVideoModal) this.closeModal()
        if (this.showGuidelines) this.showGuidelines = false
      }
    }
  },
  mounted() {
    this.initAnimations()
    document.addEventListener('keydown', this.handleKeydown)
    // Watch for theme changes on body
    this._themeObserver = new MutationObserver(() => {
      this.isLight = document.body.classList.contains('light-theme');
    });
    this._themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // Fetch dynamic hero subtitle / notice from admin settings
    getSettings().then(s => {
      if (s && s.login_text) {
        this.heroSubtitle = s.login_text;
      }
    }).catch(e => console.warn('Could not fetch settings for HeroSection:', e));

    // Real-time synchronization with Admin Panel
    try {
      this.socket = io('http://localhost:5001')
      this.socket.on('settingsUpdated', (data) => {
        if (data && data.login_text) {
          this.heroSubtitle = data.login_text;
        }
      })
    } catch (e) {
      console.warn('Socket connection error in HeroSection:', e);
    }
  },
  beforeUnmount() {
    document.removeEventListener('keydown', this.handleKeydown)
    document.body.style.overflow = ''
    if (this._themeObserver) this._themeObserver.disconnect();
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}
</script>

<style scoped>
.expand-enter-active,
.expand-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}
.expand-enter-from,
.expand-leave-to {
  opacity: 0;
  max-height: 0;
  transform: translateY(-10px);
}
.expand-enter-to,
.expand-leave-from {
  opacity: 1;
  max-height: 500px;
  transform: translateY(0);
}

.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(156, 163, 175, 0.3);
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(156, 163, 175, 0.5);
}

/* Chevron rotate */
.chevron-icon {
  transform-origin: center;
}
.rotate-90 {
  transform: rotate(90deg);
}

/* Modal transition */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
.modal-enter-active .relative,
.modal-leave-active .relative {
  transition: transform 0.3s ease, opacity 0.3s ease;
}
.modal-enter-from .relative {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}
.modal-leave-to .relative {
  transform: scale(0.95) translateY(10px);
  opacity: 0;
}
</style>