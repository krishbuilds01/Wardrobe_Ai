const mongoose = require("mongoose");

let connecting = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not defined");
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGODB_URI).catch((e) => {
      connecting = null;
      throw e;
    });
  }
  await connecting;
  return mongoose.connection;
};

module.exports = connectDB;
