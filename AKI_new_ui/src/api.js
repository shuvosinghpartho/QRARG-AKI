// API utility - all calls go through this
const API_BASE = 'http://localhost:5001'

// ── Token management ──────────────────────────────────────────────────────────
export function getToken() {
    return localStorage.getItem('aki_token')
}

export function setToken(token) {
    localStorage.setItem('aki_token', token)
}

export function removeToken() {
    localStorage.removeItem('aki_token')
    localStorage.removeItem('aki_user')
    localStorage.removeItem('aki_project_id')
}

export function getUser() {
    try { return JSON.parse(localStorage.getItem('aki_user') || 'null') } catch { return null }
}

export function setUser(user) {
    localStorage.setItem('aki_user', JSON.stringify(user))
}

export function getProjectId() {
    return localStorage.getItem('aki_project_id')
}

export function setProjectId(id) {
    localStorage.setItem('aki_project_id', id)
}

// ── Core fetch wrapper ────────────────────────────────────────────────────────
async function apiFetch(path, options = {}) {
    const token = getToken()
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) }
    if (token) headers['Authorization'] = `Bearer ${token}`

    const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
    let data
    try { data = await res.json() } catch { data = {} }

    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}`)
    return data
}

// ── Auth ─────────────────────────────────────────────────────────────────────
export async function signUp(payload) {
    const data = await apiFetch('/api/auth/signup', { method: 'POST', body: JSON.stringify(payload) })
    setToken(data.token)
    setUser(data.user)
    return data
}

export async function signIn(email, password) {
    const data = await apiFetch('/api/auth/signin', { method: 'POST', body: JSON.stringify({ email, password }) })
    setToken(data.token)
    setUser(data.user)
    return data
}

export async function getMe() {
    return apiFetch('/api/auth/me')
}

// ── Projects ─────────────────────────────────────────────────────────────────
export async function getProjects() {
    return apiFetch('/api/projects')
}

export async function createProject(payload) {
    return apiFetch('/api/projects', { method: 'POST', body: JSON.stringify(payload) })
}

export async function getProject(projectId) {
    return apiFetch(`/api/projects/${projectId}`)
}

export async function deleteProject(projectId) {
    return apiFetch(`/api/projects/${projectId}`, { method: 'DELETE' })
}

export async function updateProject(projectId, payload) {
    return apiFetch(`/api/projects/${projectId}`, { method: 'PUT', body: JSON.stringify(payload) })
}

// ── Data ─────────────────────────────────────────────────────────────────────
export async function uploadCSV(projectId, file, onProgress) {
    const token = getToken()
    const formData = new FormData()
    formData.append('file', file)
    formData.append('project_id', projectId)

    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest()
        xhr.open('POST', `${API_BASE}/api/data/upload`)
        xhr.setRequestHeader('Authorization', `Bearer ${token}`)
        xhr.upload.addEventListener('progress', (e) => {
            if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100))
        })
        xhr.onload = () => {
            try {
                const data = JSON.parse(xhr.responseText)
                if (xhr.status >= 200 && xhr.status < 300) resolve(data)
                else reject(new Error(data.message || 'Upload failed'))
            } catch { reject(new Error('Upload failed')) }
        }
        xhr.onerror = () => reject(new Error('Network error'))
        xhr.send(formData)
    })
}

export async function getRawData(projectId) {
    return apiFetch(`/api/data/${projectId}/raw`)
}

export async function getModifiedData(projectId) {
    return apiFetch(`/api/data/${projectId}/modified`)
}

export async function getDataInfo(projectId) {
    return apiFetch(`/api/data/${projectId}/info`)
}

export async function resetData(projectId) {
    return apiFetch(`/api/data/${projectId}/reset`, { method: 'POST' })
}

export async function selectDataset(projectId, datasetType) {
    const res = await apiFetch(`/api/data/${projectId}/select-dataset`, {
        method: 'POST',
        body: JSON.stringify({ dataset_type: datasetType })
    });
    setActiveDataset(projectId, datasetType);
    return res;
}

export function getActiveDataset(projectId) {
    return localStorage.getItem('aki_active_dataset_' + projectId) || 'modified';
}

export function setActiveDataset(projectId, datasetType) {
    localStorage.setItem('aki_active_dataset_' + projectId, datasetType);
}

// ── Jobs ─────────────────────────────────────────────────────────────────────
export async function createJob(type, projectId, payload) {
    return apiFetch('/api/jobs', {
        method: 'POST',
        body: JSON.stringify({ type, project_id: projectId, payload })
    })
}

export async function getJobStatus(jobId) {
    return apiFetch(`/api/jobs/${jobId}`)
}

export async function applyJob(jobId) {
    return apiFetch(`/api/jobs/${jobId}/apply`, { method: 'POST' })
}

export async function getDataInfoRaw(projectId) {
    // Info from the raw dataset (before any modification)
    return apiFetch(`/api/data/${projectId}/info`)
}

export async function getProjectJobs(projectId) {
    return apiFetch(`/api/jobs/project/${projectId}`)
}

export async function predictSingle(projectId, modelName, features) {
    const { job_id } = await apiFetch(`/api/jobs/${projectId}/predict`, {
        method: 'POST',
        body: JSON.stringify({ model_name: modelName, features })
    });
    const job = await pollJob(job_id);
    return job.result;
}

export async function predictBatch(projectId, modelName, csvContent) {
    const { job_id } = await apiFetch(`/api/jobs/${projectId}/predict`, {
        method: 'POST',
        body: JSON.stringify({ model_name: modelName, action: 'batch', csv_content: csvContent })
    });
    const job = await pollJob(job_id);
    return job.result;
}

export async function getPredictionStats(projectId, { modelName = '', run = '' } = {}) {
    let query = '';
    const params = new URLSearchParams();
    if (modelName) params.append('model_name', modelName);
    if (run) params.append('run', run);
    const qStr = params.toString();
    if (qStr) query = `?${qStr}`;
    return apiFetch(`/api/projects/${projectId}/prediction-stats${query}`);
}

// ── Job polling helper ────────────────────────────────────────────────────────
export async function pollJob(jobId, { onProgress, maxWait = 300000, interval = 1500 } = {}) {
    const start = Date.now()
    while (Date.now() - start < maxWait) {
        const job = await getJobStatus(jobId)
        if (onProgress) onProgress(job)
        if (job.status === 'completed') return job
        if (job.status === 'failed') throw new Error(job.error || 'Job failed')
        await new Promise(r => setTimeout(r, interval))
    }
    throw new Error('Job timed out')
}

export async function runAutoPreprocess(projectId, payload = {}, onProgress) {
    const jobRes = await createJob('auto_preprocess', projectId, payload);
    const job = await pollJob(jobRes.job_id, { onProgress });
    if (job.status === 'completed') {
        await applyJob(jobRes.job_id);
        setActiveDataset(projectId, 'modified');
    }
    return job;
}

// ── Admin ─────────────────────────────────────────────────────────────────────
export async function getSettings() {
    return apiFetch('/api/admin/settings')
}

// ── User ─────────────────────────────────────────────────────────────────────
export async function getUserProfile() {
    return apiFetch('/api/user/profile')
}

export async function updateUserProfile(payload) {
    return apiFetch('/api/user/profile', { method: 'PUT', body: JSON.stringify(payload) })
}

export async function changePassword(current_password, new_password) {
    return apiFetch('/api/user/change-password', { method: 'PUT', body: JSON.stringify({ current_password, new_password }) })
}

export async function getPaymentHistory() {
    return apiFetch('/api/user/payment-history')
}

export async function submitPayment(payload) {
    return apiFetch('/api/user/payment', { method: 'POST', body: JSON.stringify(payload) })
}

// ── ChatBot ──────────────────────────────────────────────────────────────────
export async function askChatBot(message, history = [], apiKey = '') {
    return apiFetch('/api/chatbot/ask', {
        method: 'POST',
        body: JSON.stringify({ message, history, apiKey })
    })
}
