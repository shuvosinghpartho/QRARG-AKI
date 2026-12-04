<template>
  <footer class="table-pagination" v-if="totalItems > 0" :class="{ 'light-theme': !isDarkTheme }">
    <div class="pagination-info">
      <span>Showing <strong>{{ startRow }}</strong> to <strong>{{ endRow }}</strong> of <strong>{{ totalItems }}</strong> images</span>
    </div>

    <div class="pagination-center">
      <label class="page-size-label">Per page:</label>
      <div class="page-size-select-wrap">
        <select class="page-size-select" :value="pageSize" @change="onSizeChange($event)">
          <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
        </select>
        <i class="fa-solid fa-chevron-down select-chevron"></i>
      </div>
    </div>

    <div class="pagination-controls">
      <button
        class="page-btn"
        :disabled="currentPage <= 1"
        @click="$emit('update:currentPage', currentPage - 1)"
        title="Previous page"
      >
        <i class="fa-solid fa-chevron-left"></i>
      </button>

      <div class="page-numbers">
        <template v-for="(p, idx) in visiblePages" :key="idx">
          <span v-if="p === '...'" class="page-ellipsis">•••</span>
          <button
            v-else
            class="page-btn"
            :class="{ active: currentPage === p }"
            @click="$emit('update:currentPage', p)"
          >
            {{ p }}
          </button>
        </template>
      </div>

      <button
        class="page-btn"
        :disabled="currentPage >= totalPages"
        @click="$emit('update:currentPage', currentPage + 1)"
        title="Next page"
      >
        <i class="fa-solid fa-chevron-right"></i>
      </button>
    </div>
  </footer>
</template>

<script>
export default {
  name: 'ImagePaginationBar',
  props: {
    totalItems: { type: Number, required: true },
    currentPage: { type: Number, required: true },
    pageSize: { type: Number, default: 12 },
    pageSizeOptions: { type: Array, default: () => [12, 24, 48, 96] },
    isDarkTheme: { type: Boolean, default: true }
  },
  emits: ['update:currentPage', 'update:pageSize'],
  computed: {
    totalPages() {
      return Math.ceil(this.totalItems / this.pageSize) || 1
    },
    startRow() {
      return this.totalItems === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1
    },
    endRow() {
      return Math.min(this.currentPage * this.pageSize, this.totalItems)
    },
    visiblePages() {
      const total = this.totalPages
      const current = this.currentPage
      const range = []
      const out = []
      let l
      for (let i = 1; i <= total; i++) {
        if (i === 1 || i === total || (i >= current - 1 && i <= current + 1)) {
          range.push(i)
        }
      }
      for (const i of range) {
        if (l) {
          if (i - l === 2) out.push(l + 1)
          else if (i - l !== 1) out.push('...')
        }
        out.push(i)
        l = i
      }
      return out
    }
  },
  methods: {
    onSizeChange(e) {
      this.$emit('update:pageSize', Number(e.target.value))
      this.$emit('update:currentPage', 1)
    }
  }
}
</script>

<style scoped>
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 18px;
  background: linear-gradient(180deg, rgba(20, 24, 33, 0.88), rgba(13, 17, 23, 0.96));
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  flex-shrink: 0;
  gap: 12px;
  flex-wrap: wrap;
}

.pagination-info { font-size: 0.78rem; color: #94a3b8; }
.pagination-info strong {
  color: #f1f5f9;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  padding: 2px 6px;
  border-radius: 5px;
}

.pagination-center { display: flex; align-items: center; gap: 8px; }
.page-size-label { font-size: 0.75rem; color: #8b949e; font-weight: 600; }
.page-size-select-wrap { position: relative; display: inline-flex; align-items: center; }

.page-size-select {
  appearance: none;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #f1f5f9;
  padding: 5px 26px 5px 10px;
  border-radius: 7px;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.page-size-select option { background: #161b22; color: #f1f5f9; }
.select-chevron { position: absolute; right: 8px; pointer-events: none; font-size: 0.65rem; color: #8b949e; }

.pagination-controls, .page-numbers { display: flex; align-items: center; gap: 4px; }

.page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 7px;
  border-radius: 7px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.09);
  color: #c9d1d9;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
}

.page-btn:hover:not(:disabled) {
  border-color: rgba(0, 240, 255, 0.5);
  color: #00f0ff;
}

.page-btn.active {
  background: linear-gradient(135deg, #00f0ff, #0072ff);
  border-color: transparent;
  color: #050b14;
  font-weight: 700;
}

.page-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.page-ellipsis { color: #64748b; padding: 0 4px; font-size: 0.75rem; }

/* Light theme */
.table-pagination.light-theme {
  background: linear-gradient(180deg, #ffffff, #faf7f1);
  border-top: 1px solid #e2ddd4;
}
.table-pagination.light-theme .pagination-info { color: #6b635c; }
.table-pagination.light-theme .pagination-info strong { color: #14110f; background: #f1ece3; border-color: #e2ddd4; }
.table-pagination.light-theme .page-size-select { background: #fff; border-color: #d3cdc1; color: #2c2825; }
.table-pagination.light-theme .page-size-select option { background: #fff; color: #2c2825; }
.table-pagination.light-theme .page-btn { background: #fff; border-color: #e2ddd4; color: #3d3833; }
.table-pagination.light-theme .page-btn:hover:not(:disabled) { border-color: #2c2825; color: #2c2825; }
.table-pagination.light-theme .page-btn.active { background: linear-gradient(135deg, #2c2825, #2c2825); color: #fff; }
</style>
