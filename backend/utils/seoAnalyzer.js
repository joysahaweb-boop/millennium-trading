function generateSEOFields(postData) {
  const title = String(postData.title || '').replace(/\s+/g, ' ').trim();
  const contentText = String(postData.content || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
  const excerptText = String(postData.excerpt || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const metaTitle = String(postData.metaTitle || '').trim().slice(0, 60) || title.slice(0, 60);
  const sourceDescription = excerptText || contentText || title;
  const generatedDescription = sourceDescription.length >= 120
    ? sourceDescription
    : `${sourceDescription}${sourceDescription ? '. ' : ''}View photos, specifications and availability for this equipment. Contact Millennium Trading for pricing and details. Browse our inventory and request more information today.`;
  const metaDescription = String(postData.metaDescription || '').trim().slice(0, 160)
    || generatedDescription.slice(0, 160).trim();
  const keywordSource = title.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim();
  const focusKeyword = String(postData.focusKeyword || '').trim() || keywordSource.split(' ').filter(Boolean).slice(0, 4).join(' ');
  return { focusKeyword, metaTitle, metaDescription };
}

function analyzeSEO(postData) {
  const suggestions = [];
  let scorePoints = 0;

  const title = (postData.title || '').trim();
  const focusKeyword = (postData.focusKeyword || '').trim().toLowerCase();
  const metaDescription = (postData.metaDescription || '').trim();
  const metaTitle = (postData.metaTitle || '').trim();
  const content = (postData.content || '').trim();
  const featuredImage = (postData.featuredImage || '').trim();
  const imageAlt = (postData.imageAlt || '').trim();

  // 1. Focus Keyword Check
  if (!focusKeyword) {
    suggestions.push("Set a focus keyword for this post.");
  } else {
    scorePoints += 1;
    // Check if keyword in title
    if (title.toLowerCase().includes(focusKeyword)) {
      scorePoints += 1;
    } else {
      suggestions.push(`Include your focus keyword ("${focusKeyword}") in the post title.`);
    }
  }

  // 2. Meta Description Length Check (120 - 160 characters)
  if (!metaDescription) {
    suggestions.push("Add a meta description (under 160 characters).");
  } else if (metaDescription.length > 160) {
    suggestions.push("Shorten your meta description to under 160 characters.");
  } else {
    scorePoints += 1;
  }

  // 3. Meta Title Check
  if (!metaTitle) {
    suggestions.push("Add a custom meta title.");
  } else {
    scorePoints += 1;
  }

  // 4. Content Length Check (at least 300 words)
  const wordCount = content.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length;
  if (wordCount < 300) {
    suggestions.push(`Write more content. Current word count is ${wordCount} (aim for at least 300 words).`);
  } else {
    scorePoints += 1;
  }

  // 5. Featured Image & Alt Text Check
  if (!featuredImage) {
    suggestions.push("Add a featured image to make the post visually appealing.");
  } else {
    if (!imageAlt) {
      suggestions.push("Add alt text to your featured image for better accessibility and SEO.");
    } else {
      scorePoints += 1;
    }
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
  if (checksPassed >= 4) {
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
