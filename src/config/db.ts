// import mongoose from "mongoose";
// import colors from "colors"; // Use colors/safe for better type support if needed

// /**
//  * Asynchronously connects to the MongoDB database.
//  * The connection string is read from the MONGO_URI environment variable.
//  * Logs a success message on connection or an error message on failure.
//  */
// const connectDB = async () => {
//   try {
//     // Check if the MONGO_URI is provided
//     const mongoUri = process.env.MONGO_URI;
//     if (!mongoUri) {
//       console.error(
//         colors.red.bold("❌ FATAL ERROR: MONGO_URI is not defined.")
//       );
//       console.log("Please set it in your .env file.");
//       process.exit(1); // Exit the process with failure
//     }

//     // Attempt to connect to the database
//     const conn = await mongoose.connect(mongoUri);

//     console.log(
//       colors.cyan.underline(
//         `✅ MongoDB Connected Successfully: ${conn.connection.host}`
//       )
//     );
//   } catch (error) {
//     const errorMessage = error instanceof Error ? error.message : "Unknown error";
//     console.error(
//       colors.red.bold(`❌ MongoDB Connection Error: ${errorMessage}`)
//     );
//     process.exit(1); // Exit the process with failure
//   }
// };

// export default connectDB;


import mongoose from "mongoose";
import colors from "colors";

const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error(colors.red.bold("❌ FATAL ERROR: MONGO_URI is not defined."));
      process.exit(1);
    }

    // 👇 આ Options ઉમેરવાથી Timeout નો પ્રોબ્લેમ સોલ્વ થશે
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000, // 5 સેકન્ડ સુધી રાહ જુઓ
      socketTimeoutMS: 45000, // 45 સેકન્ડ સુધી સોકેટ ચાલુ રાખો
    });

    console.log(
      colors.cyan.underline(
        `✅ MongoDB Connected Successfully: ${conn.connection.host}`
      )
    );

    // 👇 જો કનેક્શન તૂટી જાય તો જાણ કરો
    mongoose.connection.on('error', err => {
      console.error(colors.red(`❌ MongoDB Connection Error: ${err}`));
    });

    mongoose.connection.on('disconnected', () => {
      console.warn(colors.yellow('⚠️ MongoDB Disconnected. Reconnecting...'));
    });

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error(colors.red.bold(`❌ MongoDB Connection Error: ${errorMessage}`));
    process.exit(1);
  }
};

export default connectDB;