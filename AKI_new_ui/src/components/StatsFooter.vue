<template>
  <footer class="site-footer border-t border-white/5 bg-black/40 backdrop-blur-sm">
    <!-- Main Footer Content -->
    <div class="max-w-7xl mx-auto px-4 py-16">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
        
        <!-- About Section -->
        <div class="col-span-1">
          <div class="flex items-center gap-2 mb-6">
            <div class="footer-mark w-8 h-8 rounded bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <i class="fa-solid fa-cube text-white text-sm"></i>
            </div>
            <h3 class="text-white font-bold text-lg">AKI</h3>
          </div>
          <p class="text-xs text-gray-500 leading-relaxed mb-4">
           A No Code Auto Ml Tool For Everyone. Empowering users to build and deploy machine learning models without writing a single line of code.
          </p>
          <p class="text-xs text-gray-600">
            Product of <a href="https://www.linkedin.com/company/dazdream-technologies/posts/?feedView=all" target="_blank" class="footer-link-strong text-blue-400 font-semibold hover:underline cursor-pointer">DAZDREAM Technologies</a>
          </p>
        </div>

        <!-- Product Section -->
        <div class="col-span-1">
          <h4 class="text-white font-semibold text-sm mb-6">Product</h4>
          <ul class="space-y-3">
            <li>
              <a href="#" class="text-xs text-gray-500 hover:text-white transition-colors">Features</a>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-500 hover:text-white transition-colors">Pricing</a>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-500 hover:text-white transition-colors">API</a>
            </li>
          </ul>
        </div>

        <!-- Company Section -->
        <div class="col-span-1">
          <h4 class="text-white font-semibold text-sm mb-6">Company</h4>
          <ul class="space-y-3">
            <li>
              <a href="#" class="text-xs text-gray-500 hover:text-white transition-colors">About Us</a>
            </li>
            <li>
              <a href="#" class="text-xs text-gray-500 hover:text-white transition-colors">Blog</a>
            </li>

            <li>
              <a href="#" class="text-xs text-gray-500 hover:text-white transition-colors">Contact</a>
            </li>
          </ul>
        </div>

        <!-- Stats Section -->
        <div class="col-span-1">
          <h4 class="text-white font-semibold text-sm mb-6">Stats</h4>
          <div class="space-y-4">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <i class="footer-stat-icon fa-solid fa-users text-blue-400 text-xs"></i>
                <span class="footer-figure text-white font-bold text-sm">{{ activeAnalysts }}</span>
              </div>
              <span class="text-xs text-gray-600">Active Analysts</span>
            </div>
            <div>
              <div class="flex items-center gap-2 mb-1">
                <i class="footer-stat-icon fa-solid fa-chart-line text-green-400 text-xs"></i>
                <span class="footer-figure text-white font-bold text-sm">99.9%</span>
              </div>
              <span class="text-xs text-gray-600">Uptime</span>
            </div>
          </div>
        </div>

      </div>

      <!-- Divider -->
      <div class="border-t border-white/5 pt-8">
        <!-- Bottom Footer -->
        <div class="flex flex-col md:flex-row items-center justify-between gap-4">
          <div class="flex flex-col gap-1.5">
            <p class="text-xs text-gray-600">© {{ currentYear }} <a href="https://www.linkedin.com/company/dazdream-technologies/posts/?feedView=all" target="_blank" class="hover:text-gray-400 cursor-pointer">DAZDREAM Technologies</a>. All rights reserved.</p>
            <p class="text-xs text-gray-500 font-medium">made with ❤️ by <a href="https://www.linkedin.com/in/shuvosinghpartho/" target="_blank" rel="noopener noreferrer" class="footer-credit text-brand-red hover:text-red-400 transition-colors">partho</a></p>
          </div>
          
          <div class="flex gap-6 items-center">
            <a href="#" 
               class="text-xs text-gray-500 hover:text-white transition-colors"
               @click.prevent="navigateTo('privacy')">
              Privacy
            </a>
            <a href="#" 
               class="text-xs text-gray-500 hover:text-white transition-colors"
               @click.prevent="navigateTo('terms')">
              Terms
            </a>
          </div>
        </div>
      </div>
    </div>


  </footer>
</template>

<script>
export default {
  name: 'StatsFooter',
  data() {
    return {
      activeAnalysts: 135,
      currentYear: new Date().getFullYear()
    }
  },
  methods: {
    navigateTo(section) {
      console.log(`Navigating to ${section}`);
      if (section === 'privacy') {
        alert('Privacy policy would open here');
      } else if (section === 'terms') {
        alert('Terms of service would open here');
      }
    }
  },
  beforeUnmount() {
    document.body.style.overflow = 'auto';
  }
}
</script>

<style scoped>
/* Modal Transitions */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* Smooth scrollbar styling for modal */
::-webkit-scrollbar {
  width: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}

/* Button hover effects */
button {
  outline: none;
}

a {
  outline: none;
}
</style>