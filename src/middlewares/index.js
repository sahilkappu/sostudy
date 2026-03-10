export const parseSubjects = (req, res, next) => {
  const { subjects } = req.fields;
  req.fields.subjects = JSON.parse(subjects);
  next();
};
