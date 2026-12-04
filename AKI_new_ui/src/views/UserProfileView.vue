<template>
  <div class="user-profile-page" :class="{ 'light-theme': !isDarkTheme }">
    <div class="ambient-mesh"></div>

    <!-- Real-time Toast -->
    <transition name="fade">
      <div v-if="realtimeToast.text" :class="['realtime-toast', realtimeToast.type]">
        <i :class="realtimeToast.type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
        <span>{{ realtimeToast.text }}</span>
      </div>
    </transition>

    <!-- Sidebar -->
    <nav class="sidebar">
      <div class="brand">
        <i class="fa-solid fa-layer-group brand-icon"></i>
        <span>AKI</span>
      </div>
      <div class="nav-menu">
        <a href="#" class="nav-btn" @click.prevent="goToHome" aria-label="Home" title="Home">
          <i class="fa-solid fa-house"></i> <span>Home</span>
        </a>
        <button class="nav-btn" @click="refreshData" aria-label="Refresh" title="Refresh">
          <i class="fa-solid fa-rotate" :class="{ 'spin-anim': isRefreshing }"></i> <span>Refresh</span>
        </button>
        <button class="nav-btn" @click="toggleTheme" title="Toggle Theme" aria-label="Toggle theme">
          <i :class="isDarkTheme ? 'fa-solid fa-sun' : 'fa-solid fa-moon'"></i> 
          <span>{{ isDarkTheme ? 'Light Theme' : 'Dark Theme' }}</span>
        </button>
        <a v-if="isAdmin" href="http://localhost:5001/admin" target="_blank" class="nav-btn admin-nav-btn" aria-label="Admin Panel" title="Admin Panel">
          <i class="fa-solid fa-shield-halved"></i> <span>Admin Panel</span>
        </a>
        <a href="#" class="nav-btn" @click.prevent="logout" aria-label="Logout" title="Logout">
          <i class="fa-solid fa-right-from-bracket"></i> <span>Logout</span>
        </a>
        <a href="#" class="nav-btn" style="margin-top: 20px;" @click.prevent="showAboutModal = true" aria-label="About Us" title="About Us">
          <i class="fa-solid fa-circle-info"></i> <span>About Us</span>
        </a>
        <a href="#" class="nav-btn" @click.prevent="showReportModal = true" aria-label="Report a Problem" title="Report a Problem">
          <i class="fa-solid fa-triangle-exclamation"></i> <span>Report a Problem</span>
        </a>
      </div>
      <div class="sidebar-footer">
        <div class="user-email">{{ userEmail }}</div>
      </div>
    </nav>

    <!-- Main Content -->
    <main class="main-content">

      <!-- Loading State -->
      <div v-if="isLoading" class="loading-overlay">
        <div class="loader-ring"></div>
        <p>Loading your profile...</p>
      </div>

      <template v-else>
        <!-- Notice Box (Global Banner) -->
        <div v-if="developer_info" class="notice-banner">
          <i class="fa-solid fa-circle-exclamation"></i>
          <span>{{ developer_info }}</span>
        </div>

        <!-- Global Announcement from Admin -->
        <div v-if="announcement" class="announcement-banner">
          <i class="fa-solid fa-bullhorn"></i>
          <span>{{ announcement }}</span>
        </div>

        <!-- Top Stats Grid -->
        <div class="dashboard-grid">
          <div class="card stat-card">
            <div class="stat-card-inner">
              <div class="avatar-circle">{{ initials }}</div>
              <div>
                <h1 class="user-name">{{ fullName }}</h1>
                <p class="user-role"><i class="fa-solid fa-briefcase" style="color:var(--brand-red);margin-right:5px;"></i>{{ user.role || 'N/A' }}</p>
                <p class="user-inst"><i class="fa-solid fa-building-columns" style="color:var(--text-muted);margin-right:5px;"></i>{{ user.institution || 'N/A' }}</p>
              </div>
            </div>
          </div>

          <div class="card">
            <div class="kpi-row">
              <div class="kpi-item">
                <div class="kpi-label"><i class="fa-solid fa-folder-open"></i> Project Limit</div>
                <div class="kpi-value">{{ stats.projectLimit }}</div>
              </div>
              <div class="kpi-divider"></div>
              <div class="kpi-item">
                <div class="kpi-label"><i class="fa-solid fa-circle-check" style="color:var(--green);"></i> Remaining</div>
                <div class="kpi-value" :style="{ color: stats.remainingProject <= 0 ? 'var(--brand-red)' : '#3ddc84' }">{{ stats.remainingProject }}</div>
              </div>
            </div>
            <div class="kpi-progress-bar-wrap">
              <div class="kpi-progress-bar" :style="{ width: progressWidth + '%' }"></div>
            </div>
          </div>

          <div class="card info-card">
            <i class="fa-solid fa-heart info-icon"></i>
            <p class="info-text">{{ announcement || 'QRARG operates as a non-profit research organization. Your kind support helps us grow and provide quality AI & ML services.' }}</p>
          </div>
        </div>

        <!-- Bottom Split -->
        <div class="content-split">

          <!-- LEFT: Transaction Card -->
          <div class="donation-card-container">
            <div class="donation-card">
              <div class="donation-header">
                <i class="fa-solid fa-coins"></i>
                <span>Support & Unlock Projects</span>
              </div>

              <div class="donation-body">
                <!-- Package Selector from Admin -->
                <div class="plans-selector" v-if="availablePlans && availablePlans.length > 0">
                  <label class="input-label-custom">Select Package / Plan</label>
                  <div class="plan-pills">
                    <button
                      type="button"
                      v-for="plan in availablePlans"
                      :key="plan.plan_name"
                      class="plan-pill"
                      :class="{ active: selectedPlan && selectedPlan.plan_name === plan.plan_name }"
                      @click="selectPlan(plan)"
                    >
                      <div class="pill-title">{{ plan.plan_name }}</div>
                      <div class="pill-meta">৳{{ plan.price }} · {{ plan.projects }} slot{{ plan.projects > 1 ? 's' : '' }}</div>
                    </button>
                  </div>
                </div>

                <div class="amount-tag">BDT {{ selectedPlan ? selectedPlan.price : '200+' }}</div>
                <p class="donation-info">
                  Send <strong>৳{{ selectedPlan ? selectedPlan.price : 200 }}</strong> via bKash to unlock <strong>{{ selectedPlan ? selectedPlan.projects : 1 }} project slot{{ (selectedPlan ? selectedPlan.projects : 1) > 1 ? 's' : '' }}</strong>. Submit your Transaction ID below.
                </p>

                <div class="payment-detail-card">
                  <div class="payment-row">
                    <i class="fa-solid fa-mobile-screen" style="color:var(--brand-red);"></i>
                    <div>
                      <div class="payment-label">bKash (Personal)</div>
                      <div class="payment-number">+88 01998124416</div>
                    </div>
                  </div>
                </div>

                <div class="input-group-custom">
                  <label class="input-label-custom">Transaction ID</label>
                  <div class="input-wrapper">
                    <i class="fa-solid fa-receipt input-icon"></i>
                    <input
                      type="text"
                      class="form-input-custom"
                      placeholder="Enter last 4 digits or full TX ID"
                      v-model="transactionId"
                      :disabled="submittingTx"
                    >
                  </div>
                </div>

                <button
                  class="btn-submit-tx"
                  @click="submitTransaction"
                  :disabled="submittingTx || !transactionId.trim()"
                >
                  <i class="fa-solid fa-paper-plane" v-if="!submittingTx"></i>
                  <i class="fa-solid fa-spinner spin-anim" v-else></i>
                  {{ submittingTx ? 'Submitting...' : 'Submit Request' }}
                </button>

                <!-- Toast Message -->
                <transition name="fade">
                  <div v-if="txMessage.text" :class="['tx-msg', txMessage.type]">
                    <i :class="txMessage.type === 'success' ? 'fa-solid fa-circle-check' : 'fa-solid fa-triangle-exclamation'"></i>
                    {{ txMessage.text }}
                  </div>
                </transition>
              </div>
            </div>
          </div>

          <!-- RIGHT: Accordion -->
          <div class="accordion-scroll-container">

            <!-- Donation History -->
            <div class="accordion-item" :class="{ 'is-open': expandedSection === 'donation' }">
              <button class="accordion-header" @click="toggleSection('donation')">
                <span><i class="fa-solid fa-clock-rotate-left"></i> Donation History</span>
                <i class="fa-solid fa-chevron-down chevron"></i>
              </button>
              <div class="accordion-body" v-show="expandedSection === 'donation'">
                <div class="body-content">
                  <table class="custom-table">
                    <thead>
                      <tr>
                        <th>Status</th>
                        <th>Plan</th>
                        <th>TX ID</th>
                        <th>Amount</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="donations.length === 0">
                        <td colspan="5" style="text-align:center; color:var(--text-muted); padding:20px;">No donation history yet.</td>
                      </tr>
                      <tr v-for="(donation, index) in donations" :key="index">
                        <td>
                          <span :class="['badge', getDonationBadgeClass(donation)]">
                            <i :class="getDonationIcon(donation)" style="margin-right:3px;"></i>
                            {{ getDonationStatusText(donation) }}
                          </span>
                        </td>
                        <td>{{ donation.plan || 'Standard' }}</td>
                        <td class="tx-id-cell">{{ donation.tx_id || 'N/A' }}</td>
                        <td>{{ donation.price ? '৳' + donation.price : 'N/A' }}</td>
                        <td>{{ formatDate(donation.date_of_requested) }}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <!-- Project Info -->
            <div class="accordion-item" :class="{ 'is-open': expandedSection === 'projectInfo' }">
              <button class="accordion-header" @click="toggleSection('projectInfo')">
                <span><i class="fa-solid fa-folder-tree"></i> My Projects</span>
                <i class="fa-solid fa-chevron-down chevron"></i>
              </button>
              <div class="accordion-body" v-show="expandedSection === 'projectInfo'">
                <div class="body-content">
                  <div v-if="projects.length === 0" style="text-align:center; color:var(--text-muted); padding:20px;">No projects created yet.</div>
                  <div v-else>
                    <label class="input-label-custom">Select Project</label>
                    <select class="custom-select" v-model="selectedProjectId" @change="onProjectChange">
                      <option v-for="p in projects" :key="p._id" :value="p._id">{{ p.project_name }}</option>
                    </select>
                    <div v-if="selectedProjectData" class="project-detail-grid">
                      <div class="detail-box">
                        <div class="detail-label">Project Name</div>
                        <div class="detail-content">{{ selectedProjectData.project_name }}</div>
                      </div>
                      <div class="detail-box">
                        <div class="detail-label">Problem Type</div>
                        <div class="detail-content">{{ selectedProjectData.problem_type }}</div>
                      </div>
                      <div class="detail-box">
                        <div class="detail-label">Description</div>
                        <div class="detail-content">{{ selectedProjectData.description || '—' }}</div>
                      </div>
                      <div class="detail-box">
                        <div class="detail-label">Created</div>
                        <div class="detail-content">{{ formatDate(selectedProjectData.created_at) }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Edit Basic Info -->
            <div class="accordion-item" :class="{ 'is-open': expandedSection === 'editInfo' }">
              <button class="accordion-header" @click="toggleSection('editInfo')">
                <span><i class="fa-solid fa-user-pen"></i> Edit Profile</span>
                <i class="fa-solid fa-chevron-down chevron"></i>
              </button>
              <div class="accordion-body" v-show="expandedSection === 'editInfo'">
                <div class="body-content">
                  <form @submit.prevent="updateProfile">
                    <div class="form-grid">
                      <div class="form-group">
                        <label class="input-label-custom">First Name</label>
                        <input type="text" class="form-input-custom" v-model="editForm.firstName">
                      </div>
                      <div class="form-group">
                        <label class="input-label-custom">Last Name</label>
                        <input type="text" class="form-input-custom" v-model="editForm.lastName">
                      </div>
                      <div class="form-group">
                        <label class="input-label-custom">Date of Birth</label>
                        <input type="text" class="form-input-custom" v-model="editForm.dob" placeholder="YYYY/MM/DD">
                      </div>
                      <div class="form-group">
                        <label class="input-label-custom">Country</label>
                        <input type="text" class="form-input-custom" v-model="editForm.country">
                      </div>
                      <div class="form-group" style="grid-column: span 2;">
                        <label class="input-label-custom">Address</label>
                        <textarea class="form-input-custom" style="height:80px; resize:none;" v-model="editForm.address"></textarea>
                      </div>
                    </div>
                    <button type="submit" class="btn-confirm" :disabled="savingProfile">
                      <i class="fa-solid fa-floppy-disk" v-if="!savingProfile"></i>
                      <i class="fa-solid fa-spinner spin-anim" v-else></i>
                      {{ savingProfile ? 'Saving...' : 'Save Changes' }}
                    </button>
                    <transition name="fade">
                      <div v-if="profileMsg.text" :class="['tx-msg', profileMsg.type]" style="margin-top:10px;">
                        {{ profileMsg.text }}
                      </div>
                    </transition>
                  </form>
                </div>
              </div>
            </div>

          </div>
        </div>
      </template>
    </main>

    <!-- About Modal -->
    <div v-if="showAboutModal" class="modal-overlay" @click.self="showAboutModal = false">
      <div class="modal-box large-box">
        <div class="modal-header">
          <h2><i class="fa-solid fa-layer-group" style="color:var(--brand-red);margin-right:8px;"></i>About AKI</h2>
          <button class="close-btn" @click="showAboutModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <p class="mb-4">AKI (Artificial Kinetic Intelligence) is a comprehensive web application that makes <strong>Machine Learning</strong> and <strong>Data Analysis</strong> more accessible to users from all backgrounds.</p>
          <h3 class="section-title">Key Features</h3>
          <ul class="feature-list">
            <li><strong>Data Preprocessing:</strong> Clean and transform data with one-click actions.</li>
            <li><strong>Visualization:</strong> Generate insightful charts and graphs.</li>
            <li><strong>Automated ML:</strong> Train models without writing a single line of code.</li>
          </ul>
          <p class="footer-note">Thank you for using AKI!</p>
        </div>
      </div>
    </div>

    <!-- Report Modal -->
    <div v-if="showReportModal" class="modal-overlay" @click.self="showReportModal = false">
      <div class="modal-box">
        <div class="modal-header">
          <h2>Report a Problem</h2>
          <button class="close-btn" @click="showReportModal = false">&times;</button>
        </div>
        <div class="modal-body">
          <p style="margin-bottom: 10px; color: var(--text-muted);">Describe your issue or feedback:</p>
          <textarea v-model="reportMessage" class="modal-textarea" placeholder="Enter your message here..."></textarea>
          <button class="btn-submit-tx" style="margin-top:0;" @click="submitReport">
            <i class="fa-solid fa-paper-plane"></i> Send Feedback
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { getUserProfile, updateUserProfile, submitPayment, getProjects, getSettings, getToken, removeToken, getUser } from '../api.js'
import { io } from 'socket.io-client'

export default {
  name: 'UserProfile',
  data() {
    return {
      isLoading: true,
      isRefreshing: false,
      showAboutModal: false,
      showReportModal: false,
      reportMessage: '',
      expandedSection: 'donation',

      // Real User Data from API
      userEmail: '',
      isAdmin: false,
      user: {
        _id: '',
        firstName: '',
        lastName: '',
        role: '',
        institution: '',
        address: '',
        dob: '',
        country: ''
      },
      stats: {
        projectLimit: 0,
        remainingProject: 0
      },
      projects: [],
      donations: [],
      selectedProjectId: '',

      // Dynamic Settings & Plans from Admin
      announcement: '',
      developer_info: '',
      availablePlans: [],
      selectedPlan: null,

      // Transaction
      transactionId: '',
      submittingTx: false,
      txMessage: { text: '', type: '' },

      // Profile Edit
      editForm: {
        firstName: '', lastName: '', dob: '', country: '', address: ''
      },
      savingProfile: false,
      profileMsg: { text: '', type: '' },

      // Realtime Notification
      socket: null,
      realtimeToast: { text: '', type: '' },
      toastTimer: null,

      // Theme State
      isDarkTheme: true
    }
  },
  computed: {
    fullName() {
      return [this.user.firstName, this.user.lastName].filter(Boolean).join(' ') || 'User'
    },
    initials() {
      const fn = this.user.firstName?.[0] || ''
      const ln = this.user.lastName?.[0] || ''
      return (fn + ln).toUpperCase() || 'U'
    },
    selectedProjectData() {
      return this.projects.find(p => p._id === this.selectedProjectId) || null
    },
    progressWidth() {
      if (!this.stats.projectLimit) return 0
      const used = (this.projects || []).length
      return Math.max(0, Math.min(100, (used / this.stats.projectLimit) * 100))
    }
  },
  async mounted() {
    if (!getToken()) { this.$router.push('/signin'); return }
    const localUser = getUser()
    if (localUser) {
      this.isAdmin = localUser.role === 'admin' || !!localUser.isAdmin
    }
    
    // Theme Preference
    const saved = localStorage.getItem('aki-theme-v3');
    if (saved !== null) {
      this.isDarkTheme = saved === 'dark';
    } else {
      this.isDarkTheme = true;
      localStorage.setItem('aki-theme-v3', 'dark');
    }

    await this.loadData()
    this.initSocket()
  },
  beforeUnmount() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
    if (this.toastTimer) clearTimeout(this.toastTimer)
  },
  methods: {
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme;
      localStorage.setItem('aki-theme-v3', this.isDarkTheme ? 'dark' : 'light');
    },
    initSocket() {
      try {
        this.socket = io('http://localhost:5001')
        this.socket.on('paymentApproved', (data) => {
          if (data.userId === this.user._id || data.email === this.userEmail) {
            this.showRealtimeToast(`🎉 Payment verified! ${data.projects_granted} project slot(s) added to your account.`, 'success')
            this.loadData(true)
          }
        })
        this.socket.on('paymentRejected', (data) => {
          if (data.userId === this.user._id || data.email === this.userEmail) {
            this.showRealtimeToast('❌ Your payment request was rejected by admin. Please check your TX ID.', 'error')
            this.loadData(true)
          }
        })
        this.socket.on('userSlotsUpdated', (data) => {
          if (data.userId === this.user._id || data.email === this.userEmail) {
            this.showRealtimeToast(`⚡ Admin updated your project slots. You now have ${data.no_of_projects} slot(s).`, 'success')
            this.loadData(true)
          }
        })
        this.socket.on('settingsUpdated', (data) => {
          if (data.announcement !== undefined) this.announcement = data.announcement
          if (data.developer_info !== undefined) this.developer_info = data.developer_info
          if (data.plans) this.availablePlans = data.plans
        })
      } catch (e) {
        console.warn('Socket connection error in UserProfileView:', e)
      }
    },
    showRealtimeToast(text, type = 'success') {
      this.realtimeToast = { text, type }
      if (this.toastTimer) clearTimeout(this.toastTimer)
      this.toastTimer = setTimeout(() => {
        this.realtimeToast = { text: '', type: '' }
      }, 7000)
    },
    async loadData(silent = false) {
      try {
        if (!silent) this.isLoading = true
        const [profileRes, projectsRes, settingsRes] = await Promise.all([
          getUserProfile(),
          getProjects(),
          getSettings().catch(() => null)
        ])

        this.projects = projectsRes.projects || []
        if (this.projects.length > 0 && !this.selectedProjectId) {
          this.selectedProjectId = this.projects[0]._id
        }

        this.populateFromProfile(profileRes.user)

        if (settingsRes) {
          this.announcement = settingsRes.announcement || ''
          this.developer_info = settingsRes.developer_info || ''
          this.availablePlans = settingsRes.plans || []
          if (!this.selectedPlan && this.availablePlans.length > 0) {
            this.selectedPlan = this.availablePlans[0]
          }
        }
      } catch (err) {
        console.error('Failed to load profile:', err.message)
      } finally {
        if (!silent) this.isLoading = false
      }
    },
    populateFromProfile(u) {
      if (!u) return
      this.user._id = u._id || ''
      this.userEmail = u.email || ''
      this.isAdmin = u.role === 'admin' || !!u.isAdmin
      this.user.firstName = u.basic?.first_name || ''
      this.user.lastName = u.basic?.last_name || ''
      this.user.role = u.basic?.role || ''
      this.user.institution = u.basic?.institution || ''
      this.user.address = u.basic?.address || ''
      this.user.dob = u.basic?.dob || ''
      this.user.country = u.basic?.country || ''

      // Stats: projectLimit is total capacity = created projects + remaining slots
      const createdCount = (this.projects || []).length
      const remaining = u.usage?.no_of_projects ?? 0
      this.stats.projectLimit = Math.max(3, createdCount + remaining)
      this.stats.remainingProject = remaining

      // Donations
      this.donations = (u.payment_history || []).slice().reverse()

      // Edit form pre-fill
      this.editForm.firstName = this.user.firstName
      this.editForm.lastName = this.user.lastName
      this.editForm.address = this.user.address
      this.editForm.country = this.user.country
      this.editForm.dob = this.user.dob ? this.user.dob.slice(0, 10) : ''
    },
    selectPlan(plan) {
      this.selectedPlan = plan
    },
    getDonationStatus(donation) {
      if (donation.status) return donation.status
      if (donation.request_handled && donation.date_of_access) return 'approved'
      if (donation.request_handled && !donation.date_of_access && Number(donation.price) > 0) return 'rejected'
      return donation.request_handled ? 'approved' : 'pending'
    },
    getDonationBadgeClass(donation) {
      const s = this.getDonationStatus(donation)
      if (s === 'approved') return 'badge-green'
      if (s === 'rejected') return 'badge-red'
      return 'badge-pending'
    },
    getDonationStatusText(donation) {
      const s = this.getDonationStatus(donation)
      if (s === 'approved') return 'Approved'
      if (s === 'rejected') return 'Rejected'
      return 'Pending'
    },
    getDonationIcon(donation) {
      const s = this.getDonationStatus(donation)
      if (s === 'approved') return 'fa-solid fa-circle-check'
      if (s === 'rejected') return 'fa-solid fa-circle-xmark'
      return 'fa-solid fa-clock'
    },
    async refreshData() {
      this.isRefreshing = true
      await this.loadData()
      this.isRefreshing = false
    },
    onProjectChange() {
      // handled via computed
    },
    toggleSection(name) {
      this.expandedSection = this.expandedSection === name ? null : name
    },
    goToHome() { this.$router.push('/') },
    logout() { removeToken(); this.$router.push('/signin') },

    // ─── SUBMIT TRANSACTION ──────────────────────────────────────────────────
    async submitTransaction() {
      if (!this.transactionId.trim()) return
      this.submittingTx = true
      this.txMessage = { text: '', type: '' }

      const planName = this.selectedPlan?.plan_name || 'Donation'
      const price = this.selectedPlan?.price ?? 200
      const projects = this.selectedPlan?.projects ?? 1

      try {
        await submitPayment({
          plan: planName,
          price,
          projects,
          tx_id: this.transactionId.trim()
        })
        this.txMessage = {
          text: '✅ Request submitted! Admin will verify and approve shortly.',
          type: 'success'
        }
        this.transactionId = ''
        // Reload donations list
        await this.loadData(true)
      } catch (err) {
        this.txMessage = {
          text: '❌ ' + (err.message || 'Failed to submit. Please try again.'),
          type: 'error'
        }
      } finally {
        this.submittingTx = false
        setTimeout(() => { this.txMessage = { text: '', type: '' } }, 6000)
      }
    },

    // ─── UPDATE PROFILE ───────────────────────────────────────────────────────
    async updateProfile() {
      this.savingProfile = true
      this.profileMsg = { text: '', type: '' }
      try {
        await updateUserProfile({
          first_name: this.editForm.firstName,
          last_name: this.editForm.lastName,
          dob: this.editForm.dob,
          country: this.editForm.country,
          address: this.editForm.address
        })
        this.profileMsg = { text: '✅ Profile updated successfully!', type: 'success' }
        await this.loadData(true)
      } catch (err) {
        this.profileMsg = { text: '❌ ' + (err.message || 'Update failed.'), type: 'error' }
      } finally {
        this.savingProfile = false
        setTimeout(() => { this.profileMsg = { text: '', type: '' } }, 5000)
      }
    },

    submitReport() {
      if (!this.reportMessage.trim()) return
      alert('Feedback sent! Thank you.')
      this.reportMessage = ''
      this.showReportModal = false
    },

    formatDate(d) {
      if (!d) return '—'
      return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    }
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Inter:wght@300;400;500;600&display=swap');

.user-profile-page {
  --bg-body: #050505;
  --bg-sidebar: #08080a;
  --bg-card: rgba(16, 16, 20, 0.8);
  --bg-input: #121215;
  --text-main: #f2f2f4;
  --text-muted: #8b8b95;
  --brand-red: #FF3B30;
  --brand-red-dim: rgba(255, 59, 48, 0.12);
  --border: rgba(255, 255, 255, 0.07);
  --green: #3ddc84;

  font-family: 'Inter', sans-serif;
  background-color: var(--bg-body);
  color: var(--text-main);
  height: 100vh; height: 100dvh;
  overflow: hidden;
  display: flex;
  position: relative;
}


.user-profile-page.light-theme {
  --bg-body: #f5f1ea;
  --bg-sidebar: #ffffff;
  --bg-card: #ffffff;
  --bg-input: #faf7f1;
  --text-main: #2c2825;
  --text-muted: #6b635c;
  --brand-red: #2c2825;
  --brand-red-dim: rgba(20, 17, 15, 0.12);
  --border: #e2ddd4;
  --green: #10b981;
}

/* Base Light Theme Adjustments */
.user-profile-page.light-theme .brand { color: #14110f; font-weight: 700; }
.user-profile-page.light-theme .nav-btn { color: #6b635c; font-weight: 500; }
.user-profile-page.light-theme .nav-btn:hover { background: #faf7f1; color: #2c2825; }
.user-profile-page.light-theme .nav-btn.active { background: #f3ede3; color: #2c2825; border-right: 3px solid #2c2825; }
.user-profile-page.light-theme .user-email { color: #4f4842; border-top-color: var(--border); font-weight: 600;}
.user-profile-page.light-theme .stat-card { box-shadow: 0 4px 15px rgba(0,0,0,0.03); background: linear-gradient(135deg, #ffffff 0%, #faf7f1 100%); border-left: 4px solid #2c2825; }
.user-profile-page.light-theme .avatar-circle { background: linear-gradient(135deg, #2c2825 0%, #14110f 100%); box-shadow: 0 4px 12px rgba(20, 17, 15, 0.3); color: #fff;}
.user-profile-page.light-theme .card { box-shadow: 0 4px 20px rgba(0,0,0,0.04); border: 1px solid var(--border); border-radius: 16px; background: #ffffff; }

/* Sidebar */
.user-profile-page.light-theme .sidebar { box-shadow: 2px 0 12px rgba(0,0,0,0.03); border-right: 1px solid var(--border); }
.user-profile-page.light-theme .main-content { background-color: var(--bg-body); }

/* Banners */
.user-profile-page.light-theme .notice-banner { background: #f3ede3; border-left: 4px solid #2c2825; color: #2c2825; }
.user-profile-page.light-theme .announcement-banner { background: #fdf2f8; border-left: 4px solid #db2777; color: #831843; }

/* Transaction Form */
.user-profile-page.light-theme .tx-input { background: #faf7f1; border: 1px solid #d3cdc1; color: #2c2825; border-radius: 8px; }
.user-profile-page.light-theme .tx-input:focus { border-color: #2c2825; box-shadow: 0 0 0 3px rgba(20, 17, 15, 0.15); background: #ffffff; }
.user-profile-page.light-theme .custom-select { background-color: #faf7f1; border-color: #d3cdc1; color: #2c2825; }
.user-profile-page.light-theme .plan-price { background: #e0e7ff; color: #4338ca; }
.user-profile-page.light-theme .btn-submit-tx { background: linear-gradient(135deg, #2c2825 0%, #14110f 100%); color: #ffffff; box-shadow: 0 4px 12px rgba(20, 17, 15, 0.25); border: none; }
.user-profile-page.light-theme .btn-submit-tx:hover { box-shadow: 0 6px 16px rgba(20, 17, 15, 0.35); transform: translateY(-1px); }

/* Accordion */
.user-profile-page.light-theme .accordion-header { background: #faf7f1; border-bottom: 1px solid #e2ddd4; color: #3d3833; }
.user-profile-page.light-theme .accordion-header:hover { background: #f1ece3; }
.user-profile-page.light-theme .accordion-item { border: 1px solid #e2ddd4; }

/* Table */
.user-profile-page.light-theme .table-header { background: #f1ece3; border-bottom: 2px solid #e2ddd4; color: #4f4842; }
.user-profile-page.light-theme .row-item { border-bottom: 1px solid #e2ddd4; }
.user-profile-page.light-theme .row-item:hover { background: #faf7f1; }
.user-profile-page.light-theme .amount-tag { background: #dcfce7; color: #166534; }

/* Badges */
.user-profile-page.light-theme .badge-green { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
.user-profile-page.light-theme .badge-pending { background: #fef9c3; color: #854d0e; border: 1px solid #fef08a; }
.user-profile-page.light-theme .badge-red { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }

/* Forms */
.user-profile-page.light-theme .edit-input { background: #faf7f1; border: 1px solid #d3cdc1; color: #2c2825; }
.user-profile-page.light-theme .edit-input:focus { border-color: #2c2825; box-shadow: 0 0 0 3px rgba(20, 17, 15, 0.15); background: #ffffff; }
.user-profile-page.light-theme .btn-save { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: #fff; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.25); }

/* Modals */
.user-profile-page.light-theme .modal-overlay { background: rgba(20, 17, 15, 0.5); backdrop-filter: blur(4px); }
.user-profile-page.light-theme .modal-content { background: #ffffff; border: 1px solid var(--border); box-shadow: 0 20px 40px rgba(0,0,0,0.1); color: #2c2825; }
.user-profile-page.light-theme .modal-header h2 { color: #14110f; }
.user-profile-page.light-theme .close-btn { color: #a39a90; }
.user-profile-page.light-theme .close-btn:hover { background: #f1ece3; color: #ef4444; }

.ambient-mesh {
  position: fixed;
  top: 0; left: 0; width: 100%; height: 100%;
  z-index: 0;
  background:
    radial-gradient(circle at 5% 15%, rgba(255, 59, 48, 0.07), transparent 35%),
    radial-gradient(circle at 95% 85%, rgba(255, 59, 48, 0.04), transparent 35%);
  pointer-events: none;
}

/* ── LOADING ── */
.loading-overlay {
  position: absolute; inset: 0; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 16px; color: var(--text-muted);
}
.loader-ring {
  width: 44px; height: 44px; border-radius: 50%;
  border: 3px solid rgba(255,59,48,0.15);
  border-top-color: var(--brand-red);
  animation: spin 0.9s linear infinite;
}

/* ── SIDEBAR ── */
.sidebar {
  width: 240px;
  background: var(--bg-sidebar);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
  flex-shrink: 0;
  height: 100vh; height: 100dvh;
  z-index: 100;
  position: relative;
}

.brand {
  display: flex; align-items: center; gap: 10px;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 20px; font-weight: 800; letter-spacing: 0.5px;
  color: var(--brand-red);
  padding: 12px 10px; border-bottom: 1px solid var(--border);
  margin-bottom: 24px;
}
.brand-icon { font-size: 18px; }

.nav-menu { display: flex; flex-direction: column; gap: 6px; flex: 1; }
.nav-btn {
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-muted);
  padding: 11px 14px; border-radius: 8px; text-align: left; cursor: pointer;
  text-decoration: none; font-size: 0.88rem; font-weight: 500;
  display: flex; align-items: center; gap: 10px;
  transition: all 0.15s ease;
}
.nav-btn:hover {
  border-color: var(--border);
  color: var(--text-main);
  background: rgba(255,255,255,0.03);
}
.nav-btn:hover i { color: var(--brand-red); }

.sidebar-footer {
  padding-top: 16px; border-top: 1px solid var(--border);
  margin-top: auto;
}
.user-email { font-size: 0.75rem; color: var(--text-muted); word-break: break-all; }

/* ── MAIN CONTENT ── */
.main-content {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
  padding: 24px 28px;
  height: 100vh; height: 100dvh;
  overflow: hidden;
  position: relative;
}

/* ── TOP STATS GRID ── */
.dashboard-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr 1.4fr;
  gap: 16px;
  margin-bottom: 16px;
  flex-shrink: 0;
}

.card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
  backdrop-filter: blur(12px);
}

.stat-card { display: flex; align-items: center; }
.stat-card-inner { display: flex; align-items: center; gap: 16px; }
.avatar-circle {
  width: 52px; height: 52px; border-radius: 50%; flex-shrink: 0;
  background: var(--brand-red-dim); border: 2px solid rgba(255,59,48,0.3);
  display: flex; align-items: center; justify-content: center;
  font-family: 'Space Grotesk', sans-serif; font-weight: 700;
  font-size: 18px; color: var(--brand-red);
}
.user-name { font-family: 'Space Grotesk', sans-serif; font-size: 1.1rem; font-weight: 700; color: var(--text-main); margin-bottom: 4px; }
.user-role { color: var(--text-muted); font-size: 0.78rem; margin-bottom: 3px; }
.user-inst { font-size: 0.78rem; color: var(--text-muted); }

/* KPI Row */
.kpi-row { display: flex; align-items: center; gap: 0; height: 70px; }
.kpi-item { flex: 1; text-align: center; }
.kpi-label { font-size: 0.7rem; color: var(--text-muted); margin-bottom: 6px; display: flex; align-items: center; justify-content: center; gap: 5px; }
.kpi-value { font-family: 'Space Grotesk', sans-serif; font-size: 2rem; font-weight: 700; color: var(--text-main); }
.kpi-divider { width: 1px; height: 40px; background: var(--border); flex-shrink: 0; }
.kpi-progress-bar-wrap { margin-top: 12px; background: rgba(255,255,255,0.06); border-radius: 4px; height: 4px; overflow: hidden; }
.kpi-progress-bar { height: 100%; background: linear-gradient(90deg, var(--brand-red), #ff6b5b); border-radius: 4px; transition: width 0.6s ease; }

/* Info Card */
.info-card { display: flex; flex-direction: column; gap: 8px; }
.info-icon { color: var(--brand-red); font-size: 16px; }
.info-text { font-size: 0.78rem; color: var(--text-muted); line-height: 1.55; }

/* ── BOTTOM SPLIT ── */
.content-split {
  flex-grow: 1; min-height: 0;
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 16px;
  padding-bottom: 8px;
}

/* ── DONATION CARD ── */
.donation-card-container { height: 100%; overflow-y: auto; scrollbar-width: thin; scrollbar-color: #222 transparent; }
.donation-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px;
  overflow: hidden;
}
.donation-header {
  background: linear-gradient(135deg, rgba(255,59,48,0.15), rgba(255,59,48,0.05));
  border-bottom: 1px solid rgba(255,59,48,0.15);
  padding: 14px 18px;
  display: flex; align-items: center; gap: 10px;
  font-family: 'Space Grotesk', sans-serif;
  font-weight: 600; font-size: 0.9rem; color: var(--brand-red);
}
.donation-body { padding: 18px; }
.amount-tag {
  display: inline-block; background: var(--brand-red-dim); color: var(--brand-red);
  border: 1px solid rgba(255,59,48,0.25); padding: 4px 12px; border-radius: 20px;
  font-size: 0.78rem; font-weight: 600; margin-bottom: 12px;
}
.donation-info { font-size: 0.82rem; color: var(--text-muted); margin-bottom: 14px; line-height: 1.5; }

.payment-detail-card {
  background: #0a0a0c; border: 1px solid var(--border);
  border-radius: 8px; padding: 12px; margin-bottom: 16px;
}
.payment-row { display: flex; align-items: center; gap: 12px; }
.payment-label { font-size: 0.7rem; color: var(--text-muted); }
.payment-number { font-size: 0.88rem; font-weight: 600; color: var(--text-main); font-family: monospace; }

.input-group-custom { margin-bottom: 14px; }
.input-label-custom { display: block; font-size: 0.72rem; color: var(--text-muted); margin-bottom: 6px; letter-spacing: 0.3px; text-transform: uppercase; }
.input-wrapper { position: relative; }
.input-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--text-muted); font-size: 13px; }
.form-input-custom {
  width: 100%; background: var(--bg-input); border: 1px solid var(--border);
  color: var(--text-main); padding: 10px 12px 10px 34px; border-radius: 8px; outline: none;
  font-size: 0.88rem; transition: border-color 0.2s;
}
.form-input-custom:focus { border-color: var(--brand-red); }
.form-input-custom::placeholder { color: var(--text-muted); }
.form-input-custom:disabled { opacity: 0.5; }

.btn-submit-tx {
  width: 100%; padding: 11px; border-radius: 8px; border: none; cursor: pointer;
  background: linear-gradient(135deg, #FF4F44, #FF3B30);
  color: white; font-weight: 600; font-size: 0.88rem;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  transition: all 0.2s; margin-top: 4px;
  box-shadow: 0 4px 14px rgba(255,59,48,0.25);
}
.btn-submit-tx:hover:not(:disabled) { box-shadow: 0 6px 20px rgba(255,59,48,0.4); transform: translateY(-1px); }
.btn-submit-tx:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

.tx-msg {
  margin-top: 12px; padding: 10px 12px; border-radius: 8px; font-size: 0.82rem;
  display: flex; align-items: flex-start; gap: 8px; line-height: 1.4;
}
.tx-msg.success { background: rgba(61,220,132,0.1); border: 1px solid rgba(61,220,132,0.25); color: #3ddc84; }
.tx-msg.error { background: rgba(255,59,48,0.1); border: 1px solid rgba(255,59,48,0.25); color: #ff8a83; }

/* ── ACCORDION ── */
.accordion-scroll-container {
  height: 100%; overflow-y: auto; padding-right: 2px;
  display: flex; flex-direction: column; gap: 10px;
  scrollbar-width: thin; scrollbar-color: #1a1a1e transparent;
}

.accordion-item {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 12px; overflow: hidden;
  flex-shrink: 0; transition: border-color 0.2s;
}
.accordion-item.is-open { border-color: rgba(255, 59, 48, 0.2); }

.accordion-header {
  width: 100%; display: flex; justify-content: space-between; align-items: center;
  padding: 14px 18px; background: transparent; border: none; color: var(--text-muted);
  font-size: 0.88rem; font-weight: 500; cursor: pointer; transition: all 0.15s;
  gap: 10px;
}
.accordion-header:hover { color: var(--text-main); background: rgba(255,255,255,0.02); }
.accordion-header span { display: flex; align-items: center; gap: 8px; }
.accordion-item.is-open .accordion-header { color: var(--brand-red); background: var(--brand-red-dim); }

.chevron { font-size: 0.75rem; transition: transform 0.3s ease; flex-shrink: 0; }
.accordion-item.is-open .chevron { transform: rotate(180deg); }

.accordion-body { border-top: 1px solid var(--border); }
.body-content { padding: 18px; }

/* Tables */
.custom-table { width: 100%; border-collapse: collapse; font-size: 0.82rem; }
.custom-table th { padding: 8px 10px; color: var(--text-muted); font-weight: 500; border-bottom: 1px solid var(--border); font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.3px; }
.custom-table td { padding: 10px; border-bottom: 1px solid var(--border); color: var(--text-main); vertical-align: middle; }
.custom-table tr:last-child td { border-bottom: none; }

.badge { padding: 3px 9px; border-radius: 20px; font-size: 0.7rem; font-weight: 600; display: inline-flex; align-items: center; }
.badge-green { background: rgba(61,220,132,0.12); color: #3ddc84; }
.badge-pending { background: rgba(242,193,78,0.12); color: #f2c14e; }
.badge-red { background: rgba(255,59,48,0.15); color: #ff3b30; }
.tx-id-cell { font-family: monospace; font-size: 0.8rem; color: #f2c14e; }

/* Announcement Banner */
.announcement-banner {
  margin-bottom: 20px; padding: 12px 18px; border-radius: 10px;
  background: rgba(255, 59, 48, 0.08); border: 1px solid rgba(255, 59, 48, 0.25);
  color: #f5f5f8; font-size: 0.88rem; display: flex; align-items: center; gap: 12px;
}
.announcement-banner i { color: var(--brand-red); font-size: 1.1rem; flex-shrink: 0; }

.notice-banner {
  margin-bottom: 12px; padding: 10px 16px; border-radius: 10px;
  background: rgba(79, 168, 255, 0.1); border: 1px solid rgba(79, 168, 255, 0.3);
  color: #e6f4ff; font-size: 0.85rem; display: flex; align-items: center; gap: 12px;
}
.notice-banner i { color: #4fa8ff; font-size: 1rem; flex-shrink: 0; }

/* Plan Selector */
.plans-selector { margin-bottom: 14px; }
.plan-pills { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 8px; margin-top: 6px; }
.plan-pill {
  background: rgba(255, 255, 255, 0.03); border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 8px; padding: 8px 10px; cursor: pointer; text-align: left;
  transition: all 0.2s; color: var(--text-muted);
}
.plan-pill:hover { border-color: var(--brand-red); background: rgba(255, 59, 48, 0.04); }
.plan-pill.active { background: rgba(255, 59, 48, 0.12); border-color: var(--brand-red); color: white; }
.pill-title { font-size: 0.78rem; font-weight: 600; color: var(--text-main); }
.pill-meta { font-size: 0.7rem; color: var(--text-muted); margin-top: 2px; }
.plan-pill.active .pill-meta { color: #fca5a5; font-weight: 500; }

.admin-nav-btn {
  background: rgba(255, 59, 48, 0.1) !important;
  border: 1px solid rgba(255, 59, 48, 0.3) !important;
  color: #ff3b30 !important;
  font-weight: 600 !important;
}
.admin-nav-btn:hover { background: rgba(255, 59, 48, 0.2) !important; }

.realtime-toast {
  position: fixed; top: 24px; right: 24px; z-index: 9999;
  padding: 14px 20px; border-radius: 10px; font-size: 0.88rem; font-weight: 500;
  display: flex; align-items: center; gap: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.5);
  border: 1px solid rgba(255,255,255,0.1); backdrop-filter: blur(8px);
}
.realtime-toast.success { background: #0c2317; border-color: rgba(61,220,132,0.3); color: #3ddc84; }
.realtime-toast.error { background: #2b0d0c; border-color: rgba(255,59,48,0.3); color: #ff8a83; }

/* Project Detail */
.custom-select {
  width: 100%; padding: 9px 12px; background: var(--bg-input);
  border: 1px solid var(--border); color: var(--text-main); border-radius: 8px; cursor: pointer;
  font-size: 0.85rem; margin-bottom: 14px; outline: none;
}
.custom-select:focus { border-color: var(--brand-red); }
.project-detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.detail-box { background: rgba(255,59,48,0.04); border: 1px solid rgba(255,59,48,0.1); padding: 12px; border-radius: 8px; }
.detail-label { color: var(--brand-red); font-size: 0.7rem; font-weight: 600; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.3px; }
.detail-content { color: var(--text-main); font-size: 0.85rem; }

/* Form */
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; }
.form-group { display: flex; flex-direction: column; gap: 4px; }
.btn-confirm {
  background: transparent; border: 1px solid var(--border); color: var(--text-main);
  padding: 10px 22px; border-radius: 8px; cursor: pointer; transition: all 0.2s;
  font-size: 0.85rem; font-weight: 500; display: inline-flex; align-items: center; gap: 7px;
}
.btn-confirm:hover:not(:disabled) { border-color: var(--brand-red); background: var(--brand-red-dim); color: var(--brand-red); }
.btn-confirm:disabled { opacity: 0.5; cursor: not-allowed; }

/* Modals */
.modal-overlay {
  position: fixed; top: 0; left: 0; width: 100%; height: 100%;
  background: rgba(0, 0, 0, 0.7); backdrop-filter: blur(6px);
  z-index: 1000; display: flex; justify-content: center; align-items: center; padding: 20px;
}
.modal-box {
  background: #0a0a0d; border: 1px solid #1e1e24;
  border-radius: 12px; width: 100%; max-width: 500px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.6); animation: modalPop 0.25s ease-out;
}
.large-box { max-width: 660px; }
.modal-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 16px 20px; border-bottom: 1px solid #1e1e24;
}
.modal-header h2 { font-size: 1.05rem; font-weight: 600; color: var(--text-main); }
.close-btn { background: none; border: none; color: var(--text-muted); font-size: 1.4rem; cursor: pointer; line-height: 1; }
.close-btn:hover { color: var(--brand-red); }
.modal-body { padding: 22px; font-size: 0.9rem; color: var(--text-muted); line-height: 1.6; }
.mb-4 { margin-bottom: 1.2rem; }
.section-title { font-size: 0.9rem; color: var(--text-main); margin-bottom: 8px; font-weight: 600; }
.feature-list { list-style: disc; padding-left: 18px; margin-bottom: 1.2rem; }
.feature-list li { margin-bottom: 6px; }
.footer-note { font-weight: 600; color: var(--text-main); margin-top: 16px; }
.modal-textarea {
  width: 100%; height: 110px; background: #111114; border: 1px solid #222228;
  border-radius: 8px; padding: 12px; color: var(--text-main); resize: none; font-family: inherit;
  margin-bottom: 14px; font-size: 0.88rem;
}
.modal-textarea:focus { border-color: var(--brand-red); outline: none; }

/* Animations */
@keyframes modalPop { from { opacity: 0; transform: scale(0.95) translateY(-10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
@keyframes spin { to { transform: rotate(360deg); } }
.spin-anim { animation: spin 0.9s linear infinite; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.35s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

/* Responsive */
/* Payment card — light theme (was a black box with unreadable text) */
.user-profile-page.light-theme .payment-detail-card { background: #faf7f1; border-color: #e2ddd4; }
.user-profile-page.light-theme .payment-number { color: #14110f; }

@media (max-width: 1100px) {
  .user-profile-page { height: auto; min-height: 100vh; min-height: 100dvh; overflow: visible; flex-direction: column; }
  .main-content { height: auto; overflow: visible; padding: 16px; padding-bottom: calc(24px + env(safe-area-inset-bottom, 0px)); }
  .dashboard-grid { grid-template-columns: 1fr; }
  .content-split { grid-template-columns: 1fr; display: flex; flex-direction: column; }
  .accordion-scroll-container { overflow: visible; height: auto; }

  /* Sidebar becomes a sticky top navigation bar (it used to be hidden, leaving no Home/Theme/Logout on phones) */
  .sidebar {
    position: sticky; top: 0; z-index: 60;
    width: 100%; height: auto;
    flex-direction: row; align-items: center; gap: 10px;
    padding: calc(10px + env(safe-area-inset-top, 0px)) 14px 10px;
    border-right: 0; border-bottom: 1px solid var(--border);
    backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
  }
  .brand { margin: 0; padding: 0 6px 0 0; border-bottom: 0; flex-shrink: 0; }
  .nav-menu {
    flex: 1; min-width: 0;
    display: flex; flex-direction: row; justify-content: flex-end; gap: 4px;
    overflow-x: auto; scrollbar-width: none;
  }
  .nav-menu::-webkit-scrollbar { display: none; }
  .nav-btn { flex-shrink: 0; margin-top: 0 !important; padding: 9px 12px; white-space: nowrap; }
  .sidebar-footer { display: none; }
}
@media (max-width: 640px) {
  .nav-btn span { display: none; }
  .nav-btn { width: 40px; height: 40px; padding: 0; justify-content: center; border-radius: 12px; }
  .main-content { padding: 12px; }
}
</style>