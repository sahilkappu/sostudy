import { CronJob } from "cron";
import { deleteInactiveAccountsAndOTPs } from "./deleteInactiveAccountsAndOTPs.js";
import { trialChecker } from "./trialChecker.js";
import { StudentMettingsScheduler } from "./schedular.js";
import { AutoCompleteTodo } from "./autoCompleteTodo.js";

export const DeleteInactiveAccounts = new CronJob(
  "0 0 * * *",
  deleteInactiveAccountsAndOTPs
);

export const MeetingsSchedular = new CronJob(
  "0 0 * * *",
  StudentMettingsScheduler
);
export const TodoAutoCompleteSchedular = new CronJob(
  "0 0 * * *",
  AutoCompleteTodo
);

export const StudentTrialChecker = new CronJob("0 0 * * *", trialChecker);
