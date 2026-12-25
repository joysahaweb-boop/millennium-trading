function generateSEOFields(postData) {
  const title = String(postData.title || '').replace(/\s+/g, ' ').trim();
  const contentText = String(postData.content || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
  const excerptText = String(postData.excerpt || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const metaTitle = String(postData.metaTitle || '').trim().slice(0, 60) || title.slice(0, 60);
  const sourceDescription = excerptText || contentText;
  const generatedDescription = sourceDescription.length >= 120
    ? sourceDescription
    : `${title}. Explore equipment details and available photos. Contact Millennium Trading for availability, pricing and additional information.`;
  const metaDescription = String(postData.metaDescription || '').trim().slice(0, 160)
    || generatedDescription.slice(0, 160).trim();
  const keywordSource = title.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const focusKeyword = String(postData.focusKeyword || '').trim() || keywordSource.split(' ').filter(Boolean).slice(0, 4).join(' ');
  return { focusKeyword, metaTitle, metaDescription };
}

function analyzeSEO(postData) {
  const suggestions = [];
  const title = (postData.title || '').trim();
  const focusKeyword = (postData.focusKeyword || '').trim().toLowerCase();
  const metaDescription = (postData.metaDescription || '').trim();
  const metaTitle = (postData.metaTitle || '').trim();
  const content = (postData.content || '').trim();
  const featuredImage = (postData.featuredImage || '').trim();
  const imageAlt = (postData.imageAlt || '').trim();

  // 1. Focus Keyword Check
  if (!focusKeyword) suggestions.push('Set a focus keyword for this equipment.');
  else if (!title.toLowerCase().includes(focusKeyword)) {
    suggestions.push(`Include your focus keyword ("${focusKeyword}") in the equipment title.`);
  }

  // 2. Meta Description Length Check (120 - 160 characters)
  if (!metaDescription) suggestions.push('Add a meta description between 120 and 160 characters.');
  else if (metaDescription.length < 120) suggestions.push('Expand the meta description to at least 120 characters.');
  else if (metaDescription.length > 160) suggestions.push('Shorten your meta description to under 160 characters.');

  // 3. Meta Title Check
  if (!metaTitle) suggestions.push('Add a custom meta title.');
  else if (metaTitle.length > 60) suggestions.push('Shorten the meta title to 60 characters or fewer.');

  // 4. Content Length Check (at least 300 words)
  const wordCount = content.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length;
  if (wordCount < 300) suggestions.push(`Write more content. Current word count is ${wordCount} (aim for at least 300 words).`);

  // 5. Featured Image & Alt Text Check
  if (!featuredImage) {
    suggestions.push("Add a featured image to make the equipment visually appealing.");
  } else {
    if (!imageAlt) suggestions.push('Add alt text to your featured image for better accessibility and SEO.');
  }

  // Count six independently actionable checks: focus keyword, title, description,
  // meta title, useful content length, and featured-image alt text.
  let checksPassed = 0;
  if (focusKeyword) checksPassed++;
  if (focusKeyword && title.toLowerCase().includes(focusKeyword)) checksPassed++;
  if (metaDescription.length >= 120 && metaDescription.length <= 160) checksPassed++;
  if (metaTitle && metaTitle.length <= 60) checksPassed++;
  if (wordCount >= 300) checksPassed++;
  if (featuredImage && imageAlt) checksPassed++;

  let seoScore = 'Poor';
  if (checksPassed >= 5) {
    seoScore = 'Good';
  } else if (checksPassed >= 3) {
    seoScore = 'Needs Improvement';
  } else {
    seoScore = 'Poor';
  }

  if (suggestions.length === 0) {
    suggestions.push("Great job! Your SEO health is looking fantastic.");
  }

  return { seoScore, seoSuggestions: suggestions };
}

function formatTimeSpent(seconds) {
  if (!seconds || seconds <= 0) return '0s';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${secs}s`;
}

module.exports = { analyzeSEO, generateSEOFields, formatTimeSpent };
