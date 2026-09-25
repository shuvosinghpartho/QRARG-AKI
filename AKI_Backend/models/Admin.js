const mongoose = require('mongoose');

const AdminSchema = new mongoose.Schema({
    username: { type: String, default: 'admin', unique: true },
    password: String,
    announcement: { type: String, default: 'Welcome to AKI! Advanced Data Analysis & Model Training Platform.' },
    free_project: { type: Number, default: 3 },
    login_text: {
        type: String,
        default: 'Welcome to the Artificial Kinetic Intelligence system, where advanced data analysis and intelligent decision-making meet.'
    },
    developer_info: { type: String, default: 'Copyright aki.qrarg.com, all rights reserved.' },
    plans: {
        type: [{
            plan_name: String,
            price: Number,
            projects: Number,
            description: String
        }],
        default: [
            { plan_name: 'Buy a Project', price: 200, projects: 1, description: 'Get 1 Project for BDT 200' },
            { plan_name: 'Starter Pack', price: 500, projects: 3, description: 'Get 3 Projects for BDT 500' },
            { plan_name: 'Pro Pack', price: 1000, projects: 10, description: 'Get 10 Projects for BDT 1000' }
        ]
    }
}, { timestamps: true });

module.exports = mongoose.model('Admin', AdminSchema);
