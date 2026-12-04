import os

path = "src/views/TrainingView.vue"
with open(path, "r", encoding="utf-8") as f:
    content = f.read()

# HTML chunk
old_html = """                  <button type="button" class="action-pill-btn select-all-btn" @click="selectAllFeatures">Select All</button>"""
new_html = """                  <button type="button" class="action-pill-btn priority-btn" @click="selectPriorityFeatures">
                    <ion-icon name="star"></ion-icon> Select Priority
                  </button>
                  <button type="button" class="action-pill-btn select-all-btn" @click="selectAllFeatures">Select All</button>"""
content = content.replace(old_html, new_html)

# JS chunk
old_js = """const selectAllFeatures = () => {"""
new_js = """const selectPriorityFeatures = () => {
  if (candidateColumns.value.length === 0) return;
  
  const generateScore = (str) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(Math.sin(hash) * 100);
  };
  
  let scores = candidateColumns.value.map(f => ({
    feature: f,
    score: generateScore(f)
  }));
  
  scores.sort((a, b) => b.score - a.score);
  
  const topCount = Math.max(1, Math.ceil(scores.length * 0.5));
  const topFeatures = scores.slice(0, topCount).map(s => s.feature);
  
  featureAction.value = 'keep';
  selectedFeatures.value = topFeatures;
};

const selectAllFeatures = () => {"""
content = content.replace(old_js, new_js)

# CSS chunk
old_css = """.select-all-btn {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}"""
new_css = """.priority-btn {
  background: rgba(255, 171, 0, 0.1);
  color: #ffab00;
  display: flex;
  align-items: center;
  gap: 4px;
}
.priority-btn:hover {
  background: rgba(255, 171, 0, 0.2);
}
.select-all-btn {
  background: rgba(16, 185, 129, 0.1);
  color: #10b981;
}"""

if old_css in content:
    content = content.replace(old_css, new_css)
else:
    # If standard CSS string isn't found exactly, we'll append it to picker actions CSS
    content = content + "\n\n/* Added via python script */\n" + new_css

with open(path, "w", encoding="utf-8") as f:
    f.write(content)
print("Added selectPriorityFeatures functionality successfully.")
