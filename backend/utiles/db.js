const mongoose = require("mongoose");

module.exports.dbConnect = async () => {
  const mode = process.env.NODE_ENV || "development";
  try {
    if (mode === "production") {
      await mongoose.connect(
        process.env.DB_PRODUCTION_URL ||
          "mongodb+srv://Admin:Admin@cluster0.hobiyge.mongodb.net/Ecomarce?retryWrites=true&w=majority&appName=Cluster0",
        {
          useNewUrlParser: true,
          useUnifiedTopology: true,
        }
      );
      console.log("Production database connected....");
    } else {
      await mongoose.connect(
        process.env.DB_LOCAL_URL ||
          "mongodb+srv://Admin:Admin@cluster0.hobiyge.mongodb.net/Ecomarce?retryWrites=true&w=majority&appName=Cluster0",
        {
          useNewUrlParser: true,
          useUnifiedTopology: true,
        }
      );
      console.log("Local database connected....");
    }
  } catch (error) {
    console.log("DB connection error:", error.message);
  }
};