const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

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
  /(<template v-if="beforeActiveTab === 'Preview'">\s*<div class="table-wrapper">[\s\S]*?<\/table>\s*<\/div>)/,
  `$1\n${beforePaginationHtml}`
);

content = content.replace(
  /(<template v-if="afterActiveTab === 'Preview'">\s*<div class="table-wrapper">[\s\S]*?<\/table>\s*<\/div>)/,
  `$1\n${afterPaginationHtml}`
);

fs.writeFileSync('src/views/ProcessView.vue', content);
