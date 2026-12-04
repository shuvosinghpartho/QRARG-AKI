const mongoose = require('mongoose');

const PaymentHistorySchema = new mongoose.Schema({
    request_handled: { type: Boolean, default: false },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    plan: { type: String, default: 'Standard' },
    price: { type: Number, default: 0 },
    projects: { type: Number, default: 1 },
    tx_id: { type: String, default: '' },
    date_of_requested: { type: Date, default: Date.now },
    date_of_access: { type: Date, default: null }
}, { _id: true });

const DeployedModelSchema = new mongoose.Schema({
    model_name: String,
    model_path: String,
    target_column: String,
    selected_features: [String],
    selected_parameters: mongoose.Schema.Types.Mixed,
    run_name: String,
    test_metrics: mongoose.Schema.Types.Mixed,
    scatter: mongoose.Schema.Types.Mixed,
    results: mongoose.Schema.Types.Mixed
}, { _id: false });

const RunSchema = new mongoose.Schema({}, { strict: false });

const ProjectSchema = new mongoose.Schema({
    project_name: { type: String, required: true },
    description: String,
    problem_type: { type: String, enum: ['Classification', 'Regression'], default: 'Classification' },
    raw_dataset_path: String,
    modified_dataset_path: String,
    saved_modified_dataset_path: { type: String, default: null },
    active_dataset: { type: String, enum: ['raw', 'modified'], default: 'modified' },
    intermediate_state: { type: mongoose.Schema.Types.Mixed, default: {} },
    runs: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    deployed_model: DeployedModelSchema,
    encoding_mappings: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    created_at: { type: Date, default: Date.now }
}, { _id: true });

const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    is_banned: { type: Boolean, default: false },
    supreme_access: { type: Boolean, default: true },
    basic: {
        first_name: String,
        last_name: String,
        dob: Date,
        role: String,
        institution: String,
        address: String,
        country: String,
        reg_date: { type: Date, default: Date.now }
    },
    usage: {
        no_of_projects: { type: Number, default: 3 }
    },
    projects: [ProjectSchema],
    work_history: [{ type: mongoose.Schema.Types.Mixed }],
    payment_history: [PaymentHistorySchema]
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
