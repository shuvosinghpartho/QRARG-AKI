<template>
  <section class="modules-section py-24 relative">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

      <div class="text-center mb-16 reveal" :class="{ 'active': showAnimation }">
        <h2 class="modules-title font-display text-3xl md:text-4xl font-bold mb-4">Kinetic Modules</h2>
        <p class="text-gray-400 max-w-lg mx-auto">
          Select a neural module to begin your analysis. Real-time processing available.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        
        <!-- Module 1: Data Processing -->
        <div class="module-card glass-card rounded-3xl p-2 flex flex-col h-full group reveal"
             :class="{ 'active': showAnimation }"
             style="transition-delay: 0ms;">
          
          <!-- Demo video: poster + play, then the video plays right here -->
          <div
            class="module-preview module-video relative h-48 rounded-2xl bg-black/50 overflow-hidden border border-white/5 group-hover:border-brand-red/30 transition-colors"
            :class="{ 'is-playing': demoPlaying, 'cursor-pointer': !demoPlaying }"
            @click="!demoPlaying && playDemo()">

            <template v-if="!demoPlaying">
              <img
                :src="demoPoster"
                alt="AKI data analytics demo video"
                class="module-video-poster absolute inset-0 w-full h-full object-cover"
                loading="lazy"
                decoding="async"
                @error="posterFailed = true"
                v-show="!posterFailed">
              <div class="module-scrim absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/10 z-10"></div>

              <!-- Fallback pattern if the poster can't load -->
              <div v-if="posterFailed" class="module-dots absolute inset-0 opacity-30"
                   style="background-image: radial-gradient(#333 1px, transparent 1px); background-size: 20px 20px;">
              </div>

              <div class="absolute inset-0 flex items-center justify-center z-20">
                <button
                  type="button"
                  class="play-button w-14 h-14 rounded-full border-2 border-white/30 bg-black/40 backdrop-blur-sm flex items-center justify-center text-white hover:border-white/60 hover:bg-black/60 transition-all"
                  aria-label="Play the AKI demo video"
                  @click.stop="playDemo">
                  <i class="fa-solid fa-play ml-1"></i>
                </button>
              </div>

              <span class="module-duration absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/60 text-white text-[11px] font-medium">
                <i class="fa-brands fa-youtube text-[11px]"></i> Demo
              </span>

              <div class="absolute bottom-4 left-4 z-20">
                <span class="module-kicker text-xs font-bold text-brand-red tracking-wider uppercase mb-1 block">System Core</span>
                <span class="module-caption text-white font-medium text-sm">Watch the demo</span>
              </div>
            </template>

            <template v-else>
              <iframe
                :src="demoEmbed"
                class="absolute inset-0 w-full h-full z-10"
                title="AKI demo video"
                frameborder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerpolicy="strict-origin-when-cross-origin"
                allowfullscreen
              ></iframe>
              <button
                type="button"
                class="module-video-close absolute top-2 right-2 z-20 w-8 h-8 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90 transition-colors"
                aria-label="Close the demo video"
                title="Close video"
                @click.stop="stopDemo">
                <i class="fa-solid fa-xmark text-sm"></i>
              </button>
            </template>
          </div>

          <div class="p-6 flex-1 flex flex-col">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-display text-xl font-bold text-white">Data Analytics Pipeline</h3>
              <div class="module-status module-status--live w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
            </div>
            <p class="text-sm text-gray-400 leading-relaxed mb-6">
              Upload, clean, filter, and analyze tabular datasets. Train machine learning models, generate predictions, and monitor results through an interactive AI-powered workflow.
            </p>
            <button 
              class="module-action mt-auto w-full py-3 rounded-xl border border-white/10 bg-white/[0.02] text-sm font-medium text-gray-300 
                     hover:text-white hover:bg-white/5 hover:border-brand-red/50 transition-all 
                     flex items-center justify-center gap-2 
                     group-hover:bg-brand-red group-hover:border-brand-red group-hover:text-white"
              @click="navigateToDataProcessing">
              Access Pipeline
              <i class="fa-solid fa-arrow-right text-xs opacity-50 group-hover:opacity-100"></i>
            </button>
          </div>
        </div>

        <!-- Module 2: Explore CNNs (Image Pipeline) -->
        <div class="module-card glass-card rounded-3xl p-2 flex flex-col h-full group reveal cursor-pointer"
             :class="{ 'active': showAnimation }"
             style="transition-delay: 100ms;"
             @click="navigateToImagePipeline">
          
          <div
            class="module-preview relative h-48 rounded-2xl bg-black/50 overflow-hidden border border-white/5 group-hover:border-brand-red/30 transition-colors cursor-pointer">
            <div class="module-scrim absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10"></div>

            <!-- Animated Grid Pattern -->
            <div class="module-dots absolute inset-0 opacity-30"
                 style="background-image: radial-gradient(#333 1px, transparent 1px); background-size: 20px 20px;">
            </div>

            <!-- Convolutional Neural Visual Rings -->
            <div class="absolute inset-0 flex items-center justify-center">
              <div class="module-ring absolute w-24 h-24 border-2 border-brand-red/20 rounded-xl rotate-12 animate-spin" style="animation-duration: 10s;"></div>
              <div class="module-ring absolute w-16 h-16 border border-brand-red/15 rounded-lg -rotate-12 animate-spin" style="animation-duration: 14s; animation-direction: reverse;"></div>
            </div>

            <!-- Launch Icon -->
            <div class="absolute inset-0 flex items-center justify-center z-20">
              <div
                class="play-button w-14 h-14 rounded-full border-2 border-white/20 bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:border-white/40 hover:bg-black/50 transition-all">
                <i class="fa-solid fa-layer-group"></i>
              </div>
            </div>

            <div class="absolute bottom-4 left-4 z-20">
              <span class="module-kicker text-xs font-bold text-brand-red tracking-wider uppercase mb-1 block">Vision Core</span>
              <span class="module-caption text-white font-medium text-sm">Explore CNNs Guide</span>
            </div>
          </div>

          <div class="p-6 flex-1 flex flex-col">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-display text-xl font-bold text-white">Explore CNNs</h3>
              <div class="module-status module-status--live w-2 h-2 rounded-full bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]"></div>
            </div>
            <p class="text-sm text-gray-400 leading-relaxed mb-6">
              Upload zipped image datasets, run automatic preprocessing, train CNN architectures with loss/accuracy curves, inspect confusion matrices, and explore XAI heatmaps.
            </p>
            <button
              class="module-action mt-auto w-full py-3 rounded-xl border border-white/10 bg-white/[0.02] text-sm font-medium text-gray-300 
                     hover:text-white hover:bg-white/5 hover:border-brand-red/50 transition-all 
                     flex items-center justify-center gap-2 
                     group-hover:bg-brand-red group-hover:border-brand-red group-hover:text-white"
              @click.stop="navigateToImagePipeline">
              Access Pipeline
              <i class="fa-solid fa-arrow-right text-xs opacity-50 group-hover:opacity-100"></i>
            </button>
          </div>
        </div>

        <!-- Module 3: Signal Processing -->
        <div class="module-card glass-card rounded-3xl p-2 flex flex-col h-full group reveal"
             :class="{ 'active': showAnimation }"
             style="transition-delay: 200ms;">
          
          <div
            class="module-preview relative h-48 rounded-2xl bg-black/50 overflow-hidden border border-white/5 group-hover:border-brand-red/30 transition-colors cursor-not-allowed opacity-70 hover:opacity-75 transition-opacity"
            @click="showComingSoonModal('Signal Processing')">
            <div class="module-scrim absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10"></div>
            <!-- Waveform visual -->
            <div class="absolute inset-0 opacity-30 flex items-center">
              <svg class="w-full h-12 text-gray-500" viewBox="0 0 100 20" preserveAspectRatio="none">
                <path d="M0 10 Q 10 20 20 10 T 40 10 T 60 10 T 80 10 T 100 10" stroke="currentColor"
                      fill="none" stroke-width="0.5" />
              </svg>
            </div>

            <!-- Coming Soon Badge -->
            <div class="absolute inset-0 flex items-center justify-center z-20">
              <div class="text-center">
                <div class="mb-3">
                  <i class="module-soon-icon fa-solid fa-lock text-3xl text-yellow-500"></i>
                </div>
                <p class="module-soon text-xs font-bold text-yellow-500 tracking-wide">COMING SOON</p>
              </div>
            </div>

            <div class="absolute bottom-4 left-4 z-20">
              <span class="module-kicker text-xs font-bold text-brand-red tracking-wider uppercase mb-1 block">Wave Analysis</span>
              <span class="module-caption text-white font-medium text-sm">Signal Processing Guide</span>
            </div>
          </div>

          <div class="p-6 flex-1 flex flex-col">
            <div class="flex items-center justify-between mb-3">
              <h3 class="font-display text-xl font-bold text-white">Signal Processing</h3>
              <div class="module-status module-status--soon w-2 h-2 rounded-full bg-yellow-500 shadow-[0_0_10px_rgba(234,179,8,0.5)]"></div>
            </div>
            <p class="text-sm text-gray-400 leading-relaxed mb-6">
              Analyze waveforms and spectral data. Filter noise, extract features, and visualize FFTs efficiently.
            </p>
            <button
              class="module-action mt-auto w-full py-3 rounded-xl border border-white/10 bg-white/[0.02] text-sm font-medium text-gray-300 
                     hover:text-white hover:bg-white/5 hover:border-yellow-500/50 transition-all 
                     flex items-center justify-center gap-2 
                     group-hover:bg-yellow-500/20 group-hover:border-yellow-500/50 group-hover:text-yellow-300 cursor-not-allowed"
              @click="showComingSoonModal('Signal Processing')"
              disabled>
              Coming Soon
              <i class="fa-solid fa-lock text-xs opacity-50 group-hover:opacity-100"></i>
            </button>
          </div>
        </div>

      </div>
    </div>

    <!-- Coming Soon Modal -->
    <transition name="modal-fade">
      <div v-if="showModal" class="modal-overlay" @click="closeModal">
        <div class="modal-content" @click.stop>
          <button class="modal-close" @click="closeModal">
            <i class="fa-solid fa-xmark"></i>
          </button>

          <div class="modal-icon">
            <i class="fa-solid fa-rocket"></i>
          </div>

          <h2 class="modal-title">{{ selectedModule }} Tool</h2>

          <p class="modal-subtitle">Under Development</p>

          <p class="modal-text">
            We're working hard to bring you this amazing feature. Stay tuned for updates!
          </p>

          <div class="modal-features">
            <div class="feature-item">
              <i class="fa-solid fa-check"></i>
              <span>Coming Very Soon</span>
            </div>
            <div class="feature-item">
              <i class="fa-solid fa-star"></i>
              <span>Advanced Capabilities</span>
            </div>
            <div class="feature-item">
              <i class="fa-solid fa-zap"></i>
              <span>Lightning Fast</span>
            </div>
          </div>

          <button class="modal-button" @click="closeModal">
            Got It! <i class="fa-solid fa-hand-thumbs-up"></i>
          </button>

          <p class="modal-notify">
            <i class="fa-solid fa-bell"></i>
            Notify me when {{ selectedModule }} is ready
          </p>
        </div>
      </div>
    </transition>
  </section>
</template>

<script>
import { demoEmbedUrl, demoPosterUrl } from '../ui/media.js'

export default {
  name: 'ModulesSection',
  data() {
    return {
      showAnimation: false,
      demoPlaying: false,
      posterFailed: false,
      demoPoster: demoPosterUrl(),
      demoEmbed: demoEmbedUrl(),
      showModal: false,
      selectedModule: '',
      modules: [
        {
          id: 1,
          title: "Data Processing",
          description: "Access the central neural network. Monitor real-time analytics and manage kinetic models with sub-millisecond latency.",
          status: "active",
          link: "Dataprocessingfilepreview.html",
          icon: "play"
        },
        {
          id: 2,
          title: "Explore CNNs",
          description: "Upload zipped image datasets, run automatic preprocessing, train CNN architectures with loss/accuracy curves, inspect confusion matrices, and explore XAI heatmaps.",
          status: "active",
          link: "/image-pipeline",
          icon: "layer-group"
        },
        {
          id: 3,
          title: "Signal Processing",
          description: "Analyze waveforms and spectral data. Filter noise, extract features, and visualize FFTs efficiently.",
          status: "coming-soon",
          link: "#",
          icon: "chart-line"
        }
      ]
    }
  },
  methods: {
    navigateToDataProcessing() {
      // Navigate to upload CSV file first
      this.$router.push('/upload-csv')
    },
    navigateToImagePipeline() {
      this.$router.push('/image-pipeline')
    },
    playDemo() {
      this.demoPlaying = true
    },
    stopDemo() {
      this.demoPlaying = false
    },
    showComingSoonModal(moduleName) {
      this.selectedModule = moduleName
      this.showModal = true
      document.body.style.overflow = 'hidden'
    },
    closeModal() {
      this.showModal = false
      document.body.style.overflow = 'auto'
    },
    initAnimations() {
      setTimeout(() => {
        this.showAnimation = true
      }, 600)
    }
  },
  mounted() {
    this.initAnimations()
  },
  beforeUnmount() {
    document.body.style.overflow = 'auto'
  }
}
</script>

<style scoped>
/* Coming Soon Modal Styles */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.85);
  backdrop-filter: blur(10px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
  padding: 20px;
}

.modal-content {
  background: linear-gradient(135deg, rgba(20, 20, 30, 0.95) 0%, rgba(30, 15, 30, 0.95) 100%);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 40px;
  max-width: 500px;
  width: 100%;
  text-align: center;
  position: relative;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.5);
  animation: slideUp 0.3s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-close {
  position: absolute;
  top: 15px;
  right: 15px;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
  font-size: 1.2rem;
}

.modal-close:hover {
  background: rgba(255, 59, 48, 0.2);
  border-color: rgba(255, 59, 48, 0.5);
  transform: rotate(90deg);
}

.modal-icon {
  font-size: 4rem;
  color: #ff3b30;
  margin-bottom: 20px;
  animation: float 3s ease-in-out infinite;
}

@keyframes float {
  0%, 100% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-10px);
  }
}

.modal-title {
  font-size: 1.8rem;
  font-weight: 700;
  color: white;
  margin-bottom: 10px;
  font-family: 'Playfair Display', serif;
}

.modal-subtitle {
  font-size: 0.9rem;
  color: #fbbf24;
  text-transform: uppercase;
  letter-spacing: 2px;
  margin-bottom: 15px;
  font-weight: 600;
}

.modal-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 1rem;
  line-height: 1.6;
  margin-bottom: 30px;
}

.modal-features {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 30px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.05);
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.95rem;
  transition: all 0.3s;
}

.feature-item:hover {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(255, 255, 255, 0.1);
  color: white;
}

.feature-item i {
  color: #34c759;
  font-size: 1.1rem;
  flex-shrink: 0;
}

.modal-button {
  width: 100%;
  padding: 14px;
  background: linear-gradient(135deg, #ff3b30 0%, #ff6b5b 100%);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 20px;
}

.modal-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 10px 30px rgba(255, 59, 48, 0.4);
}

.modal-button:active {
  transform: translateY(0);
}

.modal-notify {
  color: rgba(255, 255, 255, 0.5);
  font-size: 0.85rem;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  cursor: pointer;
  transition: color 0.3s;
}

.modal-notify:hover {
  color: rgba(255, 255, 255, 0.8);
}

.modal-notify i {
  color: #fbbf24;
}

/* Transition animations */
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: all 0.3s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.modal-fade-enter-from .modal-content,
.modal-fade-leave-to .modal-content {
  transform: scale(0.95);
}

/* GIF Animation Styles */
.play-button {
  transition: all 0.3s ease;
}

.play-button:hover {
  transform: scale(1.1);
  border-color: white/40;
  background: black/50;
}

/* Responsive Design */
@media (max-width: 640px) {
  .modal-content {
    padding: 30px 20px;
  }

  .modal-title {
    font-size: 1.5rem;
  }

  .modal-icon {
    font-size: 3rem;
  }

  .modal-close {
    width: 36px;
    height: 36px;
    font-size: 1rem;
  }

  .feature-item {
    padding: 10px;
    font-size: 0.9rem;
  }

  .modal-button {
    padding: 12px;
    font-size: 0.9rem;
  }
}
</style>