import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    senderUsername: {
      type: String,
      required: true,
      trim: true,
    },
    senderAvatarColor: {
      type: String,
      default: "#00a884",
    },
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    content: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: "",
    },
    imageUrl: {
      type: String,
      default: null,
    },
    type: {
      type: String,
      enum: ["text", "image", "system"],
      default: "text",
    },
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        ret.roomId = ret.room?.toString();
        ret.senderId = ret.sender ? ret.sender.toString() : null;
        ret.recipientId = ret.recipient ? ret.recipient.toString() : null;
        delete ret._id;
        delete ret.__v;
        delete ret.room;
        delete ret.sender;
        delete ret.recipient;
        return ret;
      },
    },
  }
);

messageSchema.index({ room: 1, createdAt: -1 });

export const Message = mongoose.model("Message", messageSchema);
