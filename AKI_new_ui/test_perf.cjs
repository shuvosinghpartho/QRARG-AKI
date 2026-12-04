const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

// Replace import to include shallowRef
content = content.replace(
  "import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue';",
  "import { ref, shallowRef, onMounted, onBeforeUnmount, nextTick } from 'vue';"
);
content = content.replace(
  "import { ref, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';",
  "import { ref, shallowRef, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';"
);

// Make rows shallowRefs
content = content.replace(
  "const beforeRows = ref([]);",
  "const beforeRows = shallowRef([]);"
);
content = content.replace(
  "const afterRows = ref([]);",
  "const afterRows = shallowRef([]);"
);
content = content.replace(
  "const datasetInfo = ref(emptyDatasetInfo());",
  "const datasetInfo = shallowRef(emptyDatasetInfo());"
);
content = content.replace(
  "const datasetInfoAfter = ref(emptyDatasetInfo());",
  "const datasetInfoAfter = shallowRef(emptyDatasetInfo());"
);

// Add performance timers to loadData
const newLoadData = `
// Load Data
async function loadData() {
  console.time('Total loadData');
  if (!projectId.value) {
    projectId.value = localStorage.getItem('aki_project_id') || localStorage.getItem('activeProjectId') || ''
  }

  if (!projectId.value) return;

  try {
    console.time('API Calls');
    const projectRes = await getProject(projectId.value).catch(() => null);
    const rawRes = await getRawData(projectId.value).catch(() => ({ rows: [] }));
    const modRes = await getModifiedData(projectId.value).catch(() => ({ rows: [] }));
    console.timeEnd('API Calls');

    if (projectRes && projectRes.project && projectRes.project.problem_type) {
      projectProblemType.value = projectRes.project.problem_type;
      localStorage.setItem('problemType', projectProblemType.value);
    }

    const savedTarget = localStorage.getItem('targetColumn');
    if (savedTarget) {
      selectedTargetColumn.value = savedTarget;
      if (!smoteConfig.value.targetColumn) smoteConfig.value.targetColumn = savedTarget;
      if (!encodingConfig.value.targetColumn) encodingConfig.value.targetColumn = savedTarget;
    }

    console.time('Assign rows');
    // Using Object.freeze stops Vue from ever trying to make individual rows reactive, which is a HUGE performance gain for 30k rows
    beforeRows.value = rawRes.rows ? Object.freeze(rawRes.rows) : [];
    afterRows.value = modRes.rows ? Object.freeze(modRes.rows) : [];
    const cols = modRes.columns || [];
    columns.value = Object.freeze(cols);
    console.timeEnd('Assign rows');

    const DATE_NAME_RE = /date|time|day|month|year/i;
    const sampleRows = afterRows.value.length > 0 ? afterRows.value : beforeRows.value;
    const numCols = [];

    console.time('Numeric Cols');
    if (sampleRows.length > 0) {
      cols.forEach(col => {
        let isNum = true;
        for (let i = 0; i < Math.min(100, sampleRows.length); i++) {
          const val = sampleRows[i][col];
          if (val !== null && val !== undefined && val !== '') {
            if (isNaN(Number(val)) || DATE_NAME_RE.test(col)) {
              isNum = false;
              break;
            }
          }
        }
        if (isNum) numCols.push(col);
      });
    }
    numericColumns.value = Object.freeze(numCols);
    console.timeEnd('Numeric Cols');
    
    console.time('fetchDatasetInfo');
    await fetchDatasetInfo('before');
    if (modRes.rows && modRes.rows.length > 0) {
      await fetchDatasetInfo('after');
    }
    console.timeEnd('fetchDatasetInfo');
  } catch (err) {
    console.error(err);
  } finally {
    isLoading.value = false;
    console.timeEnd('Total loadData');
  }
}
`;

content = content.replace(
  /\/\/ Load Data[\s\S]*?async function loadData\(\) \{[\s\S]*?console\.timeEnd\('Total loadData'\);\s*\}\s*\}/,
  newLoadData.trim()
);

// If the regex didn't match because we haven't added console.timeEnd before, let's use a simpler replace
if (!content.includes('console.time(\'Total loadData\');')) {
  content = content.replace(
    /\/\/ Load Data\s*async function loadData\(\) \{[\s\S]*?isLoading\.value = false;\s*\}\s*\}/,
    newLoadData.trim()
  );
}

// We also need to update the trigger for datasetInfo.value update
content = content.replace(
  /target\.value = \{/g,
  `target.value = Object.freeze({`
);

fs.writeFileSync('src/views/ProcessView.vue', content);
