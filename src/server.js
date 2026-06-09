import app from './app.js';
import connectDB from './config/db.js';

connectDB();

app.listen(5000, () => {
    console.log("server is running on port 5000");
});