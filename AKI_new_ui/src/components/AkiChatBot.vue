<template>
  <div class="aki-chatbot-root">
    <!-- Floating Trigger Button -->
    <div 
      v-if="!isOpen" 
      class="fixed bottom-6 right-6 z-50 animate-fade-in-up"
    >
      <div class="relative group">
        <!-- Ambient pulsating aura -->
        <span class="chat-aura absolute -inset-1.5 rounded-full bg-gradient-to-r from-brand-red via-rose-600 to-amber-500 opacity-70 blur-lg group-hover:opacity-100 transition duration-500 animate-pulse"></span>
        
        <!-- Main trigger button -->
        <button 
          @click="toggleChat"
          class="chat-fab relative w-14 h-14 sm:w-16 sm:h-16 rounded-full border shadow-2xl flex items-center justify-center transition-all duration-300 transform group-hover:scale-105 active:scale-95"
          :class="isLight 
            ? 'bg-white border-gray-200 text-gray-900 hover:border-brand-red/80' 
            : 'bg-[#090a0f] border-white/20 text-white hover:border-brand-red/80'"
          title="AKI-ChatBot"
        >
          <!-- Bot Icon -->
          <div class="chat-avatar w-10 h-10 rounded-full bg-gradient-to-tr from-brand-red via-red-600 to-rose-900 flex items-center justify-center shadow-lg shadow-red-900/60">
            <i class="fa-solid fa-robot text-lg text-white"></i>
          </div>

          <!-- Online Ping Badge -->
          <span class="absolute top-1 right-1 flex h-3.5 w-3.5">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2" :class="isLight ? 'border-white' : 'border-[#090a0f]'"></span>
          </span>
        </button>

        <!-- Floating Welcome Tooltip -->
        <div 
          v-if="showWelcomeBubble"
          class="chat-bubble-hint absolute bottom-full right-0 mb-3 px-4 py-2.5 rounded-2xl shadow-2xl text-xs whitespace-nowrap flex items-center gap-2 cursor-pointer transition-all border"
          :class="isLight 
            ? 'bg-white/95 backdrop-blur-md border-brand-red/40 text-gray-800 hover:border-brand-red' 
            : 'bg-[#0f1017]/95 backdrop-blur-md border-brand-red/40 text-white hover:border-brand-red'"
          @click="toggleChat"
        >
          <span class="w-2 h-2 rounded-full bg-brand-red animate-pulse"></span>
          <span>Need help with <strong>AutoML</strong>? Ask <strong>AKI-ChatBot</strong>!</span>
          <button 
            @click.stop="showWelcomeBubble = false" 
            class="text-gray-400 hover:text-gray-600 ml-1 text-xs"
          >
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Chatbot Window -->
    <transition name="chat-slide">
      <div 
        v-if="isOpen" 
        class="fixed z-50 transition-all duration-300 rounded-3xl overflow-hidden flex flex-col shadow-2xl border chatbot-window"
        :class="[
          isExpanded 
            ? 'bottom-4 right-4 sm:bottom-6 sm:right-6 w-[96vw] sm:w-[680px] h-[780px] max-h-[92vh]' 
            : 'bottom-4 right-4 sm:bottom-6 sm:right-6 w-[94vw] sm:w-[440px] h-[610px] max-h-[88vh]',
          isLight 
            ? 'bg-white/98 border-gray-200 text-gray-900' 
            : 'backdrop-blur-3xl bg-[#08090e]/95 border-white/15 text-white'
        ]"
      >
        <!-- Top Glow Accent Line -->
        <div class="chat-topline h-1 w-full bg-gradient-to-r from-brand-red via-rose-500 to-amber-500 flex-shrink-0"></div>

        <!-- Window Header -->
        <div 
          class="chat-head px-5 py-3.5 border-b flex items-center justify-between backdrop-blur-md flex-shrink-0"
          :class="isLight 
            ? 'bg-gray-50/95 border-gray-200' 
            : 'bg-gradient-to-r from-black/80 via-[#11121a]/80 to-black/80 border-white/10'"
        >
          <div class="flex items-center gap-3">
            <div class="relative">
              <div class="chat-avatar w-10 h-10 rounded-xl bg-gradient-to-br from-brand-red via-red-600 to-rose-900 flex items-center justify-center shadow-lg shadow-red-900/50">
                <i class="fa-solid fa-brain text-white text-base"></i>
              </div>
              <span 
                class="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2"
                :class="isLight ? 'border-gray-50' : 'border-[#08090e]'"
              ></span>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <h3 
                  class="font-display font-bold text-base tracking-tight"
                  :class="isLight ? 'text-gray-900' : 'text-white'"
                >
                  AKI<span class="chat-title-sub text-brand-red">-ChatBot</span>
                </h3>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center gap-1">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Online
                </span>
              </div>
              <p 
                class="text-[11px] mt-0.5"
                :class="isLight ? 'text-gray-500' : 'text-gray-400'"
              >
                AutoML Intelligence & Journey Guide
              </p>
            </div>
          </div>

          <!-- Header Actions -->
          <div 
            class="flex items-center gap-1.5"
            :class="isLight ? 'text-gray-500' : 'text-gray-400'"
          >
            <!-- Expand / Shrink Workstation Mode -->
            <button 
              @click="toggleExpand"
              class="w-8 h-8 rounded-lg flex items-center justify-center transition-all text-xs"
              :class="isLight ? 'hover:bg-gray-200/70 hover:text-gray-900' : 'hover:bg-white/10 hover:text-white'"
              :title="isExpanded ? 'Compact View' : 'Expand View'"
            >
              <i :class="isExpanded ? 'fa-solid fa-compress' : 'fa-solid fa-expand'"></i>
            </button>

            <!-- Reset Chat Button -->
            <button 
              @click="resetChat"
              class="w-8 h-8 rounded-lg flex items-center justify-center transition-all text-xs"
              :class="isLight ? 'hover:bg-gray-200/70 hover:text-gray-900' : 'hover:bg-white/10 hover:text-white'"
              title="Reset Conversation"
            >
              <i class="fa-solid fa-rotate-left"></i>
            </button>

            <!-- Close Button -->
            <button 
              @click="toggleChat"
              class="w-8 h-8 rounded-lg flex items-center justify-center transition-all text-sm ml-1"
              :class="isLight ? 'hover:bg-gray-200/70 hover:text-gray-900' : 'hover:bg-white/10 hover:text-white'"
              title="Close Chat"
            >
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <!-- Messages Area -->
        <div 
          ref="messagesContainer" 
          class="chat-body flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar"
          :class="isLight ? 'bg-[#f8fafc]' : 'bg-[#090a0f]'"
        >
          <!-- Empty State (No pre-existing long welcome text) -->
          <div 
            v-if="messages.length === 0" 
            class="h-full flex flex-col items-center justify-center text-center p-6 my-auto select-none"
          >
            <div class="chat-avatar w-14 h-14 rounded-2xl bg-gradient-to-tr from-brand-red to-red-800 flex items-center justify-center shadow-lg shadow-red-900/30 mb-3.5">
              <i class="fa-solid fa-robot text-white text-2xl"></i>
            </div>
            <h4 
              class="font-display font-bold text-base mb-1"
              :class="isLight ? 'text-gray-900' : 'text-white'"
            >
              AKI-ChatBot
            </h4>
            <p 
              class="text-xs max-w-xs leading-relaxed"
              :class="isLight ? 'text-gray-500' : 'text-gray-400'"
            >
              How can I assist you with your machine learning journey today?
            </p>
          </div>

          <!-- Message List -->
          <div 
            v-for="(msg, index) in messages" 
            :key="index"
            class="flex flex-col"
            :class="msg.sender === 'user' ? 'items-end' : 'items-start'"
          >
            <!-- Sender Tag (Bot only) -->
            <div v-if="msg.sender === 'bot'" class="flex items-center gap-1.5 mb-1 px-1">
              <span class="w-2 h-2 rounded-full bg-brand-red"></span>
              <span 
                class="text-[11px] font-bold"
                :class="isLight ? 'text-gray-800' : 'text-gray-300'"
              >
                AKI-ChatBot
              </span>
            </div>

            <!-- Message Bubble -->
            <div 
              class="max-w-[88%] rounded-2xl px-4 py-3 text-xs leading-relaxed"
              :class="msg.sender === 'user' 
                ? 'chat-bubble-user bg-gradient-to-r from-brand-red to-red-700 text-white rounded-tr-xs shadow-md shadow-red-950/40' 
                : (isLight 
                    ? 'bg-white border border-gray-200 text-gray-800 rounded-tl-xs shadow-sm' 
                    : 'bg-white/[0.04] border border-white/10 text-gray-200 rounded-tl-xs shadow-lg')"
            >
              <!-- Message Text with formatted HTML -->
              <div 
                v-if="msg.sender === 'bot'" 
                class="markdown-content" 
                v-html="formatMarkdown(msg.text)"
              ></div>
              <div v-else class="whitespace-pre-wrap">{{ msg.text }}</div>

              <!-- Message Footer: Time + Copy button -->
              <div 
                class="flex items-center justify-between mt-2 pt-1.5 border-t text-[10px]"
                :class="msg.sender === 'user' 
                  ? 'chat-bubble-user-meta border-white/10 text-red-200' 
                  : (isLight ? 'border-gray-150 text-gray-400' : 'border-white/5 text-gray-500')"
              >
                <span>{{ msg.time }}</span>
                <button 
                  v-if="msg.sender === 'bot'"
                  @click="copyText(msg.text, index)"
                  class="transition-colors flex items-center gap-1 ml-2"
                  :class="isLight ? 'hover:text-gray-900 text-gray-400' : 'hover:text-white text-gray-400'"
                  :title="copiedIndex === index ? 'Copied!' : 'Copy to clipboard'"
                >
                  <i :class="copiedIndex === index ? 'fa-solid fa-check text-green-500' : 'fa-regular fa-copy'"></i>
                  <span>{{ copiedIndex === index ? 'Copied' : 'Copy' }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Loading / Thinking Indicator -->
          <div v-if="isLoading" class="flex items-start gap-2 animate-fade-in">
            <div class="w-7 h-7 rounded-lg bg-brand-red/20 border border-brand-red/40 flex items-center justify-center text-brand-red text-xs mt-0.5">
              <i class="fa-solid fa-robot text-xs"></i>
            </div>
            <div 
              class="px-4 py-3 rounded-2xl rounded-tl-xs border text-xs flex items-center gap-2.5"
              :class="isLight 
                ? 'bg-white border-gray-200 text-gray-600 shadow-sm' 
                : 'bg-white/5 border-white/10 text-gray-400'"
            >
              <span>AKI-ChatBot is analyzing</span>
              <span class="flex gap-1 items-center">
                <span class="w-1.5 h-1.5 rounded-full bg-brand-red animate-bounce" style="animation-delay: 0ms"></span>
                <span class="w-1.5 h-1.5 rounded-full bg-brand-red animate-bounce" style="animation-delay: 150ms"></span>
                <span class="w-1.5 h-1.5 rounded-full bg-brand-red animate-bounce" style="animation-delay: 300ms"></span>
              </span>
            </div>
          </div>
        </div>

        <!-- Quick Prompts Horizontal Pills -->
        <div 
          class="px-4 py-2 border-t overflow-x-auto no-scrollbar flex items-center gap-2 flex-shrink-0"
          :class="isLight ? 'bg-gray-50 border-gray-200' : 'bg-black/40 border-white/5'"
        >
          <button 
            v-for="(chip, idx) in quickChips" 
            :key="idx"
            @click="sendQuickPrompt(chip.prompt)"
            class="chat-chip flex-shrink-0 px-3 py-1.5 rounded-xl border text-[11px] font-medium transition-all duration-200 flex items-center gap-1.5 active:scale-95"
            :class="isLight 
              ? 'bg-white border-gray-200 text-gray-700 hover:text-brand-red hover:bg-red-50 hover:border-brand-red/30 shadow-sm' 
              : 'bg-white/5 border-white/10 text-gray-300 hover:text-white hover:bg-brand-red/20 hover:border-brand-red/40'"
          >
            <span>{{ chip.icon }}</span>
            <span>{{ chip.label }}</span>
          </button>
        </div>

        <!-- Input Bar (Clean without existing text or Gemini footers) -->
        <div 
          class="p-3.5 border-t flex-shrink-0"
          :class="isLight ? 'bg-white border-gray-200' : 'bg-[#07080c]/95 border-white/10'"
        >
          <form @submit.prevent="sendMessage" class="relative flex items-center gap-2">
            <input 
              ref="inputField"
              v-model="inputMessage"
              type="text"
              placeholder=""
              class="chat-input w-full pl-4 pr-11 py-3 rounded-xl border text-xs focus:outline-none focus:border-brand-red transition-all"
              :class="isLight 
                ? 'bg-gray-50 border-gray-200 text-gray-900 focus:bg-white' 
                : 'bg-white/5 border-white/10 text-white focus:bg-white/[0.08]'"
              :disabled="isLoading"
              @keydown.enter.exact.prevent="sendMessage"
            />
            <button 
              type="submit"
              class="chat-send absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-all text-xs"
              :class="canSend 
                ? 'bg-brand-red text-white hover:bg-red-600 shadow-md shadow-red-900/50 cursor-pointer active:scale-95' 
                : (isLight ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-white/5 text-gray-500 cursor-not-allowed')"
              :disabled="!canSend"
              title="Send message"
            >
              <i class="fa-solid fa-paper-plane"></i>
            </button>
          </form>
        </div>
      </div>
    </transition>
  </div>
</template>

<script>
import { askChatBot } from '../api.js'

export default {
  name: 'AkiChatBot',
  data() {
    return {
      isOpen: false,
      isExpanded: false,
      isLight: false,
      showWelcomeBubble: true,
      inputMessage: '',
      isLoading: false,
      copiedIndex: null,
      messages: [],
      quickChips: [
        { icon: '⚡', label: 'Quick Start', prompt: 'How do I start an AutoML project in AKI?' },
        { icon: '🧹', label: 'Preprocessing', prompt: 'What preprocessing features does AKI provide?' },
        { icon: '⚖️', label: 'Classify vs Regress', prompt: 'What is the difference between Classification and Regression in AKI?' },
        { icon: '🤖', label: 'Best Models', prompt: 'Which machine learning models work best for tabular data in AKI?' },
        { icon: '📊', label: 'Metrics Guide', prompt: 'How do I interpret evaluation metrics like Accuracy, F1-Score, and R²?' },
        { icon: '🔮', label: 'Predictions', prompt: 'How does real-time prediction work in AKI?' }
      ]
    }
  },
  computed: {
    canSend() {
      return this.inputMessage.trim().length > 0 && !this.isLoading
    }
  },
  mounted() {
    // Synchronize initial theme state from body / localStorage
    this.checkTheme()

    // Observe body class mutations so when user toggles light/dark on home page, chatbot immediately follows
    this._themeObserver = new MutationObserver(() => {
      this.checkTheme()
    })
    this._themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })

    // Hide welcome tooltip bubble after 12 seconds
    setTimeout(() => {
      this.showWelcomeBubble = false
    }, 12000)
  },
  beforeUnmount() {
    if (this._themeObserver) {
      this._themeObserver.disconnect()
    }
  },
  methods: {
    checkTheme() {
      this.isLight = document.body.classList.contains('light-theme') || localStorage.getItem('aki-theme-v3') === 'light'
    },
    toggleChat() {
      this.isOpen = !this.isOpen
      this.showWelcomeBubble = false
      if (this.isOpen) {
        this.$nextTick(() => {
          this.scrollToBottom()
          if (this.$refs.inputField) {
            this.$refs.inputField.focus()
          }
        })
      }
    },
    toggleExpand() {
      this.isExpanded = !this.isExpanded
      this.scrollToBottom()
    },
    resetChat() {
      this.messages = []
    },
    getCurrentTime() {
      const now = new Date()
      return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    },
    sendQuickPrompt(prompt) {
      this.inputMessage = prompt
      this.sendMessage()
    },
    async sendMessage() {
      const text = this.inputMessage.trim()
      if (!text || this.isLoading) return

      // Add user message
      this.messages.push({
        sender: 'user',
        text,
        time: this.getCurrentTime()
      })

      this.inputMessage = ''
      this.isLoading = true
      this.scrollToBottom()

      try {
        const history = this.messages.map(m => ({ sender: m.sender, text: m.text }))

        // Call backend askChatBot API
        const response = await askChatBot(text, history)

        if (response && response.reply) {
          this.messages.push({
            sender: 'bot',
            text: response.reply,
            time: this.getCurrentTime()
          })
        } else {
          this.handleLocalFallback(text)
        }
      } catch (err) {
        console.warn('Backend API request error, using client-side fallback:', err)
        this.handleLocalFallback(text)
      } finally {
        this.isLoading = false
        this.scrollToBottom()
      }
    },
    handleLocalFallback(queryText) {
      const q = queryText.toLowerCase()
      let reply = ''

      if (q.includes('start') || q.includes('shuru') || q.includes('how to use') || q.includes('guide')) {
        reply = `🚀 **How to start your AKI AutoML Project:**\n\n1. **Upload Dataset**: Navigate to Data Processing, upload your CSV/XLSX file.\n2. **Preprocessing**: Fix Null values, Outliers, SMOTE (if imbalanced), and Categorical Encoding.\n3. **EDA Visualizations**: Check the Correlation matrix and Histograms to understand features.\n4. **Select Problem Type**: Choose **Classification** for categories or **Regression** for continuous numbers.\n5. **Train**: Select features $X$ and target $Y$, choose algorithms like **Random Forest**, and train!\n6. **Predict**: Review Accuracy/R² and test new predictions on the Predict page!`
      } else if (q.includes('preprocess') || q.includes('null') || q.includes('outlier') || q.includes('smote')) {
        reply = `🧹 **AKI Preprocessing Tools:**\n\n- **Rename / Drop Columns**: Clean unwanted IDs.\n- **Null Handle (Numeric & Categorical)**: Impute using Mean/Median/Mode or drop.\n- **Outlier Detection**: Z-Score or IQR bounds.\n- **SMOTE**: Synthetically balances minority classes for classification.\n- **Encoding**: Label or One-Hot encoding for text.\n- **Normalization**: MinMax or StandardScaler.`
      } else if (q.includes('classif') || q.includes('regress')) {
        reply = `⚖️ **Classification vs. Regression:**\n\n- **Classification**: Target $Y$ has distinct labels (e.g. Yes/No, High/Low). Metrics: **Accuracy**, **F1-Score**, **Confusion Matrix**.\n- **Regression**: Target $Y$ has continuous numbers (e.g. House Price, Blood Glucose). Metrics: **$R^2$ Score**, **RMSE**, **MAE**.\n\n⚠️ *Do not select continuous float numbers for Classification.*`
      } else if (q.includes('model') || q.includes('random forest') || q.includes('xgboost')) {
        reply = `🤖 **Supported ML Algorithms in AKI:**\n\n- **Random Forest**: Superb general-purpose ensemble algorithm.\n- **XGBoost & LightGBM**: High-accuracy gradient boosting.\n- **Decision Tree**: Fast and interpretable rules.\n- **Linear & Logistic Regression**: Fast baseline statistical models.\n- **SVM & KNN**: Geometric and distance-based classifiers.\n\nTip: Use **Run Comparison** on the Training page to benchmark multiple models simultaneously!`
      } else {
        reply = `🤖 **AKI-ChatBot:** I'm here to assist with all things AKI AutoML! You can ask me how to clean data, which algorithm to pick, or how to interpret your confusion matrix and test predictions.`
      }

      this.messages.push({
        sender: 'bot',
        text: reply,
        time: this.getCurrentTime()
      })
    },
    copyText(text, index) {
      navigator.clipboard.writeText(text).then(() => {
        this.copiedIndex = index
        setTimeout(() => {
          this.copiedIndex = null
        }, 2000)
      })
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const container = this.$refs.messagesContainer
        if (container) {
          container.scrollTop = container.scrollHeight
        }
      })
    },
    formatMarkdown(text) {
      if (!text) return ''

      let html = text
        // Escape HTML
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')

      // Code blocks ```code```
      const codeBlockBg = this.isLight ? 'bg-gray-100 border-gray-200 text-gray-800' : 'bg-black/50 border-white/10 text-gray-300'
      html = html.replace(/```([\s\S]*?)```/g, `<pre class="${codeBlockBg} border rounded-xl p-3 my-2 overflow-x-auto text-[11px] font-mono"><code>$1</code></pre>`)

      // Inline code `code`
      const inlineCodeBg = this.isLight ? 'bg-red-50 text-brand-red border border-red-200' : 'bg-white/10 text-brand-red'
      html = html.replace(/`([^`]+)`/g, `<code class="px-1.5 py-0.5 rounded ${inlineCodeBg} font-mono text-[11px]">$1</code>`)

      // Bold **text**
      const boldColor = this.isLight ? 'text-gray-900 font-bold' : 'text-white font-semibold'
      html = html.replace(/\*\*([^*]+)\*\*/g, `<strong class="${boldColor}">$1</strong>`)

      // Italic *text*
      const italicColor = this.isLight ? 'text-gray-700 italic' : 'text-gray-300 italic'
      html = html.replace(/\*([^*]+)\*/g, `<em class="${italicColor}">$1</em>`)

      // Table formatting support
      if (html.includes('|')) {
        const lines = html.split('\n')
        let inTable = false
        let tableHtml = ''
        const nonTableLines = []
        const tableBorder = this.isLight ? 'border-gray-200' : 'border-white/10'
        const tableRowBorder = this.isLight ? 'border-b border-gray-200 hover:bg-gray-50' : 'border-b border-white/5 hover:bg-white/[0.02]'
        const tableCellColor = this.isLight ? 'text-gray-800' : 'text-gray-300'

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim()
          if (line.startsWith('|') && line.endsWith('|')) {
            if (!inTable) {
              inTable = true
              tableHtml += `<div class="overflow-x-auto my-2 rounded-xl border ${tableBorder}"><table class="w-full border-collapse text-[10px] text-left">`
            }
            if (line.includes('---')) {
              continue // separator
            }
            const cells = line.split('|').slice(1, -1).map(c => c.trim())
            tableHtml += `<tr class="${tableRowBorder}">`
            cells.forEach(c => {
              tableHtml += `<td class="px-2.5 py-1.5 ${tableCellColor}">${c}</td>`
            })
            tableHtml += '</tr>'
          } else {
            if (inTable) {
              inTable = false
              tableHtml += '</table></div>'
              nonTableLines.push(tableHtml)
              tableHtml = ''
            }
            nonTableLines.push(line)
          }
        }
        if (inTable) {
          tableHtml += '</table></div>'
          nonTableLines.push(tableHtml)
        }
        html = nonTableLines.join('\n')
      }

      // Convert line breaks and bullet points
      const listColor = this.isLight ? 'text-gray-700' : 'text-gray-300'
      html = html.replace(/\n- (.*?)(?=\n|$)/g, `<li class="ml-4 list-disc ${listColor} my-0.5">$1</li>`)
      html = html.replace(/\n\d+\.\s+(.*?)(?=\n|$)/g, `<li class="ml-4 list-decimal ${listColor} my-0.5">$1</li>`)
      html = html.replace(/\n/g, '<br />')

      return html
    }
  }
}
</script>

<style scoped>
/* Transitions */
.chat-slide-enter-active,
.chat-slide-leave-active {
  transition: all 0.35s cubic-bezier(0.16, 1, 0.3, 1);
}

.chat-slide-enter-from,
.chat-slide-leave-to {
  opacity: 0;
  transform: translateY(20px) scale(0.95);
}

/* Custom scrollbars */
.custom-scrollbar::-webkit-scrollbar {
  width: 5px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.02);
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: rgba(255, 59, 48, 0.3);
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 59, 48, 0.6);
}

.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
</style>
