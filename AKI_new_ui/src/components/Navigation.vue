<template>
  <nav 
    class="glass-nav fixed w-full z-50 transition-all duration-300"
    :class="{ 'is-scrolled': isScrolled }"
  >
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex items-center justify-between h-20">
        <!-- Logo -->
        <div class="flex items-center gap-3 cursor-pointer" @click="goToHome">
          <div
            class="nav-logo-mark w-8 h-8 rounded-lg bg-gradient-to-br from-brand-red to-red-900 flex items-center justify-center shadow-lg shadow-red-900/40">
            <i class="fa-solid fa-cube text-white text-xs"></i>
          </div>
          <span class="nav-wordmark font-display font-bold text-xl tracking-tight text-white">
            AKI <span class="nav-wordmark-sub text-brand-red font-light">SYSTEM</span>
          </span>
        </div>


        <!-- CTA / Profile -->
        <div class="flex items-center gap-3 sm:gap-4">
          <!-- Theme Toggle -->
          <button
            @click="toggleTheme"
            class="nav-key nav-key--icon w-10 h-10 rounded-full flex items-center justify-center bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-300 hover:text-white"
            :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
          >
            <i class="fa-solid" :class="isDark ? 'fa-sun' : 'fa-moon'"></i>
          </button>

          <a v-if="isAdmin" href="http://localhost:5001/admin" target="_blank">
            <button
              class="nav-admin hidden md:flex px-3.5 py-2 rounded-lg bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 transition-all text-sm font-semibold items-center gap-2 text-brand-red">
              <i class="fa-solid fa-shield-halved"></i>
              Admin Panel
            </button>
          </a>

          <router-link v-if="isLoggedIn" to="/user-profile">
            <button
              class="nav-key hidden md:flex px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-medium items-center gap-2">
              <i class="fa-solid fa-user"></i>
              Profile
            </button>
          </router-link>
          <router-link v-else to="/signin">
            <button
              class="nav-key hidden md:flex px-4 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-sm font-medium">
              Log In
            </button>
          </router-link>
          <button
            class="nav-primary px-4 py-2 rounded-lg bg-brand-red hover:bg-red-600 transition-all text-sm font-medium text-white shadow-lg shadow-red-900/20"
            @click="handleSubscription">
            Subscription
          </button>
        </div>
      </div>
    </div>
  </nav>
</template>

<script>
export default {
  name: 'Navigation',
  data() {
    return {
      isScrolled: false,
      isDark: true
    }
  },
  computed: {
    isLoggedIn() {
      return !!localStorage.getItem('aki_token')
    },
    isAdmin() {
      try {
        const u = JSON.parse(localStorage.getItem('aki_user') || '{}');
        return u.role === 'admin' || !!u.isAdmin;
      } catch (e) {
        return false;
      }
    }
  },
  methods: {
    handleScroll() {
      this.isScrolled = window.scrollY > 50
    },
    goToHome() {
      window.location.href = '/'
    },
    navigateTo(section) {
      console.log(`Navigating to ${section}`)
      // Add navigation logic here
    },
    handleSubscription() {
      this.$router.push('/subscription')
    },
    toggleTheme() {
      this.isDark = !this.isDark;
      if (this.isDark) {
        document.body.classList.remove('light-theme');
        localStorage.setItem('aki-theme-v3', 'dark');
      } else {
        document.body.classList.add('light-theme');
        localStorage.setItem('aki-theme-v3', 'light');
      }
    }
  },
  mounted() {
    window.addEventListener('scroll', this.handleScroll)
    this.handleScroll() // Check initial state
    
    // Load saved theme
    const savedTheme = localStorage.getItem('aki-theme-v3');
    if (savedTheme === 'light') {
      this.isDark = false;
      document.body.classList.add('light-theme');
    }
  },
  unmounted() {
    window.removeEventListener('scroll', this.handleScroll)
  }
}
</script>
