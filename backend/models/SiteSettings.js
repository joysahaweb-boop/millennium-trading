const mongoose = require("mongoose");

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true },
    phone: { type: String, default: "+1 (248) 626-7261" },
    email: { type: String, default: "info@millennium-trading.com" },
    stockListUrl: { type: String, default: "#" },
    stockListCategories: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    ],
    stockListPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
    stockListTitle: { type: String, default: "Current Stock List" },
    sparePartsAllPosts: { type: Boolean, default: true },
    sparePartsTitle: { type: String, default: "Spare Parts" },
    sparePartsPageSize: { type: Number, default: 15 },
    sparePartsCategories: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    ],
    sparePartsPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
    logoUrl: { type: String, default: "" },
    faviconUrl: { type: String, default: "" },
    whatsappUrl: { type: String, default: "" },
    messengerUrl: { type: String, default: "" },
    viberUrl: { type: String, default: "" },
    copyrightText: {
      type: String,
      default: "millenniumtrading 2011 All Rights Reserved",
    },
    smtpHost: { type: String, default: "" },
    smtpPort: { type: Number, default: 587 },
    smtpEncryption: {
      type: String,
      enum: ["none", "ssl", "tls"],
      default: "tls",
    },
    smtpUsername: { type: String, default: "" },
    smtpPasswordEncrypted: { type: String, default: "", select: false },
    smtpFromEmail: { type: String, default: "" },
    smtpFromName: { type: String, default: "Millennium Trading" },
    smtpRecipientEmail: {
      type: String,
      default: "info@millennium-trading.com",
    },
    aboutYoutubeUrl: { type: String, default: "" },
    aboutPaymentLogoUrl: { type: String, default: "" },
    aboutLogoSlides: [
      {
        url: { type: String, default: "" },
        alt: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true },
);

module.exports = mongoose.model("SiteSettings", siteSettingsSchema);
