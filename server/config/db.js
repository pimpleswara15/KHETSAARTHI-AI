import mongoose from 'mongoose';

export async function connectDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error(
      'MONGO_URI environment variable is missing. Configure it in .env before starting the server.'
    );
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  if (process.env.NODE_ENV !== 'production') {
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}`);
  }
  return conn;
}

