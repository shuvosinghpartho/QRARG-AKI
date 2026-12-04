import os
path = "src/views/TrainingView.vue"

with open(path, "r", encoding="utf-8") as f:
    content = f.read()

old_tab = """.tab {
  flex: 1; text-align: center; padding: 12px 0;
  font-size: 0.75rem; font-weight: 700; text-transform: uppercase;
  color: #666; cursor: pointer; white-space: nowrap; min-width: 80px;
}"""

new_tab = """.tab {
  flex: 1 0 auto; text-align: center; padding: 12px 15px;
  font-size: 0.75rem; font-weight: 700; text-transform: uppercase;
  color: #666; cursor: pointer; white-space: nowrap; min-width: 80px;
}"""

content = content.replace(old_tab, new_tab)

with open(path, "w", encoding="utf-8") as f:
    f.write(content)

print("Fixed tab CSS.")
