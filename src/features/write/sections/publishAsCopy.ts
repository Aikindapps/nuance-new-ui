// "Publish as" (Everyone / Only subscribers / Limited-edition NFT) copy for the
// Publish panel (NIC-1143). Kept in its own ASCII-only module so diffs stay
// transit-safe (NIC-180); do not add typographic punctuation here.
export const publishAsCopy = {
  label: "Publish as",
  everyone: "Everyone",
  everyoneDescription: "Anyone can read this article",
  subscribersOnly: "Only subscribers",
  subscribersDescription: "Only your subscribers can read this",
  nft: "Limited-edition NFT",
  nftDescription: "Sell this article as a limited-edition NFT",
  premiumSetupLabel: "Premium setup",
  premiumSetupValue: "Set the price and quantity",
  coverHint: "Add a cover image to sell as a limited-edition NFT",
} as const;
