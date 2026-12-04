import re

with open('src/views/ProcessView.vue', 'r') as f:
    content = f.read()

# Replace hardcoded options in Chart section
def replace_options(match):
    prefix = match.group(1)
    
    # Depending on the bound variable, decide what type of columns to show
    # e.g., v-model="beforeConfig.pie.names" -> categorical or all
    if '.y"' in prefix or '.x"' in prefix and ('box' in prefix or 'violin' in prefix or 'scatter' in prefix or 'line' in prefix or 'histogram' in prefix or 'correlation' in prefix):
        # We generally offer all columns, though strictly y might be numeric. We'll offer numeric + categorical.
        pass

    # A blanket replacement for any select inside the chart panels:
    if 'distplot.columns' in prefix:
        return f'{prefix}\n                        <option v-for="col in numericColumns" :key="col" :value="col">{{{{ col }}}}</option>\n                      </select>'
    elif 'color"' in prefix or 'pie.names"' in prefix:
        return f'{prefix}\n                        <option value="None">None</option>\n                        <option v-for="col in columns" :key="col" :value="col">{{{{ col }}}}</option>\n                      </select>'
    elif 'z.distribution"' in prefix:
        return f'{prefix}\n                        <option value="None">None</option>\n                        <option value="Normal">Normal</option>\n                        <option value="Uniform">Uniform</option>\n                      </select>'
    elif 'pie.values"' in prefix or 'scatter.size"' in prefix:
        return f'{prefix}\n                        <option value="None">None</option>\n                        <option v-for="col in numericColumns" :key="col" :value="col">{{{{ col }}}}</option>\n                      </select>'
    else:
        # X and Y general
        return f'{prefix}\n                        <option value="">Select column...</option>\n                        <option v-for="col in columns" :key="col" :value="col">{{{{ col }}}}</option>\n                      </select>'

# This regex finds all selects in the beforeConfig and afterConfig paths
content = re.sub(r'(<select class="f-input" v-model="(?:before|after)Config\.[^"]+?"(?: multiple)?>)[\s\S]*?</select>', replace_options, content)

# Inject canvas elements
content = re.sub(
    r'<div class="chart-display-area">\s*<ion-icon :name="getChartIcon\(\)"></ion-icon>\s*<span>{{ selectedChartType }} Chart Preview</span>\s*</div>',
    r'<div class="chart-display-area" style="position: relative; height: 300px; width: 100%;">\n              <canvas class="chart-canvas"></canvas>\n              <div v-if="!isChartDrawn(selectedChartType)" style="position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#666">\n                <ion-icon :name="getChartIcon()"></ion-icon>\n                <span>Configure and Draw {{ selectedChartType }} Chart</span>\n              </div>\n            </div>',
    content
)

with open('src/views/ProcessView.vue', 'w') as f:
    f.write(content)

