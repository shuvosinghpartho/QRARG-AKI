const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

// 1. Add Pagination State
if (!content.includes('currentPageBefore')) {
  content = content.replace(
    'const afterRows = ref([]);',
    `const afterRows = ref([]);

// Pagination State
const currentPageBefore = ref(1);
const pageSizeBefore = ref(25);
const currentPageAfter = ref(1);
const pageSizeAfter = ref(25);
const pageSizeOptions = [10, 25, 50, 100];

const getVisiblePages = (total, current) => {
  const delta = 2; const range = []; const rangeWithDots = []; let l;
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || (i >= current - delta && i <= current + delta)) { range.push(i); }
  }
  for (let i of range) {
    if (l) {
      if (i - l === 2) { rangeWithDots.push(l + 1); }
      else if (i - l !== 1) { rangeWithDots.push('...'); }
    }
    rangeWithDots.push(i); l = i;
  }
  return rangeWithDots;
};`
  );
}

// 2. Computed Properties for Pagination
if (!content.includes('paginatedBeforeRows')) {
  content = content.replace(
    'const columns = ref([]);',
    `const columns = ref([]);
import { computed } from 'vue';

const totalPagesBefore = computed(() => Math.ceil(beforeRows.value.length / Number(pageSizeBefore.value)) || 1);
const totalPagesAfter = computed(() => Math.ceil(afterRows.value.length / Number(pageSizeAfter.value)) || 1);

const paginatedBeforeRows = computed(() => {
  const start = (currentPageBefore.value - 1) * Number(pageSizeBefore.value);
  return beforeRows.value.slice(start, start + Number(pageSizeBefore.value));
});
const paginatedAfterRows = computed(() => {
  const start = (currentPageAfter.value - 1) * Number(pageSizeAfter.value);
  return afterRows.value.slice(start, start + Number(pageSizeAfter.value));
});

const startRowBefore = computed(() => beforeRows.value.length === 0 ? 0 : (currentPageBefore.value - 1) * Number(pageSizeBefore.value) + 1);
const endRowBefore = computed(() => Math.min(currentPageBefore.value * Number(pageSizeBefore.value), beforeRows.value.length));
const visiblePagesBefore = computed(() => getVisiblePages(totalPagesBefore.value, currentPageBefore.value));

const startRowAfter = computed(() => afterRows.value.length === 0 ? 0 : (currentPageAfter.value - 1) * Number(pageSizeAfter.value) + 1);
const endRowAfter = computed(() => Math.min(currentPageAfter.value * Number(pageSizeAfter.value), afterRows.value.length));
const visiblePagesAfter = computed(() => getVisiblePages(totalPagesAfter.value, currentPageAfter.value));

const setPageBefore = (p) => { if (p !== '...') currentPageBefore.value = parseInt(p); };
const setPageAfter = (p) => { if (p !== '...') currentPageAfter.value = parseInt(p); };
const onPageSizeChangeBefore = () => { currentPageBefore.value = 1; };
const onPageSizeChangeAfter = () => { currentPageAfter.value = 1; };
`
  );
}

// 3. Map previewRows to the computed properties inside fetchDatasetInfo
content = content.replace(
  /const previewRows = rows;/g,
  `const previewRows = panel === 'before' ? paginatedBeforeRows.value : paginatedAfterRows.value;`
);

// We must also hook up watch to update datasetInfo automatically when pagination changes, 
// because originally fetchDatasetInfo is only called once.
if (!content.includes('watch([currentPageBefore')) {
  content = content.replace(
    /const fetchDatasetInfo = async \(panel = 'before'\) => \{/g,
    `
watch([currentPageBefore, pageSizeBefore], () => { if (datasetInfo.value.totalRows > 0) datasetInfo.value.previewRows = paginatedBeforeRows.value; });
watch([currentPageAfter, pageSizeAfter], () => { if (datasetInfoAfter.value.totalRows > 0) datasetInfoAfter.value.previewRows = paginatedAfterRows.value; });

const fetchDatasetInfo = async (panel = 'before') => {`
  );
}

// 4. Update the Templates
// Before Table Pagination Footer
const beforePaginationHtml = `
                <footer class="table-pagination" v-if="beforeRows.length > 0">
                  <div class="pagination-info">
                    <span>Showing <strong>{{ startRowBefore }}</strong> to <strong>{{ endRowBefore }}</strong> of <strong>{{ beforeRows.length }}</strong> rows</span>
                  </div>
                  <div class="pagination-center">
                    <label class="page-size-label">Rows per page:</label>
                    <div class="page-size-select-wrap">
                      <select class="page-size-select" v-model="pageSizeBefore" @change="onPageSizeChangeBefore">
                        <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-chevron"></ion-icon>
                    </div>
                  </div>
                  <div class="pagination-controls">
                    <div class="page-numbers">
                      <template v-for="(p, idx) in visiblePagesBefore" :key="idx">
                        <span v-if="p === '...'" class="page-ellipsis">...</span>
                        <button v-else class="page-btn page-number-btn" :class="{ active: currentPageBefore === p }" @click="setPageBefore(p)">{{ p }}</button>
                      </template>
                    </div>
                  </div>
                </footer>
`;

const afterPaginationHtml = `
                <footer class="table-pagination" v-if="afterRows.length > 0">
                  <div class="pagination-info">
                    <span>Showing <strong>{{ startRowAfter }}</strong> to <strong>{{ endRowAfter }}</strong> of <strong>{{ afterRows.length }}</strong> rows</span>
                  </div>
                  <div class="pagination-center">
                    <label class="page-size-label">Rows per page:</label>
                    <div class="page-size-select-wrap">
                      <select class="page-size-select" v-model="pageSizeAfter" @change="onPageSizeChangeAfter">
                        <option v-for="opt in pageSizeOptions" :key="opt" :value="opt">{{ opt }}</option>
                      </select>
                      <ion-icon name="chevron-down-outline" class="select-chevron"></ion-icon>
                    </div>
                  </div>
                  <div class="pagination-controls">
                    <div class="page-numbers">
                      <template v-for="(p, idx) in visiblePagesAfter" :key="idx">
                        <span v-if="p === '...'" class="page-ellipsis">...</span>
                        <button v-else class="page-btn page-number-btn" :class="{ active: currentPageAfter === p }" @click="setPageAfter(p)">{{ p }}</button>
                      </template>
                    </div>
                  </div>
                </footer>
`;

content = content.replace(
  /(<table class="preview-table">[\s\S]*?<\/table>\s*<\/div>)([\s\S]*?<div class="info-summary">)/,
  `$1${beforePaginationHtml}$2`
);

content = content.replace(
  /(<table class="preview-table">[\s\S]*?<\/table>\s*<\/div>)([\s\S]*?<div class="info-summary">Total Rows: <b>{{ datasetInfoAfter\.totalRows }})/,
  `$1${afterPaginationHtml}$2`
);

// Also we need to fix the row numbering in the templates.
// Before:
content = content.replace(
  /<tr v-for="\(row, idx\) in datasetInfo\.previewRows" :key="idx">\s*<td>\{\{ idx \}\}<\/td>/g,
  `<tr v-for="(row, idx) in datasetInfo.previewRows" :key="idx">\n                        <td>{{ (currentPageBefore - 1) * pageSizeBefore + idx + 1 }}</td>`
);
// After:
content = content.replace(
  /<tr v-for="\(row, idx\) in datasetInfoAfter\.previewRows" :key="idx">\s*<td>\{\{ idx \}\}<\/td>/g,
  `<tr v-for="(row, idx) in datasetInfoAfter.previewRows" :key="idx">\n                        <td>{{ (currentPageAfter - 1) * pageSizeAfter + idx + 1 }}</td>`
);

fs.writeFileSync('src/views/ProcessView.vue', content);
