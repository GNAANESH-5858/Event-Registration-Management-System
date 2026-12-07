import dns from 'node:dns';
import mongoose from 'mongoose';

// Node on this Windows PC falls back to 127.0.0.1 for DNS, which breaks the
// mongodb+srv:// lookup. Use public DNS servers for Node's lookups instead.
dns.setServers(['8.8.8.8', '1.1.1.1']);

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;
