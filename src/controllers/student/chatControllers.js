import { Timestamp } from "firebase-admin/firestore";
import { db } from "../../config/firebase.js";
import { generateRandomString } from "../../helpers/index.js";
import Group from "../../models/groupModel.js";
import OneToOneChat from "../../models/oneToOneChatModel.js";
import Student from "../../models/studentModel.js";
import Teacher from "../../models/teacherModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import mongoose from "mongoose";

function filterUnreadMessages(messages = [], userId) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return [];
  }

  const sortedMessages = messages
    .slice()
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const lastMatchingIndex = sortedMessages
    .slice()
    .reverse()
    .findIndex(
      (message) => Array.isArray(message.read) && message.read.includes(userId)
    );

  // Adjust the index because `findIndex` operates on the reversed array
  const actualIndex =
    lastMatchingIndex === -1
      ? -1
      : sortedMessages.length - 1 - lastMatchingIndex;

  return sortedMessages.filter((_, index) => index > actualIndex);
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
          (a, b) => new Date(a?.createdAt) - new Date(b?.createdAt)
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
      const otherParticipant = chat.participants?.find(
        (p) => p._id?.toString() !== usersid
      ); // Filter out the current user from participants

      // If no other participant is found, skip adding this chat
      if (!otherParticipant) {
        return null; // Return null instead of an empty object
      }

      // Sort messages by `createdAt` to ensure the last message is based on time
      const sortedMessages = [...chat.messages].sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
      );
      const lastMessage = sortedMessages[sortedMessages.length - 1]; // Get the last message based on time
      const participants = chat.participants.map((p) => p._id);

      let name = otherParticipant?.studentFirstName
        ? otherParticipant.studentFirstName +
          " " +
          otherParticipant.studentLastName
        : "Unknown";

      if (chat?.teacher?._id) {
        name = chat.teacher.firstName + " " + chat.teacher.lastName;
      }

      return {
        id: otherParticipant._id,
        chatId: chat.chatId,
        chatType: "individual",
        name: name, // Use the other participant's name
        isTeacher: Boolean(chat?.teacher?._id),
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
    let { search } = req.query;
    const user = await Student.findOne({ userID: id });

    const groups = await Group.find({
      students: user?._id,
      teacherId: { $exists: true },
    })
      .populate("teacherId", "-availability")
      .select("title students createdAt")
      .populate("students", "-availability")
      .lean();

    // Fetch one-to-one chats where the user is a participant
    const oneToOneChats = await OneToOneChat.find({
      participants: user?._id,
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
            createdAt: new Date(data?.createdAt.toDate()), // Convert Firestore Timestamp to JavaScript Date
          };
        });
        return {
          groupId: group._id,
          title: group.title,
          teacher: group?.teacherId,
          members: [...group.students, group?.teacherId],
          createdAt: group.createdAt,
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

        let groupsCommon = await Group.find({
          students: { $all: chat.participants[0]?._id },
        }).select("title");
        if (chat?.teacher?._id) {
          groupsCommon = await Group.find({
            teacherId: chat.teacher._id,
            students: { $all: chat.participants[0]?._id },
          });
          chat.participants.push(chat.teacher);
        }
        return {
          chatId,
          participants: chat.participants,
          createdAt: chat.createdAt,
          blockedBy: chat.blockedBy,
          isBlocked: chat.isBlocked,
          isReported: chat.isReported,
          reportedBy: chat.reportedBy,
          commonGroups: groupsCommon,
          teacher: chat.teacher,
          messages,
        };
      })
    );

    // Format the group and individual chat data
    const formattedGroups =
      groupsWithChats.length > 0
        ? formatChatData(groupsWithChats, true, user?._id)
        : [];
    const formattedIndividuals =
      oneToOneChatsWithMessages.length > 0
        ? formatChatData(oneToOneChatsWithMessages, false, user?._id)
        : [];

    const chats = [...formattedGroups, ...formattedIndividuals];
    const sortedChats = chats.sort(
      (a, b) => new Date(b.time) - new Date(a.time)
    );

    if (!search) {
      return response.success(sortedChats, "Chats fetched successfully");
    }
    const filteredChats = sortedChats.filter((chat) =>
      chat.name.toLowerCase().includes(search.toLowerCase())
    );
    response.success(filteredChats, "Chats fetched successfully");
  } catch (err) {
    response.error(err?.message || "An error occurred while fetching chats");
  }
};

export const createChat = async (req, res) => {
  const response = new ApiResponse(res);
  const { receiverid } = req.params;
  const { isTeacher } = req.query;
  const { id } = req.user;

  try {
    // Identify who is the sender
    const user =
      (await Student.findOne({ userID: id })) ||
      (await Teacher.findOne({ userID: id }));
    if (!user) return response.notFound("User not found");

    // Identify receiver
    let receiver = isTeacher
      ? await Teacher.findById(receiverid)
      : await Student.findById(receiverid);

    if (!receiver) return response.notFound("Recipient not found");

    // Cast both IDs to ObjectId for reliable comparison
    const userId = new mongoose.Types.ObjectId(user._id);
    const receiverId = new mongoose.Types.ObjectId(receiver._id);

    // Check if chat exists
    let chat = await OneToOneChat.findOne({
      participants: { $all: [userId, receiverId] },
    });

    if (!chat) {
      chat = new OneToOneChat({
        participants: [userId, receiverId],
        teacher: isTeacher ? receiverId : user.isTeacher ? userId : undefined,
      });
      await chat.save();
    }

    response.success(chat, "Chat created successfully");
  } catch (err) {
    console.error(err);
    response.error(err?.message || "An error occurred while creating the chat");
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

export const blockChat = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const student = await Student.findOne({ userID: id }, { _id: 1 });

    const { chatId } = req.params;
    const chat = await OneToOneChat.findOneAndUpdate(
      { _id: chatId },
      { blockedBy: student?._id, isBlocked: true }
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
    const student = await Student.findOne({ userID: id }, { _id: 1 });

    const { chatId } = req.params;
    const chat = await OneToOneChat.findOneAndUpdate(
      { _id: chatId },
      { reportedBy: student?._id, isReported: true }
    );
    response.success(chat, "Chat Reported Successfully");
  } catch (error) {
    console.log(error);
    response.error(error?.message || "Error in blocking chat");
  }
};
