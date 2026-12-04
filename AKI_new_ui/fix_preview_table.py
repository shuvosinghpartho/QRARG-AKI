import os
path = "src/views/TrainingView.vue"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

old_html = """                          <td><span class="chip-tag" style="padding: 4px 8px; border-radius: 4px; font-size: 0.8rem; background: var(--bg-hover);">{{ metric.toUpperCase() }}</span></td>
                          <td style="font-weight: 600;">{{ typeof val === 'number' ? (activeProblemType === 'Classification' && ['accuracy', 'precision', 'recall', 'f1'].includes(metric) ? (val * 100).toFixed(2) + '%' : val.toFixed(4)) : val }}</td>"""

new_html = """                          <td>{{ metric.toUpperCase() }}</td>
                          <td>{{ typeof val === 'number' ? (activeProblemType === 'Classification' && ['accuracy', 'precision', 'recall', 'f1'].includes(metric) ? (val * 100).toFixed(2) + '%' : val.toFixed(4)) : val }}</td>"""

content = content.replace(old_html, new_html)

old_error_html = """                          <td style="color: #ff4d4f;"><span class="chip-tag" style="background: rgba(255,59,48,0.1); color: #ff4d4f; padding: 4px 8px; border-radius: 4px;">ERROR</span></td>"""
new_error_html = """                          <td style="color: #ff4d4f;">Error</td>"""

content = content.replace(old_error_html, new_error_html)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Restored original table cell styling.")
