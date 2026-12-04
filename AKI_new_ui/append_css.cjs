const fs = require('fs');
let content = fs.readFileSync('src/views/ProcessView.vue', 'utf8');

const cssToAdd = `
/* ===== TABLE PAGINATION STYLES ===== */
.table-pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 22px;
  background-color: var(--card-bg);
  border-top: 1px solid var(--border-color);
  flex-shrink: 0;
  gap: 16px;
  flex-wrap: wrap;
  border-radius: 0 0 12px 12px;
}

.pagination-info {
  font-size: 0.85rem;
  color: var(--text-gray);
  display: flex;
  align-items: center;
  gap: 6px;
}

.pagination-info strong {
  color: var(--text-white);
  font-weight: 700;
}

.pagination-center {
  display: flex;
  align-items: center;
  gap: 8px;
}

.page-size-label {
  font-size: 0.82rem;
  color: var(--text-gray);
  font-weight: 600;
}

.page-size-select-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}

.page-size-select {
  appearance: none;
  background-color: var(--input-bg);
  border: 1px solid var(--border-color);
  color: var(--text-white);
  padding: 5px 28px 5px 12px;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  outline: none;
  transition: all 0.2s ease;
}

.page-size-select:focus,
.page-size-select:hover {
  border-color: var(--primary-red);
}

.select-chevron {
  position: absolute;
  right: 8px;
  pointer-events: none;
  font-size: 0.85rem;
  color: var(--text-gray);
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.page-numbers {
  display: flex;
  align-items: center;
  gap: 4px;
}

.page-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 32px;
  padding: 0 6px;
  border-radius: 8px;
  background-color: var(--input-bg);
  border: 1px solid var(--border-color);
  color: var(--text-white);
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.page-btn:hover:not(:disabled) {
  border-color: var(--primary-red);
  color: var(--primary-red);
  background-color: rgba(0, 240, 255, 0.08);
}

.page-btn.active {
  background: var(--primary-gradient);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(0, 240, 255, 0.4);
}

.page-ellipsis {
  padding: 0 4px;
  color: var(--text-gray);
  font-weight: bold;
  font-size: 0.85rem;
}

/* Light Theme Pagination Styles */
.process-container.light-theme .table-pagination {
  background-color: #ffffff;
  border-top: 1px solid #d8d0c0;
}
.process-container.light-theme .pagination-info {
  color: #5a6a7a;
  font-family: 'Georgia', serif;
}
.process-container.light-theme .pagination-info strong {
  color: #1a5c8a;
}
.process-container.light-theme .page-size-label {
  color: #5a6a7a;
  font-family: 'Georgia', serif;
}
.process-container.light-theme .page-size-select {
  background-color: #f7f5f0;
  border: 1px solid #c8c0b0;
  color: #2c3e50;
  font-family: 'Georgia', serif;
}
.process-container.light-theme .page-size-select:focus,
.process-container.light-theme .page-size-select:hover {
  border-color: #1a5c8a;
}
.process-container.light-theme .select-chevron {
  color: #5a6a7a;
}
.process-container.light-theme .page-btn {
  background-color: #f7f5f0;
  border: 1px solid #c8c0b0;
  color: #2c3e50;
  font-family: 'Georgia', serif;
}
.process-container.light-theme .page-btn:hover:not(:disabled) {
  border-color: #1a5c8a;
  color: #1a5c8a;
  background-color: rgba(26, 92, 138, 0.08);
}
.process-container.light-theme .page-btn.active {
  background: linear-gradient(135deg, #1a5c8a, #2980b9);
  border-color: transparent;
  color: #ffffff;
  box-shadow: 0 2px 8px rgba(26, 92, 138, 0.35);
}
.process-container.light-theme .page-ellipsis {
  color: #5a6a7a;
}
`;

if (!content.includes('.table-pagination {')) {
  content = content.replace('</style>', cssToAdd + '\n</style>');
  fs.writeFileSync('src/views/ProcessView.vue', content);
}
