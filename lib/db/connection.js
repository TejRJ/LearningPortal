import mongoose from 'mongoose';

let isConnected = false;

export async function connectToDatabase() {
  if (isConnected) {
    return mongoose.connection;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not set in environment variables');
  }

  await mongoose.connect(mongoUri, {
    dbName: 'LearningPortal',
    autoIndex: true
  });

  isConnected = true;
  return mongoose.connection;
}


