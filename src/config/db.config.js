import { connect as _connect } from "mongoose";
import { MONGO_URL } from "../constants/environment.js";
import listenToUserStatusChanges from "../helpers/firebaseListener.js";

const connectDb = async () => {
  try {
    const connect = await _connect(MONGO_URL);
    console.log("CONNECTED", connect.connection.host, connect.connection.name);
    listenToUserStatusChanges();
  } catch (err) {
    process.exit(1);
  }
};

export default connectDb;
