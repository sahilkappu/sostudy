import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import fs from "fs";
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

export const fileUpload = (path = "uploads", type = 1) => {
  return async (req, res, next) => {
    try {
      const files = req.files;
      const fields = req.fields;

      let fileUrls = {};

      for (const key in files) {
        if (files.hasOwnProperty(key)) {
          const fileList = Array.isArray(files[key])
            ? files[key]
            : [files[key]];
          const isMultiple = Array.isArray(files[key]);

          fileUrls[key] = isMultiple ? [] : null;

          for (const file of fileList) {
            const fileStream = fs.createReadStream(file.filepath);
            const filename = file.originalFilename
              .replaceAll(" ", "-")
              .toLowerCase();
            const uniqueKey = `${path}/${Date.now()}-${filename}`;

            // Upload parameters
            const uploadParams = {
              Bucket: bucketName,
              Key: uniqueKey,
              Body: fileStream,
              ContentType: file.mimetype,
            };

            // Add Content-Disposition if type is 2 (force download)
            if (type === 2) {
              uploadParams.ContentDisposition = "attachment";
            }

            try {
              const command = new PutObjectCommand(uploadParams);
              const response = await client.send(command);

              if (response?.$metadata?.httpStatusCode === 200) {
                const fileInfo = {
                  url: `https://${bucketName}.s3.amazonaws.com/${uniqueKey}`,
                  name: filename,
                };

                // If type is 2 and ContentDisposition isn't supported, fallback using URL query
                // if (type === 2 && !uploadParams.ContentDisposition) {
                //   fileInfo.url += "?response-content-disposition=attachment";
                // }

                if (isMultiple) {
                  fileUrls[key].push(fileInfo);
                } else {
                  fileUrls[key] = fileInfo;
                }
              }
            } catch (error) {
              console.error(`Error uploading file: ${filename}`, error);
            }
          }
        }
      }
      req.body = { ...fields };
      req.files = fileUrls;
      next();
    } catch (error) {
      res.status(500).send("Something went wrong");
    }
  };
};
