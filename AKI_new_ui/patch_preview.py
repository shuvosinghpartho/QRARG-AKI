import os
path = "src/views/TrainingView.vue"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

old_html = """            <div v-if="currentTab === 'preview'" class="preview-table-wrapper">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Metric</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-if="activeRunData?.results">
                    <template v-for="(modelObj, modelName) in activeRunData.results" :key="modelName">
                      <template v-if="modelObj.results">
                        <tr v-for="(val, metric) in modelObj.results" :key="modelName + metric" v-if="typeof val !== 'object'">
                          <td>{{ modelName }}</td>
                          <td>{{ metric.toUpperCase() }}</td>
                          <td>{{ typeof val === 'number' ? (activeProblemType === 'Classification' && ['accuracy', 'precision', 'recall', 'f1'].includes(metric) ? val.toFixed(2) + '%' : val.toFixed(4)) : val }}</td>
                        </tr>
                      </template>
                      <template v-else-if="modelObj.error">
                        <tr>
                          <td>{{ modelName }}</td>
                          <td style="color: #ff4d4f;">Error</td>
                          <td style="color: #ff4d4f;">{{ modelObj.error }}</td>
                        </tr>
                      </template>
                    </template>
                  </template>
                  <tr v-else>
                    <td colspan="3" style="text-align: center; color: #888; padding: 20px;">No training results yet. Select models and start training!</td>
                  </tr>
                </tbody>
              </table>
            </div>"""

new_html = """            <div v-if="currentTab === 'preview'" class="preview-table-wrapper">
              <div class="chart-title" style="margin-bottom: 20px;">
                Multi-Metric Comparison Overview
              </div>
              <div
                class="chart-display-area"
                ref="previewChartRef"
                style="min-height:400px; margin-bottom: 30px;"
              ></div>
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Metric</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  <template v-if="activeRunData?.results">
                    <template v-for="(modelObj, modelName) in activeRunData.results" :key="modelName">
                      <template v-if="modelObj.results">
                        <tr v-for="(val, metric) in modelObj.results" :key="modelName + metric" v-if="typeof val !== 'object'">
                          <td>{{ modelName }}</td>
                          <td><span class="chip-tag" style="padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; background: var(--bg-hover);">{{ metric.toUpperCase() }}</span></td>
                          <td style="font-weight: 600;">{{ typeof val === 'number' ? (activeProblemType === 'Classification' && ['accuracy', 'precision', 'recall', 'f1'].includes(metric) ? (val * 100).toFixed(2) + '%' : val.toFixed(4)) : val }}</td>
                        </tr>
                      </template>
                      <template v-else-if="modelObj.error">
                        <tr>
                          <td>{{ modelName }}</td>
                          <td style="color: #ff4d4f;"><span class="chip-tag" style="background: rgba(255,59,48,0.1); color: #ff4d4f; padding: 4px 8px; border-radius: 4px;">ERROR</span></td>
                          <td style="color: #ff4d4f;">{{ modelObj.error }}</td>
                        </tr>
                      </template>
                    </template>
                  </template>
                  <tr v-else>
                    <td colspan="3" style="text-align: center; color: #888; padding: 30px;">No training results yet. Select models and start training!</td>
                  </tr>
                </tbody>
              </table>
            </div>"""

content = content.replace(old_html, new_html)

content = content.replace(
    "const resultChartRef = ref(null);",
    "const resultChartRef = ref(null);\nconst previewChartRef = ref(null);"
)

old_func = """const renderResultChart = () => {"""
new_func = """const renderPreviewChart = () => {
  const container = previewChartRef.value;
  if (!container || !activeRunData.value) return;
  
  const models = activeRunData.value.results || {};
  const labels = Object.keys(models).filter(m => !models[m]?.error);
  if (labels.length === 0) return;
  
  const isRegression = (activeRunData.value?.problem_type || activeProblemType.value) === 'Regression';
  const metrics = isRegression ? ['r2', 'rmse', 'mae'] : ['accuracy', 'precision', 'recall', 'f1'];
  
  const data = metrics.map((metric, i) => {
    return {
      x: labels,
      y: labels.map(m => {
        const res = models[m]?.results || {};
        const val = Number(res[metric]);
        return isNaN(val) ? 0 : val;
      }),
      name: metric.toUpperCase(),
      type: 'bar',
      marker: {
        opacity: 0.8
      }
    };
  });
  
  const textColor = isDarkTheme.value ? '#ccc' : '#2c3e50';
  const gridColor = isDarkTheme.value ? 'rgba(255,255,255,0.05)' : '#d8d0c0';
  
  const layout = {
    barmode: 'group',
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { color: textColor, family: 'Inter, sans-serif' },
    xaxis: { tickangle: -25, gridcolor: gridColor },
    yaxis: { title: 'Score', gridcolor: gridColor },
    margin: { t: 20, b: 60, l: 50, r: 20 },
    legend: { orientation: 'h', y: -0.2 }
  };
  
  Plotly.newPlot(container, data, layout, { responsive: true, displayModeBar: false });
};

const renderResultChart = () => {"""
content = content.replace(old_func, new_func)

content = content.replace(
    "if (resultChartRef.value) Plotly.Plots.resize(resultChartRef.value);",
    "if (resultChartRef.value) Plotly.Plots.resize(resultChartRef.value);\n  if (previewChartRef.value) Plotly.Plots.resize(previewChartRef.value);"
)

content = content.replace(
    "if (resultChartRef.value) Plotly.purge(resultChartRef.value);",
    "if (resultChartRef.value) Plotly.purge(resultChartRef.value);\n  if (previewChartRef.value) Plotly.purge(previewChartRef.value);"
)

content = content.replace(
    "if (currentTab.value === 'result') renderResultChart();",
    "if (currentTab.value === 'result') renderResultChart();\n    if (currentTab.value === 'preview') renderPreviewChart();"
)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Updated preview tab with plot and styled table.")
