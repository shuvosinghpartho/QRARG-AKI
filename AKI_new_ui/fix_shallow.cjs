const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

content = content.replace(
  /watch\(\[currentPageBefore, pageSizeBefore\], \(\) => \{ if \(datasetInfo\.value\.totalRows > 0\) datasetInfo\.value\.previewRows = paginatedBeforeRows\.value; \}\);/,
  "watch([currentPageBefore, pageSizeBefore], () => { if (datasetInfo.value.totalRows > 0) datasetInfo.value = Object.freeze({ ...datasetInfo.value, previewRows: paginatedBeforeRows.value }); });"
);

content = content.replace(
  /watch\(\[currentPageAfter, pageSizeAfter\], \(\) => \{ if \(datasetInfoAfter\.value\.totalRows > 0\) datasetInfoAfter\.value\.previewRows = paginatedAfterRows\.value; \}\);/,
  "watch([currentPageAfter, pageSizeAfter], () => { if (datasetInfoAfter.value.totalRows > 0) datasetInfoAfter.value = Object.freeze({ ...datasetInfoAfter.value, previewRows: paginatedAfterRows.value }); });"
);

// also fix the target.value assignment in fetchDatasetInfo which I replaced with Object.freeze({
content = content.replace(
  /target\.value = Object\.freeze\(\{([\s\S]*?)columnInfo: columnInfo,([\s\S]*?)\}\);/g,
  "target.value = Object.freeze({$1columnInfo: columnInfo,$2});"
);

fs.writeFileSync('src/views/ProcessView.vue', content);
