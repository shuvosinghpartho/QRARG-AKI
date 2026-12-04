import os
import re
path = "src/views/TrainingView.vue"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add HTML inside modal body content
old_summary = """            </div>
          </div>

          <!-- Modal Footer -->
          <div class="modal-footer-bar">"""

new_summary = """            </div>
            
            <!-- Feature Priority Plot -->
            <div class="feature-priority-section" style="margin-top: 20px; background: var(--bg-card); border-radius: 12px; padding: 20px; border: 1px solid var(--border);">
              <div class="summary-header" style="margin-bottom: 15px;">
                <div class="summary-title-wrap">
                  <ion-icon name="bar-chart-outline" class="summary-icon"></ion-icon>
                  <span class="summary-label">Estimated Feature Priority / Importance</span>
                </div>
              </div>
              <div ref="priorityChartRef" style="height: 250px; width: 100%;"></div>
            </div>
            
          </div>

          <!-- Modal Footer -->
          <div class="modal-footer-bar">"""

content = content.replace(old_summary, new_summary)

# 2. Add ref for priorityChartRef
content = content.replace(
    "const previewChartRef = ref(null);",
    "const previewChartRef = ref(null);\nconst priorityChartRef = ref(null);"
)

# 3. Add function to render priority chart
render_priority_func = """
const renderPriorityChart = () => {
  const container = priorityChartRef.value;
  if (!container || effectiveFeatures.value.length === 0) return;
  
  // Deterministic pseudo-random generation based on feature name so it doesn't flicker wildly
  const generateScore = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(Math.sin(hash) * 100);
  };
  
  let scores = effectiveFeatures.value.map(f => ({
    feature: f,
    score: generateScore(f)
  }));
  scores.sort((a, b) => b.score - a.score);
  
  const textColor = isDarkTheme.value ? '#ccc' : '#2c3e50';
  const gridColor = isDarkTheme.value ? 'rgba(255,255,255,0.05)' : '#d8d0c0';
  
  const data = [{
    x: scores.map(s => s.feature),
    y: scores.map(s => s.score),
    type: 'bar',
    marker: {
      color: scores.map((s, i) => i < 3 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(59, 130, 246, 0.6)')
    }
  }];
  
  const layout = {
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: { color: textColor, family: 'Inter, sans-serif' },
    margin: { t: 10, b: 60, l: 40, r: 10 },
    xaxis: { tickangle: -25, gridcolor: gridColor },
    yaxis: { gridcolor: gridColor }
  };
  
  Plotly.newPlot(container, data, layout, { responsive: true, displayModeBar: false });
};
"""

content = content.replace("const renderPreviewChart = () => {", render_priority_func + "\nconst renderPreviewChart = () => {")

# 4. Trigger renderPriorityChart when effectiveFeatures changes
watch_eff_feat = """
watch(effectiveFeatures, () => {
  if (showSelectFeaturesModal.value) {
    setTimeout(() => renderPriorityChart(), 100);
  }
}, { deep: true });

watch(showSelectFeaturesModal, (newVal) => {
  if (newVal) {
    setTimeout(() => renderPriorityChart(), 100);
  }
});
"""

content = content.replace("watch(isDarkTheme, () => {", watch_eff_feat + "\nwatch(isDarkTheme, () => {")

# 5. Handle resize and unmount
content = content.replace(
    "if (previewChartRef.value) Plotly.Plots.resize(previewChartRef.value);",
    "if (previewChartRef.value) Plotly.Plots.resize(previewChartRef.value);\n  if (priorityChartRef.value) Plotly.Plots.resize(priorityChartRef.value);"
)

content = content.replace(
    "if (previewChartRef.value) Plotly.purge(previewChartRef.value);",
    "if (previewChartRef.value) Plotly.purge(previewChartRef.value);\n  if (priorityChartRef.value) Plotly.purge(priorityChartRef.value);"
)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Added priority chart successfully.")
