const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['clean', 'filter', 'preprocess', 'train', 'predict', 'auto_preprocess'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'running', 'completed', 'failed'],
        default: 'pending'
    },
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    project_id: { type: mongoose.Schema.Types.ObjectId, required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    result: { type: mongoose.Schema.Types.Mixed, default: null },
    error: { type: String, default: null },
    progress: { type: Number, default: 0 }, // 0-100
    created_at: { type: Date, default: Date.now },
    updated_at: { type: Date, default: Date.now }
});

JobSchema.pre('save', function (next) {
    this.updated_at = new Date();
    next();
});

module.exports = mongoose.model('Job', JobSchema);
