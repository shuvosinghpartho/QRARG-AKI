const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

const cssToAdd = `
.process-container.light-theme .info-summary {
  color: #5a6a7a;
}
.process-container.light-theme .info-summary b {
  color: #1a5c8a;
}
`;

if (!content.includes('.process-container.light-theme .info-summary {')) {
  content = content.replace('</style>', cssToAdd + '\n</style>');
  fs.writeFileSync('src/views/ProcessView.vue', content);
}
