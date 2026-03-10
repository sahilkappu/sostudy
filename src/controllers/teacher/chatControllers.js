import mongoose from "mongoose";
import { db } from "../../config/firebase.js";
import Group from "../../models/groupModel.js";
import OneToOneChat from "../../models/oneToOneChatModel.js";
import Student from "../../models/studentModel.js";
import Teacher from "../../models/teacherModel.js";
import ApiResponse from "../../utils/ApiResponse.js";

function filterUnreadMessages(messages = [], userId) {
  const sortedMessages = messages.sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );

  const lastMatchingIndex = sortedMessages
    .slice()
    .reverse()
    .findIndex((message) => message?.read?.includes(userId));

  // Adjust the index because `findIndex` operates on the reversed array
  const actualIndex =
    lastMatchingIndex === -1
      ? -1
      : sortedMessages.length - 1 - lastMatchingIndex;

  const fmessages = messages
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .filter((message, index, allMessages) => {
      return index > actualIndex;
    });

  return fmessages;
}

// Helper function to format chat data
const formatChatData = (chatData, isGroup = false, userId) => {
  // Check if chatData is empty upfront and return an empty array if true
  if (!Array.isArray(chatData) || chatData.length === 0) {
    return [];
  }

  return chatData
    .map((chat) => {
      // Format group chat data
      if (isGroup) {
        // Sort messages by `createdAt` to ensure the last message is based on time
        const sortedMessages = [...chat.messages].sort(
          (a, b) => new Date(a.createdAt) - new Date(b?.createdAt)
        );

        const lastMessage = sortedMessages[sortedMessages.length - 1]; // Get the last message based on time

        let unreadCount = 0;

        if (lastMessage?.senderId !== userId?.toString()) {
          // If the last message is not read by me, calculate unread messages

          const messages = filterUnreadMessages(
            sortedMessages,
            userId?.toString()
          );

          unreadCount = messages.length;
          // Count unread messages
        }

        return {
          id: chat.groupId,
          chatId: chat.groupId,
          teacherId: chat?.teacher,
          chatType: "group",
          name: chat.title,
          time: lastMessage?.createdAt || null, // Ensure time is null if no last message exists
          message: lastMessage
            ? {
                text: lastMessage?.text,
                fileUrl: lastMessage?.fileUrl,
                fileType: lastMessage?.fileType,
                senderId: lastMessage?.senderId,
                time: lastMessage?.createdAt,
              }
            : null, // Set to null if no last message exists
          is_active: chat.isActive, // Assuming you have a flag to indicate whether the chat is active
          image: chat.image || "", // Assuming you have a property for user images in the group or chat participants
          unread_count: unreadCount, // Count of unread messages
          members: chat.members, // Assuming you have a property for group members
        };
      }

      const usersid = userId?.toString();
      // Format individual chat data
      const otherParticipants = chat.participants.filter(
        (p) => p._id?.toString() !== usersid
      ); // Filter out the current user from participants

      // If no other participant is found, skip adding this chat
      if (otherParticipants.length === 0) {
        return null; // Return null instead of an empty object
      }

      const otherParticipant = otherParticipants[0]; // Get the first non-user participant

      // Sort messages by `createdAt` to ensure the last message is based on time
      const sortedMessages = [...chat.messages].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
      const lastMessage = sortedMessages[sortedMessages.length - 1]; // Get the last message based on time
      const participants = chat.participants.map((p) => p._id);

      const name = otherParticipant?.studentFirstName
        ? otherParticipant.studentFirstName +
          " " +
          otherParticipant.studentLastName
        : otherParticipant?.firstName
        ? otherParticipant.firstName + " " + otherParticipant.lastName
        : "Unknown";

      return {
        id: otherParticipant._id,
        chatId: chat.chatId,
        chatType: "individual",
        name: name, // Use the other participant's name
        time: lastMessage?.createdAt || null, // Ensure time is null if no last message exists
        message: lastMessage
          ? {
              text: lastMessage?.text,
              fileUrl: lastMessage?.fileUrl,
              fileType: lastMessage?.fileType,
              senderId: lastMessage?.senderId,
              time: lastMessage?.createdAt || null,
            }
          : null, // Set to null if no last message exists
        is_active: chat.isActive, // Assuming you have a flag to indicate whether the chat is active
        image: otherParticipant?.profileImage || "", // Assuming the other participant has an image
        commonGroups: chat.commonGroups, // Assuming you have a property for common groups
        blockedBy: chat.blockedBy,
        isBlocked: chat.isBlocked,
        isOnline: otherParticipant?.userID?.isOnline || false,
        lastOnline: otherParticipant?.userID?.lastOnline || null,
        isReported: chat.isReported,
        reportedBy: chat.reportedBy,
        members: participants, // Assuming you have a property for chat participants
        unread_count: sortedMessages.filter(
          (msg) => !msg.read && msg.senderId !== userId?.toString()
        ).length, // Count of unread messages
      };
    })
    .filter((chat) => chat !== null); // Remove null values from the array
};

// Get chats for a user (both group and individual)
export const getChats = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const user = await Teacher.findOne({ userID: id });

    // Fetch groups from MongoDB where the user is a member
    const groups = await Group.find({ teacherId: user?._id })
      .select("title students createdAt")
      .populate({
        path: "students",
        select: "-availability",
        populate: {
          path: "userID",
          select: "-password",
        },
      })
      .populate({
        path: "teacherId",
        select: "-availability",
        populate: {
          path: "userID",
          select: "-password",
        },
      });

    // Fetch one-to-one chats where the user is a participant
    const oneToOneChats = await OneToOneChat.find({
      teacher: user?._id,
    })
      .populate({
        path: "participants",
        select: "-availability",
        populate: {
          path: "userID",
          select: "-password",
        },
      })
      .populate({
        path: "teacher",
        select: "-availability",
        populate: {
          path: "userID",
          select: "-password",
        },
      });

    // Fetch group chat messages from Firebase
    const groupsWithChats = await Promise.all(
      groups.map(async (group) => {
        const chatsSnapshot = await db
          .collection("groups")
          .doc(group._id.toString())
          .collection("messages")
          .orderBy("createdAt", "desc")
          .limit(10)
          .get();

        const messages = chatsSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            ...data,
            createdAt: data.createdAt?.toDate(), // Convert Firestore Timestamp to JavaScript Date
          };
        });
        return {
          groupId: group._id,
          title: group.title,
          members: [...group.students, group?.teacherId],
          createdAt: group.createdAt,
          teacher: user?.id,
          messages,
        };
      })
    );

    // Fetch one-to-one chat messages from Firebase
    const oneToOneChatsWithMessages = await Promise.all(
      oneToOneChats.map(async (chat) => {
        const chatId = chat._id.toString();
        const chatsSnapshot = await db
          .collection("chats")
          .doc(chatId)
          .collection("messages")
          .orderBy("createdAt", "desc")
          .limit(10)
          .get();

        const messages = chatsSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            ...data,
            createdAt: data.createdAt?.toDate(), // Convert Firestore Timestamp to JavaScript Date
          };
        });
        chat.participants?.push(user);

        const other = chat.participants.find(
          (p) => p._id?.toString() !== user?._id?.toString()
        );
        // const otherP = others[0];
        const groupsCommon = await Group.find({
          teacherId: user?._id,
          students: { $all: [other] },
        }).select("title");

        return {
          chatId,
          participants: chat.participants,
          createdAt: chat.createdAt,
          commonGroups: groupsCommon,
          blockedBy: chat.blockedBy,
          isBlocked: chat.isBlocked,
          isReported: chat.isReported,
          reportedBy: chat.reportedBy,
          messages,
        };
      })
    );

    // Format the group and individual chat data
    const formattedGroups = formatChatData(groupsWithChats, true, user?._id);
    const formattedIndividuals = formatChatData(
      oneToOneChatsWithMessages,
      false,
      user?._id
    );

    const chats = [...formattedGroups, ...formattedIndividuals];
    const sortedChats = chats.sort(
      (a, b) => new Date(b.time) - new Date(a.time)
    );

    response.success(sortedChats, "Chats fetched successfully");
  } catch (err) {
    response.error(err?.message || "An error occurred while fetching chats");
  }
};

export const createChat = async (req, res) => {
  const response = new ApiResponse(res);
  const { receiverid } = req.params;
  const { id } = req.user;

  try {
    const user = await Teacher.findOne({ userID: id });
    const receiver = await Student.findById(receiverid);
    if (!receiver) {
      return response.notFound("Recipient not found");
    }

    // Ensure IDs are ObjectId
    const userId = new mongoose.Types.ObjectId(user._id);
    const receiverId = new mongoose.Types.ObjectId(receiverid);

    // Proper query
    let chat = await OneToOneChat.findOne({
      participants: { $all: [userId, receiverId] },
    });

    if (!chat) {
      chat = new OneToOneChat({
        participants: [userId, receiverId],
        teacher: userId,
      });
      await chat.save();
    }

    response.success(chat, "Chat created successfully");
  } catch (err) {
    console.error(err);
    response.error(err?.message || "An error occurred while creating chat");
  }
};

export const blockChat = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const teacher = await Teacher.findOne({ userID: id }, { _id: 1 });

    const { chatId } = req.params;
    const chat = await OneToOneChat.findOneAndUpdate(
      { _id: chatId },
      { blockedBy: teacher?._id, isBlocked: true }
    );
    response.success(chat, "Chat Blocked Successfully");
  } catch (error) {
    console.log(error);
    response.error(error?.message || "Error in blocking chat");
  }
};
export const unblockChat = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { chatId } = req.params;
    const chat = await OneToOneChat.findOneAndUpdate(
      { _id: chatId },
      { blockedBy: null, isBlocked: false }
    );
    response.success(chat, "Chat Blocked Successfully");
  } catch (error) {
    console.log(error);
    response.error(error?.message || "Error in blocking chat");
  }
};

export const reportChat = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const teacher = await Teacher.findOne({ userID: id }, { _id: 1 });

    const { chatId } = req.params;
    const chat = await OneToOneChat.findOneAndUpdate(
      { _id: chatId },
      { reportedBy: teacher?._id, isReported: true }
    );
    response.success(chat, "Chat Reported Successfully");
  } catch (error) {
    console.log(error);
    response.error(error?.message || "Error in blocking chat");
  }
};

export const handleMediaUpload = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const { file } = req.files;

    if (!file) {
      return response.badRequest("File URL is required");
    }
    response.success({ file: file[0]?.url }, "File uploaded successfully");
  } catch (err) {
    console.error(err);
    response.error(
      err?.message || "An error occurred while uploading the file"
    );
  }
};
