const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

const optimizedCode = `
      // OPTIMIZED COLUMN INFO AND STATS COMPUTATION
      const columnInfo = [];
      const featureCounts = {};
      const describeStats = [];
      
      const statsMap = { count: {}, mean: {}, std: {}, min: {}, '25%': {}, '50%': {}, '75%': {}, max: {} };
      const describeColumns = [];
      
      cols.forEach(col => {
        // Single pass over rows for this column
        let nullCount = 0;
        let isNumeric = true;
        const uniqueValues = new Set();
        const counts = {};
        const numericValues = [];
        
        for (let i = 0; i < rows.length; i++) {
          const rawVal = rows[i][col];
          if (rawVal === null || rawVal === undefined) {
            nullCount++;
            continue;
          }
          
          const strVal = String(rawVal);
          uniqueValues.add(strVal);
          counts[strVal] = (counts[strVal] || 0) + 1;
          
          const numVal = Number(rawVal);
          if (isNaN(numVal) && strVal.trim() !== '') {
            isNumeric = false;
          } else if (!isNaN(numVal) && strVal.trim() !== '') {
            numericValues.push(numVal);
          }
        }
        
        columnInfo.push({
          name: col,
          dtype: isNumeric && numericValues.length > 0 ? 'float64' : 'object',
          nullCount: nullCount,
          uniqueCount: uniqueValues.size
        });
        
        featureCounts[col] = Object.entries(counts).map(([value, count]) => ({ value, count }));
        
        // Compute describe stats if numeric
        if (isNumeric && numericValues.length > 0) {
          describeColumns.push(col);
          numericValues.sort((a, b) => a - b);
          
          const len = numericValues.length;
          const sum = numericValues.reduce((a, b) => a + b, 0);
          const mean = sum / len;
          const variance = numericValues.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / len;
          const std = Math.sqrt(variance);
          
          statsMap.count[col] = len;
          statsMap.mean[col] = mean.toFixed(4);
          statsMap.std[col] = std.toFixed(4);
          statsMap.min[col] = numericValues[0].toFixed(4);
          statsMap.max[col] = numericValues[len - 1].toFixed(4);
          statsMap['25%'][col] = percentile(numericValues, 0.25).toFixed(4);
          statsMap['50%'][col] = percentile(numericValues, 0.5).toFixed(4);
          statsMap['75%'][col] = percentile(numericValues, 0.75).toFixed(4);
        }
      });
      
      if (describeColumns.length > 0) {
        ['count', 'mean', 'std', 'min', '25%', '50%', '75%', 'max'].forEach(stat => {
          const row = { label: stat };
          describeColumns.forEach(col => {
            row[col] = statsMap[stat][col] !== undefined ? statsMap[stat][col] : 'N/A';
          });
          describeStats.push(row);
        });
      }
`;

content = content.replace(
  /const columnInfo = cols\.map\(col => \{[\s\S]*?describeStats\.push\(row\);\s*\}\);\s*\}/,
  optimizedCode.trim()
);

fs.writeFileSync('src/views/ProcessView.vue', content);
