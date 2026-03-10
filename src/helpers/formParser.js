import formidable from "formidable";

export const parseForm = (req, res) => {
  return new Promise((resolve, reject) => {
    const form = formidable({ maxFileSize: 15 * 1024 * 1024 }); // 15MB
    const contentType = req.headers["content-type"];
    if (!contentType || !contentType.startsWith("multipart/form-data")) {
      reject(
        new Error("Invalid content type. Use multipart form data instead.")
      );
    }
    form.parse(req, (err, fields, files) => {
      if (err) {
        reject(err);
      } else {
        for (let key in fields) {
          if (Array.isArray(fields[key])) {
            fields[key] = fields[key][0]; // Use the first value if there are multiple
          }
        }
        resolve({ fields, files });
      }
    });
  });
};
