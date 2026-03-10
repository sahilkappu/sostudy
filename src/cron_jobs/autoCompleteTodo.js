import Todo from "../models/todosModal.js";
export const AutoCompleteTodo = async () => {
  try {
    const oneDayAgo = new Date();
    oneDayAgo.setDate(oneDayAgo.getDate() - 1);

    const result = await Todo.updateMany(
      {
        status: "pending",
        due_date: { $lte: oneDayAgo },
      },
      {
        $set: {
          status: "completed",
          completed_at: new Date(),
        },
      }
    );

    console.log(`[CRON] Auto-completed ${result.modifiedCount} todos`);
  } catch (error) {
    console.error("[CRON] Auto complete failed:", error);
  }
};
