const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Admin = require('./models/Admin');
const Category = require('./models/Category');
const Post = require('./models/Post');
require('dotenv').config();

async function seed() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/millennium_blog';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB for seeding...');

    // 1. Seed Default Admin
    const adminEmail = 'admin@millennium.com';
    const existingAdmin = await Admin.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await Admin.create({
        email: adminEmail,
        password: hashedPassword
      });
      console.log(`Default admin created: ${adminEmail} / admin123`);
    } else {
      console.log('Default admin already exists.');
    }

    // 2. Seed Default Categories
    const defaultCategories = [
      { name: 'Technology', slug: 'technology', description: 'Latest tech news, trends, and tutorials.' },
      { name: 'Business & Finance', slug: 'business-finance', description: 'Insights into trading, markets, and entrepreneurship.' },
      { name: 'Lifestyle', slug: 'lifestyle', description: 'Productivity, daily tips, and personal growth.' }
    ];

    const categoryDocs = [];
    for (const cat of defaultCategories) {
      let existingCat = await Category.findOne({ slug: cat.slug });
      if (!existingCat) {
        existingCat = await Category.create(cat);
        console.log(`Created category: ${cat.name}`);
      }
      categoryDocs.push(existingCat._id);
    }

    // 3. Seed Sample Published Post
    const sampleSlug = 'welcome-to-millennium-trading-blog';
    const existingPost = await Post.findOne({ slug: sampleSlug });
    if (!existingPost) {
      await Post.create({
        title: 'Welcome to Millennium Trading Blog',
        slug: sampleSlug,
        content: '<p>Welcome to our official publication platform! Here we share expert insights on technology, financial markets, trading strategies, and daily productivity.</p><p>Explore our latest articles, learn from industry experts, and stay ahead of the curve.</p>',
        excerpt: 'Welcome to our official publication platform! Discover expert insights on technology, financial markets, and trading.',
        featuredImage: '',
        imageAlt: 'Millennium Trading Welcome',
        categories: [categoryDocs[0], categoryDocs[1]],
        status: 'Published',
        focusKeyword: 'trading blog',
        metaTitle: 'Welcome to Millennium Trading Blog',
        metaDescription: 'Discover expert insights on technology, financial markets, and trading strategies on the Millennium Trading Blog.',
        seoScore: 'Good',
        seoSuggestions: ['Great job! Your SEO health is looking fantastic.'],
        views: 42,
        totalTimeSpentSeconds: 315,
        averageTimeSpentSeconds: 7.5,
        publishedAt: new Date()
      });
      console.log('Sample published post created.');
    } else {
      console.log('Sample post already exists.');
    }

    console.log('Seeding completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
}

seed();
