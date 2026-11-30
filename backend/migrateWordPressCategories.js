require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/Category');
const Post = require('./models/Post');
const SiteSettings = require('./models/SiteSettings');

const hierarchy = [
  {
    name: 'Categories',
    slug: 'categories',
    children: [
      ['1 color', 'one-color'],
      ['2 color', 'two-color'],
      ['4 color', 'four-color'],
      ['5 color', 'five-color'],
      ['6 color', 'six-color'],
      ['Bookletmaker', 'bookletmaker'],
      ['Coater', 'coater'],
      ['Collator', 'collator'],
      ['CTP', 'ctp'],
      ['Cutter', 'cutter'],
      ['Die Cutter', 'die-cutter'],
      ['Folder/Gluer', 'folder-gluer'],
      ['Folders', 'folders'],
      ['Image Setter', 'image-setter'],
      ['Laminator', 'laminator'],
      ['Microcut', 'microcut-categories'],
      ['Miscellaneous', 'miscellaneous'],
      ['Numbering', 'numbering'],
      ['Perfect Binder', 'perfect-binder'],
      ['Perforator', 'perforator'],
      ['Stitcher', 'stitcher'],
      ['Trimmer', 'trimmer'],
      ['UV', 'uv-coater'],
      ['Web Press', 'web-press-categories'],
      ['Windmill', 'windmill'],
    ],
  },
  {
    name: 'Manufacturers',
    slug: 'manufacturers',
    children: [
      ['Baum', 'baum'],
      ['Bobst', 'bobst'],
      ['Bostitch', 'bostitch'],
      ['Challenge', 'challenge'],
      ['Dominant-Adast', 'dominant-adast'],
      ['Duplo', 'duplo'],
      ['Hamada', 'hamada'],
      ['Hashimoto', 'hashimoto'],
      ['Heidelberg', 'heidelberg-manufacturers'],
      ['Horizon', 'horizon'],
      ['Interlake', 'interlake'],
      ['Itek', 'itek'],
      ['Komori', 'komori'],
      ['Man Roland', 'man-roland'],
      ['Microcut', 'microcut'],
      ['Mitsubishi', 'mitsubishi'],
      ['Muller Martini', 'muller-martini'],
      ['Polar', 'polar'],
      ['Rollem', 'rollem'],
      ['Rosbck', 'rosbck'],
      ['Ryobi', 'ryobi'],
      ['Sakurai', 'sakurai'],
      ['Shinohara', 'shinohara'],
      ['Solna', 'solna'],
      ['Stahl', 'stahl'],
      ['Sulby', 'sulby'],
      ['Wohlenberg', 'wohlenberg'],
    ],
  },
  { name: 'Showcase', slug: 'showcase', children: [] },
  { name: 'Slider', slug: 'slider', children: [] },
  {
    name: 'Type',
    slug: 'type',
    children: [
      ['All', 'all'],
      ['Packaging', 'packaging'],
      ['Post Press / Bindery', 'post-press-bindery'],
      ['Pre Press', 'pre-press'],
      ['Press', 'press'],
      ['Web Press', 'web-press'],
    ],
  },
  { name: 'Forklift', slug: 'forklift', children: [] },
];

const normalize = (value) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]/g, '');

async function main() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not configured.');
  await mongoose.connect(process.env.MONGODB_URI);

  const original = await Category.find().sort({ createdAt: 1 });
  const unused = new Set(original.map((category) => String(category._id)));
  const finalIds = new Set();
  const finalRecords = [];

  async function retainOrCreate(name, slug, parentId = null) {
    const match = original.find((category) =>
      unused.has(String(category._id)) && normalize(category.name) === normalize(name),
    );
    if (match) unused.delete(String(match._id));
    const doc = match || new Category({ name, slug });
    doc.name = name;
    doc.slug = slug;
    doc.parent = parentId;
    await doc.save();
    finalIds.add(String(doc._id));
    finalRecords.push({ name, slug, parent: parentId ? String(parentId) : null, _id: String(doc._id) });
    return doc;
  }

  const roots = new Map();
  for (const root of hierarchy) {
    roots.set(root.name, await retainOrCreate(root.name, root.slug));
  }
  for (const root of hierarchy) {
    const parent = roots.get(root.name);
    for (const [name, slug] of root.children) {
      await retainOrCreate(name, slug, parent._id);
    }
  }

  const leftovers = original.filter((category) => unused.has(String(category._id)));
  for (const category of leftovers) {
    const referenced = await Post.exists({ categories: category._id });
    const hasChildren = await Category.exists({ parent: category._id });
    if (referenced || hasChildren) {
      throw new Error(`Refusing to remove in-use category “${category.name}” (${category._id}).`);
    }
  }

  if (leftovers.length) await Category.deleteMany({ _id: { $in: leftovers.map((category) => category._id) } });

  const selectedLists = await SiteSettings.findOne({ key: 'global' }).select('stockListCategories sparePartsCategories');
  if (selectedLists) {
    selectedLists.stockListCategories = (selectedLists.stockListCategories || []).filter((id) => finalIds.has(String(id)));
    selectedLists.sparePartsCategories = (selectedLists.sparePartsCategories || []).filter((id) => finalIds.has(String(id)));
    await selectedLists.save();
  }

  console.log(JSON.stringify({ createdOrUpdated: finalRecords.length, removedUnused: leftovers.map(({ name }) => name), total: finalIds.size, hierarchy: finalRecords }, null, 2));
}

main()
  .catch((error) => {
    console.error('Category migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => mongoose.disconnect());