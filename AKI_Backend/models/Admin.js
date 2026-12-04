const mongoose = require('mongoose');

const AdminSchema = new mongoose.Schema({
    username: { type: String, default: 'admin', unique: true },
    password: String,
    announcement: { type: String, default: 'QRARG operates as a non-profit research organization. Your kind support helps us grow and provide quality AI & ML services.' },
    free_project: { type: Number, default: 3 },
    login_text: {
        type: String,
        default: 'Advanced data analysis meets intelligent decision-making. Power your projects with the next generation of neural kinetic models.'
    },
    developer_info: { type: String, default: '' },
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
