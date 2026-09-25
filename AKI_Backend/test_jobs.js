const mongoose = require('mongoose');
mongoose.connect('mongodb://127.0.0.1:27017/aki_db');

mongoose.connection.on('open', async () => {
    try {
        const jobs = await mongoose.connection.db.collection('jobs').find().sort({_id: -1}).limit(2).toArray();
        console.log(JSON.stringify(jobs, null, 2));
    } catch (e) {
        console.error(e);
    }
    process.exit(0);
});
