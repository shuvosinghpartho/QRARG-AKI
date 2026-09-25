const mongoose = require('mongoose');

const PaymentHistorySchema = new mongoose.Schema({
    request_handled: { type: Boolean, default: false },
    plan: String,
    price: Number,
    tx_id: String,
    date_of_requested: Date,
    date_of_access: Date
}, { _id: false });

const DeployedModelSchema = new mongoose.Schema({
    model_name: String,
    model_path: String,
    target_column: String,
    selected_features: [String],
    selected_parameters: mongoose.Schema.Types.Mixed
}, { _id: false });

const RunSchema = new mongoose.Schema({}, { strict: false });

const ProjectSchema = new mongoose.Schema({
    project_name: { type: String, required: true },
    description: String,
    problem_type: { type: String, enum: ['Classification', 'Regression'], default: 'Classification' },
    raw_dataset_path: String,
    modified_dataset_path: String,
    runs: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    deployed_model: DeployedModelSchema,
    encoding_mappings: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    created_at: { type: Date, default: Date.now }
}, { _id: true });

const UserSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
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
