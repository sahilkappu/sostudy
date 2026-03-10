import { S3Client, DeleteObjectCommand } from "@aws-sdk/client-s3";
import {
  AWS_ACCESS_KEY_ID,
  AWS_REGION,
  AWS_S3_BUCKET_NAME,
  AWS_SECRET_ACCESS_KEY,
} from "../constants/environment.js";
const client = new S3Client({
  region: AWS_REGION,
  credentials: {
    accessKeyId: AWS_ACCESS_KEY_ID,
    secretAccessKey: AWS_SECRET_ACCESS_KEY,
  },
});

const bucketName = AWS_S3_BUCKET_NAME;

export const deleteFile = async (path) => {
  const filename = path?.split("/");

  const key =
    filename[filename?.length - 2] + "/" + filename[filename?.length - 1];

  const params = {
    Bucket: bucketName, // The name of the S3 bucket
    Key: key, // The name (or key) of the file to delete
  };

  try {
    const command = new DeleteObjectCommand(params);
    // Send the command to delete the file
    await client.send(command);
  } catch (error) {
    console.error(`Error deleting file: ${key}`, error?.message);
    throw error;
  }
};
