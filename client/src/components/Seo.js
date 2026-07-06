import { useEffect } from 'react';

const SITE_NAME = 'MedPrep Pakistan';
const DEFAULT_DESCRIPTION =
  'Pakistan\'s premium MDCAT & MBBS preparation platform — study notes, timed quizzes, leaderboards, and year-wise medical curriculum.';

const upsertMeta = (attribute, key, content) => {
  if (!content) return;
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
};

const upsertLink = (rel, href) => {
  if (!href) return;
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', rel);
    document.head.appendChild(element);
  }
  element.setAttribute('href', href);
};

const Seo = ({
  title,
  description = DEFAULT_DESCRIPTION,
  path = '',
  keywords = 'MDCAT Pakistan, MBBS notes, medical entry test, MDCAT preparation, MBBS study material, Pakistan medical students, QuartX MedPrep',
  noIndex = false
}) => {
  const pageTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — MDCAT & MBBS Education Platform`;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const url = origin ? `${origin}${path || window.location.pathname}` : path;

  useEffect(() => {
    document.title = pageTitle;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'keywords', keywords);
    upsertMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertMeta('property', 'og:title', pageTitle);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', SITE_NAME);
    if (url) upsertMeta('property', 'og:url', url);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', pageTitle);
    upsertMeta('name', 'twitter:description', description);
    upsertLink('canonical', url);
  }, [pageTitle, description, keywords, noIndex, url]);

  return null;
};

export default Seo;
