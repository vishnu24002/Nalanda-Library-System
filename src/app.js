const express = require('express');
const cors = require('cors');
const { ApolloServer } = require('apollo-server-express');
const typeDefs = require('./graphql/typeDefs');
const resolvers = require('./graphql/resolvers');
const { verifyToken } = require('./utils/jwt');
const User = require('./models/User');


const authRoutes = require('./routes/auth');
const bookRoutes = require('./routes/books');
const borrowingRoutes = require('./routes/borrowing');

const createApp = async () => {
    const app = express();


    app.use(cors());


    const apolloServer = new ApolloServer({
        typeDefs,
        resolvers,
        context: async ({ req }) => {
            let user = null;

            try {
                const authHeader = req.headers.authorization;
                if (authHeader && authHeader.startsWith('Bearer ')) {
                    const token = authHeader.replace('Bearer ', '');
                    const decoded = verifyToken(token);
                    user = await User.findById(decoded.userId);
                }
            } catch (error) {
                console.error('Token verification failed:', error);
            }

            return { user };
        },
        introspection: true,
        formatError: (error) => {
            console.error('GraphQL Error:', error);
            return {
                message: error.message,
                code: error.extensions?.code || 'INTERNAL_SERVER_ERROR',
                path: error.path
            };
        }
    });

    await apolloServer.start();
    apolloServer.applyMiddleware({ app, path: '/graphql' });


    app.use(express.json());
    app.use(express.urlencoded({ extended: true }));


    app.use('/api/auth', authRoutes);
    app.use('/api/books', bookRoutes);
    app.use('/api/borrow', borrowingRoutes);


    app.get('/health', (req, res) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });


    app.use((err, req, res, next) => {
        console.error('Error:', err);
        res.status(err.status || 500).json({
            success: false,
            message: err.message || 'Internal Server Error'
        });
    });


    app.use((req, res) => {
        res.status(404).json({
            success: false,
            message: 'Route not found'
        });
    });

    return { app, apolloServer };
};

module.exports = createApp;
