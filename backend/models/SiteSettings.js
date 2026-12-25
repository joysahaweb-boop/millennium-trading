const mongoose = require("mongoose");

const siteSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "global", unique: true },
    siteTitle: { type: String, default: "At Millennium Trading - we specialize in sourcing and exporting high-quality used printing equipment." },
    phone: { type: String, default: "+1 (248) 626-7261" },
    email: { type: String, default: "info@millennium-trading.com" },
    stockListUrl: { type: String, default: "#" },
    stockListCategories: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    ],
    stockListPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Equipment" }],
    stockListTitle: { type: String, default: "Current Stock List" },
    sparePartsAllPosts: { type: Boolean, default: true },
    sparePartsTitle: { type: String, default: "Spare Parts" },
    sparePartsPageSize: { type: Number, default: 15 },
    sparePartsCategories: [
      { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    ],
    sparePartsPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Equipment" }],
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
    homeAboutImageUrl: { type: String, default: "" },
    homeAboutImageAlt: { type: String, default: "Millennium Trading Welcome" },
    homeAboutHeading: { type: String, default: "Welcome to Millennium Trading Company LLC" },
    homeAboutSubheading: { type: String, default: "Your Global Partner in Used Printing Equipment" },
    homeAboutParagraph1: { type: String, default: "At Millennium Trading, we specialize in sourcing and exporting high-quality used printing equipment. With years of industry expertise, we help print businesses around the world find the right machines to meet their production goals." },
    homeAboutParagraph2: { type: String, default: "From offset presses to finishing equipment, our team understands the importance of precision, reliability, and value. We have successfully exported equipment around the world — ensuring every piece is carefully dismantled, professionally packed, and shipped with confidence." },
    homeAboutParagraph3: { type: String, default: "Let our knowledge work for you. Whether you’re upgrading, expanding, or just getting started, Millennium Trading is here to help you succeed." },
    homeAboutParagraph4: { type: String, default: "Get in touch today to find the equipment that fits your needs." },
    homeBrowseCategoryIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }], default: undefined },
    homeBrowseManufacturerIds: { type: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }], default: undefined },
  },
  { timestamps: true },
);

module.exports = mongoose.model("SiteSettings", siteSettingsSchema);
