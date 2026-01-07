require('dotenv').config();
const createApp = require('./src/app');
const connectDB = require('./src/config/db');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {

        await connectDB();


        const { app, apolloServer } = await createApp();


        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT} 
                http://localhost:${PORT}
      `);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
};

startServer();
