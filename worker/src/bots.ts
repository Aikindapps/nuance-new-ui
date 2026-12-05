// Fetchers that get a readable copy of a page (decision D-640). Matched as
// case-insensitive substrings of the User-Agent. Google's crawlers are NOT
// listed on purpose: Google runs the app and keeps getting it.

const LISTED_FETCHERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Applebot",
  "Amazonbot",
  "meta-externalagent",
  "meta-externalfetcher",
  "MistralAI-User",
  "DuckAssistBot",
  "cohere-ai",
  "CCBot",
  "bingbot",
  "BingPreview",
  "Twitterbot",
  "facebookexternalhit",
  "Facebot",
  "LinkedInBot",
  "Slackbot",
  "WhatsApp",
  "Discordbot",
  "TelegramBot",
].map((t) => t.toLowerCase());

export function isListedFetcher(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  return LISTED_FETCHERS.some((token) => ua.includes(token));
}
