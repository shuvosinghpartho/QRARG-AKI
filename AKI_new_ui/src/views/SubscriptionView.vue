<template>
  <div id="subscription-app" :class="{ 'light-theme-active': isLight }">
    <!-- Dynamic Ambient Background -->
    <div class="ambient-bg">
      <div class="ambient-glow glow-1"></div>
      <div class="ambient-glow glow-2"></div>
      <div class="ambient-noise"></div>
    </div>

    <!-- Modern Glass Navbar -->
    <nav class="premium-nav">
      <div class="nav-container">
        <!-- Orange Back to home button as requested -->
        <button class="nav-back-btn" @click="goBack">
          <i class="fa-solid fa-arrow-left"></i>
          <span>Back to Home</span>
        </button>
        
        <div class="nav-logo" @click="$router.push('/')">
          <i class="fa-solid fa-cube logo-icon"></i>
          <span class="logo-text">AKI<span class="logo-highlight">Pro</span></span>
        </div>

        <div class="nav-right">
          <button class="theme-switch" @click="toggleTheme">
            <i :class="isLight ? 'fa-solid fa-moon' : 'fa-solid fa-sun'"></i>
          </button>
          
          <div class="usage-status" v-if="freeProjectsRemaining !== null">
            <div class="status-dot" :class="{ 'low': freeProjectsRemaining <= 1 }"></div>
            <span>{{ freeProjectsRemaining }} Slots</span>
          </div>
          
          <router-link to="/user-profile" class="profile-avatar">
            <i class="fa-solid fa-user"></i>
          </router-link>
        </div>
      </div>
    </nav>

    <main class="pricing-container">
      <!-- Hero Section -->
      <header class="pricing-hero">
        <h1 class="hero-heading">Supercharge your <span class="gradient-text">Models</span></h1>
      </header>

      <!-- Pricing Grid -->
      <div class="pricing-cards">
        <div 
          v-for="(plan, idx) in formattedPlans" 
          :key="plan.plan_name || idx"
          class="pricing-card"
          :class="{ 'featured-card': idx === 1 }"
        >
          <div v-if="idx === 1" class="featured-badge">Most Popular</div>
          <div v-if="idx === 1" class="card-glow"></div>
          
          <div class="card-content">
            <h3 class="plan-title">{{ plan.plan_name }}</h3>
            <div class="slot-badge"><i class="fa-solid fa-bolt"></i> {{ plan.projects }} Project Slot{{ plan.projects > 1 ? 's' : '' }}</div>
            
            <div class="price-display">
              <span class="currency">৳</span>
              <span class="amount">{{ plan.computedPrice }}</span>
            </div>
            
            <p class="plan-desc">{{ plan.description || 'Access to neural model training and tuning.' }}</p>
            
            <div class="features-list">
              <div class="feature-item highlight">
                <i class="fa-solid fa-circle-check"></i>
                <span>{{ plan.projects }} Slot{{ plan.projects > 1 ? 's' : '' }} included</span>
              </div>
              <div class="feature-item">
                <i class="fa-solid fa-check"></i>
                <span>Automated Data Cleaning</span>
              </div>
              <div class="feature-item">
                <i class="fa-solid fa-check"></i>
                <span>Neural Hyperparameter Tuning</span>
              </div>
              <div class="feature-item" :class="{ 'disabled': idx === 0 }">
                <i :class="idx === 0 ? 'fa-solid fa-xmark' : 'fa-solid fa-check'"></i>
                <span>Priority Worker Queue</span>
              </div>
            </div>
            
            <button class="cta-button" :class="{ 'primary-btn': idx === 1, 'secondary-btn': idx !== 1 }" @click="openCheckout(idx)">
              {{ idx === 1 ? 'Upgrade to Pro' : 'Select Plan' }}
            </button>
          </div>
        </div>
      </div>
    </main>

    <!-- Beautiful Checkout Modal -->
    <transition name="modal-fade">
      <div v-if="showPaymentModal" class="checkout-overlay" @click="closePaymentModal">
        <div class="checkout-dialog" @click.stop>
          <div class="dialog-header">
            <div class="dialog-title">
              <i class="fa-solid fa-lock text-gradient"></i>
              <h2>Secure Checkout</h2>
            </div>
            <button class="dialog-close" @click="showPaymentModal = false">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
          
          <div class="dialog-body">
            <div class="payment-methods">
              <h3>Payment Method</h3>
              <div class="method-tabs">
                <button 
                  v-for="method in paymentMethods" 
                  :key="method.id" 
                  class="method-tab"
                  :class="{ active: selectedPaymentMethod === method.id }"
                  @click="selectedPaymentMethod = method.id"
                >
                  {{ method.label }}
                </button>
              </div>
              
              <div v-if="selectedPaymentMethod === 'bangladesh'" class="gateway-grid">
                <div class="gateway-card" :class="{ active: selectedGateway === 'bkash' }" @click="selectedGateway = 'bkash'">
                  <div class="gateway-icon bkash-icon">bKash</div>
                  <span>bKash</span>
                  <i class="fa-solid fa-circle-check check-icon"></i>
                </div>
                <div class="gateway-card" :class="{ active: selectedGateway === 'nagad' }" @click="selectedGateway = 'nagad'">
                  <div class="gateway-icon nagad-icon">Nagad</div>
                  <span>Nagad</span>
                  <i class="fa-solid fa-circle-check check-icon"></i>
                </div>
                <div class="gateway-card" :class="{ active: selectedGateway === 'rocket' }" @click="selectedGateway = 'rocket'">
                  <div class="gateway-icon rocket-icon">Rocket</div>
                  <span>Rocket</span>
                  <i class="fa-solid fa-circle-check check-icon"></i>
                </div>
                <div class="gateway-card" :class="{ active: selectedGateway === 'bank' }" @click="selectedGateway = 'bank'">
                  <div class="gateway-icon bank-icon"><i class="fa-solid fa-building-columns"></i></div>
                  <span>Bank</span>
                  <i class="fa-solid fa-circle-check check-icon"></i>
                </div>
              </div>
              
              <div v-if="selectedPaymentMethod === 'international'" class="gateway-grid">
                <div v-for="card in ['visa', 'mastercard', 'paypal', 'amex']" :key="card" class="gateway-card" :class="{ active: selectedGateway === card }" @click="selectedGateway = card">
                  <i :class="getCardIcon(card)" style="font-size: 1.5rem; margin-bottom: 8px;"></i>
                  <span style="text-transform: uppercase;">{{ card }}</span>
                  <i class="fa-solid fa-circle-check check-icon"></i>
                </div>
              </div>
              
              <div class="instruction-panel">
                <i class="fa-solid fa-circle-info"></i>
                <p>Send <strong>৳{{ currentSelectedPrice }}</strong> via <strong>{{ getGatewayName() }}</strong> to merchant <strong>017XXXXXXXX</strong> (Personal).</p>
              </div>
              
              <div class="input-group">
                <label>Transaction ID (TrxID)</label>
                <div class="input-wrapper">
                  <i class="fa-solid fa-receipt"></i>
                  <input type="text" v-model="transactionId" placeholder="e.g. 9J8A7K62XY" :disabled="isSubmitting">
                </div>
              </div>
              
              <div v-if="checkoutMessage.text" class="status-msg" :class="checkoutMessage.type">
                <i :class="checkoutMessage.type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
                {{ checkoutMessage.text }}
              </div>
            </div>
            
            <div class="order-summary">
              <h3>Order Summary</h3>
              <div class="summary-line">
                <span>Plan</span>
                <strong>{{ currentSelectedPlan.plan_name }}</strong>
              </div>
              <div class="summary-line">
                <span>Slots</span>
                <strong class="text-green">+{{ currentSelectedPlan.projects }}</strong>
              </div>
              <div class="summary-line">
                <span>Billing</span>
                <strong style="text-transform: capitalize;">{{ selectedBillingPeriod }}</strong>
              </div>
              <div class="summary-divider"></div>
              <div class="summary-total">
                <span>Total</span>
                <span class="total-price">৳{{ currentSelectedPrice }}</span>
              </div>
              
              <button class="pay-btn" @click="processPayment" :disabled="isSubmitting || !transactionId.trim()">
                <i v-if="isSubmitting" class="fa-solid fa-spinner fa-spin"></i>
                <i v-else class="fa-solid fa-bolt"></i>
                <span>{{ isSubmitting ? 'Processing...' : 'Confirm Payment' }}</span>
              </button>
              
              <p class="secure-footer">
                <i class="fa-solid fa-shield-halved"></i> 256-bit Secure Encryption
              </p>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </div>
</template>
<script>
import { getSettings, getUserProfile, submitPayment, getToken } from '../api.js'
import { io } from 'socket.io-client'

export default {
  name: 'SubscriptionView',
  data() {
    return {
      selectedPlanIndex: 1, // Default middle / popular tier
      selectedBillingPeriod: 'monthly',
      showPaymentModal: false,
      selectedPaymentMethod: 'bangladesh',
      selectedGateway: 'bkash',
      freeProjectsRemaining: null,
      transactionId: '',
      isSubmitting: false,
      checkoutMessage: { text: '', type: '' },
      
      // Theme State
      isLight: document.body.classList.contains('light-theme') || localStorage.getItem('aki-theme-v3') === 'light',
      
      // Dynamic Plans from Admin Panel
      plans: [
        { plan_name: 'Buy a Project', price: 200, projects: 1, description: 'Get 1 Project for BDT 200' },
        { plan_name: 'Starter Pack', price: 500, projects: 3, description: 'Get 3 Projects for BDT 500' },
        { plan_name: 'Pro Pack', price: 1000, projects: 10, description: 'Get 10 Projects for BDT 1000' }
      ],

      billingPeriods: [
        { id: 'monthly', label: 'Monthly', savings: 0 },
        { id: 'semester', label: 'Semester (4 mo)', savings: 10 },
        { id: 'annual', label: 'Annual (1 yr)', savings: 25 }
      ],

      paymentMethods: [
        { id: 'bangladesh', label: 'Bangladesh (bKash/Nagad/Rocket)' },
        { id: 'international', label: 'International Cards' }
      ],

      gatewayNames: {
        bkash: 'bKash',
        nagad: 'Nagad',
        rocket: 'Rocket',
        bank: 'Bank Transfer',
        visa: 'Visa',
        mastercard: 'Mastercard',
        amex: 'American Express',
        paypal: 'PayPal'
      },

      socket: null
    }
  },
  computed: {
    segmentStyle() {
      const count = this.billingPeriods.length
      const index = this.billingPeriods.findIndex(p => p.id === this.selectedBillingPeriod)
      return {
        width: `${100 / count}%`,
        transform: `translateX(${index * 100}%)`
      }
    },
    formattedPlans() {
      return this.plans.map(p => {
        let computedPrice = p.price || 0
        let periodLabel = 'mo'

        if (this.selectedBillingPeriod === 'semester') {
          // 4 months with 10% savings
          computedPrice = Math.round(p.price * 4 * 0.90)
          periodLabel = '4mo'
        } else if (this.selectedBillingPeriod === 'annual') {
          // 12 months with 25% savings
          computedPrice = Math.round(p.price * 12 * 0.75)
          periodLabel = 'yr'
        }

        return {
          ...p,
          computedPrice,
          periodLabel
        }
      })
    },
    currentSelectedPlan() {
      return this.formattedPlans[this.selectedPlanIndex] || this.formattedPlans[0] || {}
    },
    currentSelectedPrice() {
      return this.currentSelectedPlan.computedPrice || 200
    }
  },
  mounted() {
    this.checkTheme()
    this.loadAdminSettings()
    this.loadUserData()
    this.initSocket()

    this._themeObserver = new MutationObserver(() => {
      this.checkTheme()
    })
    this._themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  },
  beforeUnmount() {
    if (this._themeObserver) this._themeObserver.disconnect()
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  },
  methods: {
    goBack() {
      if (window.history.length > 1) {
        this.$router.back()
      } else {
        this.$router.push('/')
      }
    },
    checkTheme() {
      this.isLight = document.body.classList.contains('light-theme') || localStorage.getItem('aki-theme-v3') === 'light'
    },
    toggleTheme() {
      this.isLight = !this.isLight
      if (this.isLight) {
        document.body.classList.add('light-theme')
        localStorage.setItem('aki-theme-v3', 'light')
      } else {
        document.body.classList.remove('light-theme')
        localStorage.setItem('aki-theme-v3', 'dark')
      }
    },
    async loadAdminSettings() {
      try {
        const s = await getSettings()
        if (s && s.plans && s.plans.length > 0) {
          this.plans = s.plans
        }
      } catch (e) {
        console.warn('Could not load dynamic settings:', e)
      }
    },
    async loadUserData() {
      if (!getToken()) return
      try {
        const res = await getUserProfile()
        if (res && res.user && res.user.usage) {
          this.freeProjectsRemaining = res.user.usage.no_of_projects ?? 0
        }
      } catch (e) {}
    },
    initSocket() {
      try {
        this.socket = io('http://localhost:5001')
        this.socket.on('settingsUpdated', (data) => {
          if (data && data.plans && data.plans.length > 0) {
            this.plans = data.plans
          }
        })
        this.socket.on('userSlotsUpdated', () => {
          this.loadUserData()
        })
        this.socket.on('paymentApproved', () => {
          this.loadUserData()
        })
      } catch (e) {
        console.warn('Socket connection error in SubscriptionView:', e)
      }
    },
    selectPlan(idx) {
      this.selectedPlanIndex = idx
    },
    openCheckout(idx) {
      this.selectedPlanIndex = idx
      this.transactionId = ''
      this.checkoutMessage = { text: '', type: '' }
      this.showPaymentModal = true
    },
    closePaymentModal(event) {
      if (event.target.classList.contains('modal-backdrop')) {
        this.showPaymentModal = false
      }
    },
    getGatewayName() {
      return this.gatewayNames[this.selectedGateway] || 'Selected Gateway'
    },
    getCardIcon(card) {
      const icons = {
        visa: 'fa-brands fa-cc-visa text-blue-400',
        mastercard: 'fa-brands fa-cc-mastercard text-red-400',
        paypal: 'fa-brands fa-paypal text-blue-500',
        amex: 'fa-brands fa-cc-amex text-cyan-400'
      }
      return icons[card] || 'fa-solid fa-credit-card'
    },
    async processPayment() {
      if (!getToken()) {
        alert('Please sign in to submit your payment request.')
        this.$router.push('/signin')
        return
      }

      if (!this.transactionId.trim()) {
        this.checkoutMessage = { text: 'Please enter your Transaction ID (TrxID).', type: 'error' }
        return
      }

      this.isSubmitting = true
      this.checkoutMessage = { text: '', type: '' }

      try {
        const plan = this.currentSelectedPlan
        await submitPayment({
          plan: plan.plan_name,
          price: this.currentSelectedPrice,
          projects: plan.projects || 1,
          tx_id: this.transactionId.trim()
        })

        this.checkoutMessage = {
          text: 'Payment request submitted! Admin will verify and assign your slots shortly.',
          type: 'success'
        }

        setTimeout(() => {
          this.showPaymentModal = false
          this.$router.push('/user-profile')
        }, 2200)
      } catch (err) {
        this.checkoutMessage = {
          text: err.message || 'Failed to submit payment request. Please try again.',
          type: 'error'
        }
      } finally {
        this.isSubmitting = false
      }
    }
  }
}
</script><style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');

#subscription-app {
  --bg-base: #050505;
  --bg-card: rgba(16, 16, 20, 0.8);
  --bg-glass: rgba(8, 8, 10, 0.7);
  --border-color: rgba(255, 255, 255, 0.07);
  --text-main: #f2f2f4;
  --text-muted: #8b8b95;
  --primary: #FF3B30;
  --brand-rgb: 255, 59, 48;
  --primary-hover: #ff4f44;
  --accent: #FF3B30;
  --orange-btn: #f97316;
  --orange-hover: #ea580c;
  --success: #3ddc84;
  
  font-family: 'Inter', sans-serif;
  min-height: 100vh; min-height: 100dvh;
  background-color: var(--bg-base);
  color: var(--text-main);
  position: relative;
  overflow-x: hidden;
}

#subscription-app.light-theme-active {
  --bg-base: #f5f1ea;
  --bg-card: #ffffff;
  --bg-glass: rgba(255, 255, 255, 0.8);
  --border-color: #e2ddd4;
  --text-main: #2c2825;
  --text-muted: #6b635c;
  --primary: #2c2825;
  --brand-rgb: 252, 107, 51;
  --primary-hover: #14110f;
  --accent: #14110f;
  --success: #10b981;
}

.text-gradient {
  background: linear-gradient(135deg, var(--primary), var(--accent));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}
.text-green { color: var(--success); }

/* Background Effects */
.ambient-bg { position: fixed; inset: 0; z-index: 0; pointer-events: none; }
.ambient-glow { position: absolute; border-radius: 50%; filter: blur(120px); opacity: 0.5; }
.glow-1 { top: -10%; left: -10%; width: 500px; height: 500px; background: rgba(var(--brand-rgb), 0.15); }
.glow-2 { bottom: -20%; right: -10%; width: 600px; height: 600px; background: rgba(var(--brand-rgb), 0.1); }
#subscription-app.light-theme-active .glow-1 { background: rgba(var(--brand-rgb), 0.1); }
#subscription-app.light-theme-active .glow-2 { background: rgba(var(--brand-rgb), 0.08); }

/* Navbar */
.premium-nav { position: sticky; top: 0; z-index: 50; background: var(--bg-glass); backdrop-filter: blur(16px); border-bottom: 1px solid var(--border-color); padding: 16px 0; }
.nav-container { max-width: 1200px; margin: 0 auto; padding: 0 24px; display: flex; align-items: center; justify-content: space-between; }
.nav-back-btn { background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; border: none; padding: 8px 16px; border-radius: 8px; font-weight: 600; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: 0.2s; box-shadow: 0 4px 12px rgba(var(--brand-rgb), 0.25); }
.nav-back-btn:hover { box-shadow: 0 6px 16px rgba(var(--brand-rgb), 0.35); transform: translateY(-1px); }
.nav-logo { display: flex; align-items: center; gap: 10px; font-size: 1.25rem; font-family: 'Space Grotesk', sans-serif; font-weight: 700; cursor: pointer; color: var(--text-main); }
.logo-icon { color: var(--primary); font-size: 1.5rem; }
.logo-highlight { color: var(--primary); font-weight: 500; }
.nav-right { display: flex; align-items: center; gap: 16px; }
.theme-switch, .profile-avatar { width: 40px; height: 40px; border-radius: 50%; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-main); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: 0.2s; }
.theme-switch:hover, .profile-avatar:hover { border-color: var(--primary); color: var(--primary); }
.usage-status { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; font-weight: 500; background: var(--bg-card); padding: 8px 16px; border-radius: 20px; border: 1px solid var(--border-color); }
.status-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--success); box-shadow: 0 0 8px var(--success); }
.status-dot.low { background: #ef4444; box-shadow: 0 0 8px #ef4444; }

/* Hero */
.pricing-container { position: relative; z-index: 1; max-width: 1200px; margin: 0 auto; padding: 60px 24px; }
.pricing-hero { text-align: center; margin-bottom: 60px; }
.hero-badge { display: inline-flex; align-items: center; gap: 8px; padding: 6px 16px; background: rgba(var(--brand-rgb), 0.1); border: 1px solid rgba(var(--brand-rgb), 0.2); color: var(--primary); border-radius: 20px; font-size: 0.85rem; font-weight: 600; margin-bottom: 24px; }
.pulse-ring { width: 8px; height: 8px; border-radius: 50%; background: var(--primary); animation: pulse 2s infinite; }
@keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(var(--brand-rgb), 0.4); } 70% { box-shadow: 0 0 0 10px rgba(var(--brand-rgb), 0); } 100% { box-shadow: 0 0 0 0 rgba(var(--brand-rgb), 0); } }
.hero-heading { font-family: 'Space Grotesk', sans-serif; font-size: 3.5rem; font-weight: 700; margin-bottom: 16px; letter-spacing: -1px; line-height: 1.1; }
.hero-subheading { font-size: 1.1rem; color: var(--text-muted); max-width: 600px; margin: 0 auto 40px; line-height: 1.6; }

/* Billing Toggle */
.billing-toggle-container { display: flex; justify-content: center; }
.billing-toggle { background: var(--bg-card); border: 1px solid var(--border-color); padding: 4px; border-radius: 12px; display: inline-flex; position: relative; }
.toggle-slider { position: absolute; top: 4px; left: 4px; bottom: 4px; background: var(--bg-base); border: 1px solid var(--border-color); border-radius: 8px; transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 2px 8px rgba(0,0,0,0.1); z-index: 1; }
.toggle-option { position: relative; z-index: 2; padding: 10px 24px; border: none; background: transparent; color: var(--text-muted); font-weight: 500; font-family: inherit; cursor: pointer; transition: color 0.3s; display: flex; align-items: center; gap: 8px; }
.toggle-option.active { color: var(--text-main); }
.savings-chip { background: rgba(16, 185, 129, 0.1); color: var(--success); padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 700; }

/* Pricing Cards */
.pricing-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px; align-items: stretch; }
.pricing-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 24px; padding: 40px 32px; position: relative; display: flex; flex-direction: column; transition: 0.3s; backdrop-filter: blur(12px); }
.pricing-card:hover { transform: translateY(-4px); border-color: rgba(255,255,255,0.15); box-shadow: 0 12px 40px rgba(0,0,0,0.1); }
#subscription-app.light-theme-active .pricing-card:hover { border-color: #d3cdc1; box-shadow: 0 12px 40px rgba(0,0,0,0.05); }

.featured-card { border-color: var(--primary); transform: scale(1.02); }
.featured-card:hover { border-color: var(--accent); transform: scale(1.02) translateY(-4px); box-shadow: 0 20px 40px rgba(var(--brand-rgb), 0.15); }
.featured-badge { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; padding: 6px 16px; border-radius: 20px; font-size: 0.8rem; font-weight: 700; z-index: 2; box-shadow: 0 4px 12px rgba(var(--brand-rgb), 0.3); }
.card-glow { position: absolute; inset: 0; border-radius: 24px; background: linear-gradient(180deg, rgba(var(--brand-rgb), 0.05) 0%, transparent 100%); z-index: 0; pointer-events: none; }
.card-content { position: relative; z-index: 1; flex: 1; display: flex; flex-direction: column; }

.plan-title { font-family: 'Space Grotesk', sans-serif; font-size: 1.5rem; font-weight: 700; margin-bottom: 8px; }
.slot-badge { display: inline-flex; align-items: center; gap: 6px; font-size: 0.85rem; font-weight: 600; color: var(--primary); margin-bottom: 24px; }
.price-display { display: flex; align-items: baseline; gap: 4px; margin-bottom: 16px; }
.currency { font-size: 1.5rem; font-weight: 600; color: var(--text-muted); }
.amount { font-family: 'Space Grotesk', sans-serif; font-size: 3rem; font-weight: 700; color: var(--text-main); line-height: 1; }
.period { font-size: 1rem; color: var(--text-muted); font-weight: 500; }
.plan-desc { color: var(--text-muted); font-size: 0.95rem; line-height: 1.5; margin-bottom: 32px; flex: 1; }

.features-list { display: flex; flex-direction: column; gap: 16px; margin-bottom: 40px; }
.feature-item { display: flex; align-items: flex-start; gap: 12px; font-size: 0.95rem; color: var(--text-main); }
.feature-item i { margin-top: 2px; font-size: 1.1rem; color: var(--text-muted); }
.feature-item.highlight i { color: var(--primary); }
.feature-item.highlight span { font-weight: 600; }
.feature-item.disabled { color: var(--text-muted); opacity: 0.5; }

.cta-button { width: 100%; padding: 14px; border-radius: 12px; font-weight: 600; font-size: 1rem; cursor: pointer; transition: 0.2s; text-align: center; border: 1px solid transparent; font-family: inherit; }
.primary-btn { background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; box-shadow: 0 4px 15px rgba(var(--brand-rgb), 0.3); }
.primary-btn:hover { box-shadow: 0 8px 25px rgba(var(--brand-rgb), 0.4); transform: translateY(-2px); }
.secondary-btn { background: rgba(255,255,255,0.03); color: var(--text-main); border-color: var(--border-color); }
.secondary-btn:hover { background: rgba(255,255,255,0.08); border-color: var(--text-main); }
#subscription-app.light-theme-active .secondary-btn { background: #faf7f1; border-color: #d3cdc1; }
#subscription-app.light-theme-active .secondary-btn:hover { background: #f1ece3; border-color: var(--primary); color: var(--primary); }

/* Modal */
.checkout-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; z-index: 100; padding: 20px; }
.checkout-dialog { background: var(--bg-base); border: 1px solid var(--border-color); border-radius: 24px; width: 100%; max-width: 900px; max-height: 90vh; overflow-y: auto; box-shadow: 0 25px 50px rgba(0,0,0,0.25); display: flex; flex-direction: column; }
.dialog-header { padding: 24px 32px; border-bottom: 1px solid var(--border-color); display: flex; align-items: center; justify-content: space-between; }
.dialog-title { display: flex; align-items: center; gap: 12px; font-family: 'Space Grotesk', sans-serif; font-size: 1.4rem; font-weight: 700; }
.dialog-close { background: none; border: none; color: var(--text-muted); font-size: 1.5rem; cursor: pointer; transition: 0.2s; }
.dialog-close:hover { color: #ef4444; }

.dialog-body { display: grid; grid-template-columns: 3fr 2fr; gap: 32px; padding: 32px; }
@media(max-width: 768px) { .dialog-body { grid-template-columns: 1fr; } }

.payment-methods h3, .order-summary h3 { font-family: 'Space Grotesk', sans-serif; font-size: 1.2rem; font-weight: 600; margin-bottom: 20px; }
.method-tabs { display: flex; gap: 8px; margin-bottom: 24px; background: var(--bg-card); padding: 4px; border-radius: 12px; border: 1px solid var(--border-color); }
.method-tab { flex: 1; padding: 10px; border-radius: 8px; border: none; background: transparent; color: var(--text-muted); font-weight: 500; cursor: pointer; transition: 0.2s; }
.method-tab.active { background: var(--bg-base); color: var(--text-main); box-shadow: 0 2px 8px rgba(0,0,0,0.1); border: 1px solid var(--border-color); }

.gateway-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 24px; }
.gateway-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 16px; display: flex; flex-direction: column; align-items: center; gap: 8px; cursor: pointer; position: relative; transition: 0.2s; font-weight: 600; color: var(--text-muted); }
.gateway-card:hover { border-color: rgba(255,255,255,0.2); }
.gateway-card.active { border-color: var(--primary); background: rgba(var(--brand-rgb), 0.05); color: var(--text-main); }
.check-icon { position: absolute; top: 12px; right: 12px; color: var(--primary); opacity: 0; transition: 0.2s; }
.gateway-card.active .check-icon { opacity: 1; }
.gateway-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 0.8rem; color: #fff; }
.bkash-icon { background: #e2136e; } .nagad-icon { background: #f37021; } .rocket-icon { background: #8c1562; } .bank-icon { background: #334155; font-size: 1.2rem;}

.instruction-panel { background: rgba(var(--brand-rgb), 0.1); border-left: 4px solid var(--primary); padding: 16px; border-radius: 8px; display: flex; gap: 12px; color: var(--text-main); font-size: 0.9rem; margin-bottom: 24px; line-height: 1.5; }
.instruction-panel i { color: var(--primary); font-size: 1.2rem; }

.input-group label { display: block; font-size: 0.85rem; font-weight: 600; color: var(--text-muted); margin-bottom: 8px; }
.input-wrapper { position: relative; }
.input-wrapper i { position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted); }
.input-wrapper input { width: 100%; background: var(--bg-card); border: 1px solid var(--border-color); color: var(--text-main); padding: 14px 16px 14px 44px; border-radius: 12px; font-size: 1rem; font-family: inherit; outline: none; transition: 0.2s; }
.input-wrapper input:focus { border-color: var(--primary); box-shadow: 0 0 0 4px rgba(var(--brand-rgb), 0.15); }
.status-msg { margin-top: 16px; padding: 12px 16px; border-radius: 8px; display: flex; align-items: center; gap: 10px; font-size: 0.9rem; font-weight: 500; }
.status-msg.success { background: rgba(16, 185, 129, 0.1); color: var(--success); border: 1px solid rgba(16, 185, 129, 0.2); }
.status-msg.error { background: rgba(239, 68, 68, 0.1); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.2); }

.order-summary { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 20px; padding: 24px; display: flex; flex-direction: column; }
.summary-line { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 0.95rem; color: var(--text-muted); }
.summary-line strong { color: var(--text-main); }
.summary-divider { height: 1px; background: var(--border-color); margin: 8px 0 24px; }
.summary-total { display: flex; justify-content: space-between; align-items: center; margin-bottom: 32px; font-size: 1.1rem; font-weight: 600; }
.total-price { font-family: 'Space Grotesk', sans-serif; font-size: 2rem; color: var(--primary); }
.pay-btn { background: linear-gradient(135deg, var(--primary), var(--accent)); color: #fff; border: none; width: 100%; padding: 16px; border-radius: 12px; font-size: 1.05rem; font-weight: 600; cursor: pointer; transition: 0.2s; display: flex; justify-content: center; align-items: center; gap: 10px; box-shadow: 0 4px 15px rgba(var(--brand-rgb), 0.3); margin-bottom: 24px; }
.pay-btn:hover:not(:disabled) { box-shadow: 0 8px 25px rgba(var(--brand-rgb), 0.4); transform: translateY(-2px); }
.pay-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.secure-footer { text-align: center; color: var(--text-muted); font-size: 0.85rem; display: flex; align-items: center; justify-content: center; gap: 8px; }

/* Transitions */
.modal-fade-enter-active, .modal-fade-leave-active { transition: opacity 0.3s, transform 0.3s; }
.modal-fade-enter-from, .modal-fade-leave-to { opacity: 0; transform: scale(0.95); }
</style>
