// Centralized user-facing copy per decision #21. Components import named
// exports from here so non-engineers can edit headlines without touching
// JSX, and so future i18n requires no refactor.

import { helpLinks } from "./helpLinks";

// Metadata keys. The logged-out home serves "popular" and "new"; the
// logged-in home also serves "following". A given URL reuses the same entry
// regardless of auth state — anon and authed `/` both use `popular`, `/new`
// both use `new` (decision #29).
type HomeMetaKey = "popular" | "new" | "following";

export const homeMetadata: Record<
  HomeMetaKey,
  { title: string; description: string; h1: string }
> = {
  popular: {
    title: "Nuance — Popular articles",
    description:
      "Discover popular articles from writers on Nuance, the on-chain blogging platform. Read the best stories on crypto, DAOs, Web3, and more.",
    h1: "Popular articles on Nuance",
  },
  new: {
    title: "Nuance — New articles",
    description:
      "The latest articles from writers on Nuance, the on-chain blogging platform. Fresh stories on crypto, DAOs, Web3, and more.",
    h1: "New articles on Nuance",
  },
  following: {
    title: "Nuance — From the writers, publications and topics you follow",
    description:
      "Articles from the writers, publications and topics you follow on Nuance, the on-chain blogging platform.",
    h1: "Articles from the writers, publications and topics you follow on Nuance",
  },
};

export const homeStatus = {
  loadingMore: "Loading more articles…",
  scrollForMore: "Scroll for more",
  allCaughtUp: "You’re all caught up.",
  errorTitle: "Couldn’t load articles right now.",
  errorBody: "Something went wrong talking to the Nuance canisters.",
  emptyTitle: "No articles yet.",
  emptyBody: "Be the first to publish something worth reading.",
  loadingSrLabel: "Loading articles…",
};

export const heroCopy = {
  topicsHeading: "Topics that might interest you:",
  exploreAllLabel: "Explore all topics",
  fallbackTopics: [
    "Crypto",
    "DAO",
    "Digital",
    "Trading",
    "Logistics",
    "Education",
    "Investing",
    "Web 3.0",
  ],
};

export const popularWritersCopy = {
  heading: "Popular writers you might like",
  viewAllLabel: "View all writers",
};

export const popularPublicationsCopy = {
  heading: "Popular publications you might like",
  viewAllLabel: "View all publications",
};

export const ctaBannerCopy = {
  heading: "Join the on-chain blogging revolution!",
  body: "Nuance is a blockchain blog platform empowering writers all over the world. Become a writer and share your knowledge unlimited!",
  primary: "Get started",
  secondary: "Login",
};

export const headerCopy = {
  homeAriaLabel: "Nuance home",
  navDiscover: "Discover",
  searchAriaLabel: "Search",
  searchSubmitAriaLabel: "Submit search",
  searchInputAriaLabel: "Search Nuance",
  searchPlaceholder: "Search",
  login: "Login",
  getStarted: "Get started",
  // Logged-in-only header copy (Figma 1:50116).
  startWriting: "Start writing",
  notificationsAriaLabel: "Notifications",
  openMenuAriaLabel: "Open menu",
  userMenuAriaLabel: "Account menu",
  myProfile: "My profile",
  myArticles: "My articles",
  following: "Following",
  publications: "Publications",
  wallet: "My wallet",
  logout: "Logout",
};

// Mobile nav drawer (NIC-66). Reuses many headerCopy strings; new strings
// live here to avoid cluttering headerCopy.
export const navDrawerCopy = {
  closeMenuAriaLabel: "Close menu",
  navAboutNuance: "About Nuance",
  aboutUrl: helpLinks.frontPage,
  navHome: "Home",
  navPopular: "Popular",
  navFollowing: "Following",
  navNew: "New",
  navWallet: "Wallet",
  // Re-exported from headerCopy shape for convenience in the drawer component.
  navDiscover: "Discover",
  getStarted: "Get started",
  login: "Login",
  startWriting: "Start writing",
  myArticles: "My articles",
  // NIC-174: top-level account nav rows (distinct from navFollowing which is
  // the Home feed sub-row pointing at /following).
  accountFollowing: "Following",
  // NIC-358: Activity hub entry (drawer row → /activity/following).
  activity: "Activity",
  publications: "Publications",
  notifications: "Notifications",
  logout: "Logout",
};

// Notifications (PR #10, Figma 1:51584). The foldout + /notifications route
// share copy. The header line is depicted in the Figma; the empty state /
// view-all / route copy are invented here (the Figma is a draft and omits
// them).
export const notificationsCopy = {
  title: "Notifications",
  loadErrorTitle: "Something went wrong",
  loadErrorBody: "We couldn\u2019t load your notifications.",
  retryLabel: "Try again",
  viewAll: "View all",
  emptyTitle: "No notifications yet",
  emptyHint: "Follow some writers or topics and updates will show up here.",
  loadMore: "Load more",
  loadingError: "Couldn't load your notifications. Try refreshing.",
  // /notifications route — Figma is silent; copy is invented for the full page.
  routeHeading: "Notifications",
  routeMetaTitle: "Notifications — Nuance",
  routeMetaDescription:
    "Recent activity from writers, publications, and topics you follow on Nuance.",
  loading: "Loading…",
};

export const homeLoggedInCopy = {
  // WelcomeBanner copy. "Welcome back" for registered users (profile fetch
  // returned a User record); "Welcome to Nuance" for unregistered principals
  // — those exist in local dev (test identities) and in any prod scenario
  // where a brand-new II principal is logging in for the first time.
  welcomeBackPrefix: "Welcome back,",
  welcomeBackSuffix: "!",
  welcomeNew: "Welcome to Nuance!",
  // WelcomeBanner second line — relative time of the PREVIOUS login (the one
  // before the current session). Omitted entirely on a first-ever login.
  lastLoginLabel: "Last login",
  // Phase 5 cold-start empty state for the Following tab.
  followingEmpty:
    "You are not yet following any writers, publications or topics. When you do, they will show up here.",
};

export const writeCtaBannerCopy = {
  heading: "Feeling inspired? Start writing!",
  primary: "Create a new article",
  primaryAriaLabel: "Create a new article",
};

export const writeArticleCopy = {
  metadata: {
    title: "Nuance — Write an article",
    description:
      "Write and publish your article on Nuance, the on-chain blogging platform.",
  },
  titlePlaceholder: "Title",
  subtitlePlaceholder: "Add a subtitle",
  bodyPlaceholder: "Start your story…",
  loadingArticle: "Loading article…",
  loadError: "This article could not be loaded for editing.",
  nftNotEditable: "This article has been minted as an NFT and can no longer be edited.",
  publishedNotEditable:
    "This article is published, so it's read-only. Unpublish it from My articles first to return it to a draft, then edit and publish again.",
  publicationNotEditable:
    "This article is in a publication, so only the publication's editors can edit it.",
  backToMyArticles: "Back to my articles",
  backToPublicationArticles: "Back to publication articles",
  coverPrompt: "Drop highlighted image here or ",
  coverChooseFile: "choose file",
  statusDraft: "Draft",
  statusPublished: "Published",
  notSavedYet: "Not saved yet",
  saved: "Saved",
  unsavedChanges: "Unsaved changes",
  actionBar: {
    undo: "Undo",
    redo: "Redo",
    preview: "Preview",
    saveDraft: "Save as draft",
    saveChanges: "Save changes",
    continue: "Continue",
  },
  publish: {
    titlePublish: "Publish",
    titleDraft: "Save as draft",
    topicsLabel: "Add topics",
    topicsPlaceholder: "Search topics…",
    topicsHint: "Choose 1–3 topics.",
    publishButton: "Publish",
    submitForReviewButton: "Submit to publication",
    saveDraftButton: "Save as draft",
    cancel: "Cancel",
    closeAriaLabel: "Close",
    publishToLabel: "Publish to",
    personalOption: "My profile",
    categoryLabel: "Select category",
    categoryPlaceholder: "Select category",
    // Category field (NIC-536).
    categoryNone: "No category",
    categoryLoading: "Loading categories\u2026",
    categoryLoadError: "Couldn't load categories.",
    categoryAddPlaceholder: "Type to add a new category",
    categoryAddAria: "Add a new category",
    categoryAddFailed: "Couldn't add the category. Please try again.",
    lockedPublicationHelper:
      "Credited to @{writer}. This article stays in {publication}.",
    topicsDescription: "Add or change tags to help your readers know what it's about.",
    backToArticle: "Back to article",
  },
  leaveGuard: {
    title: "Leave without saving?",
    body: "You have unsaved changes. Save this as a draft before you leave?",
    saveDraft: "Save as draft",
    leave: "Leave without saving",
    closeAriaLabel: "Close",
  },
  toasts: {
    savedDraft: "Saved as draft.",
    changesSaved: "Changes saved.",
    published: "Published!",
    submittedForReview: "Submitted to publication",
    emptyBody: "Add some content before saving.",
    tooLong: "This article is too long to save.",
    needTopic: "Add at least one topic.",
    saveFailed: "Couldn't save. Please try again.",
    imageTooLarge: "Image is too large (max 10 MB).",
  },
  premium: {
    // The mint setup's own strings (both widths) live in
    // features/write/sections/premiumMintSheetCopy.ts.
    keysMinHint: "This publication has {count} editors, so the minimum is {min} keys.",
    keysCountError: "Couldn't check this publication's editors. Please try again.",
    processingTitle: "Minting your article",
    processingBody: "We're minting your premium article. This only takes a moment.",
  },
  editorError: {
    title: "The editor hit a problem",
    body: "Your last autosave is safe. Reload the editor to keep writing.",
    reload: "Reload editor",
  },
  preview: {
    open: "Preview",
    close: "Close preview",
    lastModified: "Last modified",
    noContent: "Nothing to preview yet.",
  },
};

export const myArticlesCopy = {
  metadata: {
    title: "Nuance — My articles",
    description: "Manage your drafts and published articles on Nuance.",
  },
  heading: "My articles",
  newArticle: "Write a new article",
  tabs: {
    all: "All",
    published: "Published",
    drafts: "Drafts",
    submitted: "Submitted for review",
  },
  empty: {
    all: "You haven't written anything yet.",
    published: "No published articles yet.",
    drafts: "No drafts yet.",
    submitted: "No articles submitted for review.",
  },
  loading: "Loading…",
  loadError: "Couldn't load your articles.",
  draftPill: "Draft",
  // Replaces "Draft" on an article submitted to a publication and waiting
  // for an editor (NIC-573, D-134).
  inReviewPill: "In review",
  inPublicationPrefix: "In",
  manageInPrefix: "Manage in",
  edit: "Edit",
  view: "View",
  delete: "Delete",
  deleting: "Deleting…",
  deleteConfirm: {
    title: "Delete article?",
    body: "This permanently deletes the article. This can't be undone.",
    confirm: "Delete",
    cancel: "Cancel",
    closeAriaLabel: "Close",
  },
  deleted: "Article deleted.",
  deleteFailed: "Couldn't delete. Please try again.",
  unpublish: "Unpublish",
  unpublishing: "Unpublishing…",
  unpublishConfirm: {
    title: "Move to drafts?",
    body: "This unpublishes the article and moves it back to your drafts. Readers won't see it until you publish it again.",
    confirm: "Unpublish",
    cancel: "Cancel",
    closeAriaLabel: "Close",
  },
  unpublished: "Article moved to drafts.",
  unpublishFailed: "Couldn't unpublish. Please try again.",
};

export const loginModalCopy = {
  heading: "Join or log in",
  body: "Register or login with one of the options below to start writing or explore unlimited knowledge.",
  iiLabel: "Continue with internet identity",
  googleLabel: "Continue with Google",
  appleLabel: "Continue with Apple",
  microsoftLabel: "Continue with Microsoft",
  helpLabel: "What is internet identity?",
  helpUrl: "https://id.ai/about",
  closeAriaLabel: "Close",
  // Phone sheet only (NIC-390): the tapped button's busy label and the
  // line shown above the buttons after a sign-in attempt fails.
  connectingLabel: "Connecting…",
  signInError: "Couldn’t sign you in. Please try again.",
};

// PR #6 onboarding flow (decision #30). RegisterModal — Figma node 1:1366.
// The avatar selector block is omitted (avatar upload deferred).
export const registerModalCopy = {
  heading: "Nice to meet you!",
  body: "Inspire a world’s generation. Start writing!",
  handleLabel: "Your @handle",
  handleLabelNote: "(cannot be changed)",
  // No leading "@" — the input renders a static "@" adornment (review m4).
  handlePlaceholder: "handle",
  displayNameLabel: "Your display name",
  displayNameLabelNote: "(can be changed)",
  displayNamePlaceholder: "Display name",
  termsPrefix: "Accept the ",
  termsLinkText: "terms and conditions",
  // Terms & Conditions page on the GitHub help pages (NIC-996).
  termsUrl: helpLinks.termsAndConditions,
  cancelLabel: "Cancel",
  submitLabel: "Create account",
  submittingLabel: "Creating account…",
  closeAriaLabel: "Close",
  errorFallback: "Registration failed. Please try again.",
  // Avatar picker block (NIC-272, Figma 1:1366 "Avatar image" frame).
  avatarSectionLabel: "Select an avatar image",
  avatarAddLabel: "Add a profile picture",
  avatarChangeLabel: "Change",
  avatarRemoveLabel: "Remove",
  avatarAlt: "Profile picture preview",
  avatarUploadError: "We couldn't upload your picture. Please try again.",
  // Avatar crop step (NIC-273) — in-house circular cropper.
  avatarCropTitle: "Crop your picture",
  avatarCropInstructions: "Drag to reposition, and use the slider to zoom.",
  avatarCropZoomLabel: "Zoom",
  avatarCropCanvasLabel: "Drag to reposition your profile picture",
  avatarCropCancelLabel: "Cancel",
  avatarCropSaveLabel: "Save",
};

// TopicsModal — Figma node 1:1519 ("What Interests You?"). Step two of the
// onboarding flow; topics are skippable ("Maybe later").
export const topicsModalCopy = {
  heading: "What Interests You?",
  body: "Choose your favorite topics to get started.",
  skipLabel: "Maybe later",
  submitLabel: "Done",
  submittingLabel: "Saving…",
  closeAriaLabel: "Close",
  loading: "Loading topics…",
  loadError: "Couldn’t load topics — you can skip this for now.",
  empty: "No topics available yet.",
  followError: "Couldn’t save your topics. Try again, or skip for now.",
  // Accessible label for the topic-picker button group (review m3).
  pickerAriaLabel: "Topics",
};

// Wallet / Funds Overview (Page 7, PR-1). Deposit/Withdraw render but are
// deferred ("Coming soon") to a later PR — see decision #42.
export const walletCopy = {
  metaTitle: "Wallet — Nuance",
  metaDescription:
    "Manage your Nuance wallet: NUA, ICP and ckBTC balances, and claim your free NUA.",
  // Intro section (Figma 1:46392).
  introHeading: "My Wallet",
  introBody:
    "Here you can manage your Nuance wallet. With the amount of tokens you can buy NFT keys that give you access to certain Nuance articles or applaud authors on their work.",
  depositLabel: "Deposit",
  withdrawLabel: "Withdraw",
  // Deposit modal (Figma §7.2: 1:46991 select page → 1:47902 QR page; upgraded
  // from the PR #12 read-only address view in PR #14). Still no transfer — the
  // QR/address only receives. The deposit address is fixed per token (an ICP
  // account identifier / a principal), so the modal reveals an existing,
  // unchanging address — it never generates one (NIC-281: dropped the
  // "generate a code" framing).
  depositTitle: "Deposit",
  depositBodyLine1:
    "Select a currency to see the deposit address for your wallet.",
  depositBodyLine2: "Your current balance is:",
  depositSelectLabel: "Select currency to deposit",
  depositHelper:
    "Each currency has a fixed deposit address that stays the same every time.",
  depositShowAddress: "Show deposit address",
  depositCancel: "Cancel",
  depositScan: "Scan this QR code to deposit",
  depositManual: "or copy the address below",
  depositChangeCurrency: "Choose another currency",
  // ICP is addressed by its legacy account identifier; NUA/ckBTC by principal.
  depositAddressPrincipal: "Your deposit address (principal)",
  depositAddressAccountId: "Your ICP deposit address (account ID)",
  depositCopy: "Copy address",
  depositCopied: "Address copied to clipboard.",
  depositCloseAria: "Close",
  // Currency holdings (Figma 1:46399). Subtitle for the NUA/Free-NUA cards.
  nuanceToken: "Nuance token",
  balanceError: "—",
  // Free NUA tokens (Figma 1:48312).
  freeNuaHeading: "Free NUA tokens",
  freeNuaBody:
    "Free Nuance Tokens are only meant to be used on Nuance before they become refundable. 7 days after your last request, you can request a refill of free new NUA up to a total of 50 NUA.",
  // {time} → HH:MM:SS, {max} → max claimable.
  claimCountdown: "till new free tokens",
  claimReady: "Free NUA available to claim",
  // Shown in place of claimReady/claimCountdown when the user has not completed
  // DecideAI proof-of-humanity — without it, the canister rejects the claim
  // (PR #13, surfaced in PR #12 UAT). Verification now runs in-app via the
  // My Profile page (Verify profile button → Decide ID redirect → /callback).
  claimNeedsVerify: "Verify your account with Decide ID to claim your free NUA",
  claimLabel: "Claim {max} NUA tokens",
  claiming: "Claiming…",
  claimSuccess: "Free NUA claimed.",
  claimError: "Couldn’t claim Free NUA. Try again.",
};

// Article keys (Page 7 §7.1, Figma 1:46454 — PR #14, decision #43). Premium
// articles mint ext_v2 NFT "keys"; this block lists the caller's keys. The
// resold-key claim input is a decision #26-style inert stub — no canister
// surface exists for claim-by-code (verified against User.did + ExtV2.did).
export const articleKeysCopy = {
  heading: "Article keys",
  body: "To access premium minted articles, you’ll need a key. Here are the keys you’ve purchased.",
  // {n} → key count.
  count: "{n} article keys",
  countOne: "1 article key",
  // {n} → zero-padded key number, {total} → supply.
  keyLabel: "Key #{n} (of {total})",
  keyLabelNoSupply: "Key #{n}",
  // Fallback row label when post hydration fails.
  unknownArticle: "Premium article #{postId}",
  transferAria: "Transfer this key",
  loadError: "Couldn’t load your article keys.",
  resoldLabel: "Got a resold key? Enter the code to claim your access.",
  resoldPlaceholder: "0000 - 0000 - 0000 - 0000 - 0000",
  comingSoon: "Coming soon",
  // Transfer-key modal (prod parity: transfer-nft-modal → ext_transfer).
  transferTitle: "Transfer article key",
  transferBody:
    "Send this key to another wallet. The receiver gets this key’s access to the premium article — this wallet loses it.",
  transferReceiverLabel: "Receiver",
  transferReceiverPlaceholder: "Principal ID or account ID",
  transferErrorReceiver:
    "That doesn’t look like a valid principal ID or account ID.",
  transferErrorSelf: "That’s this wallet’s own address.",
  transferTerms:
    "I understand this sends a real, irreversible NFT transfer.",
  transferCancel: "Cancel",
  transferLabel: "Transfer key",
  transferring: "Transferring…",
  transferSuccessTitle: "Key transferred!",
  transferSuccessBody: "has been transferred to the receiver.",
  transferSuccessClose: "Done",
  closeAria: "Close",
};

// Wallet history (Page 7 §7.1, Figma 1:46484 — PR #14, decision #43). Rows
// aggregate seven client-side sources; see useWalletHistory for the list.
export const historyCopy = {
  heading: "Your wallet history",
  body: "Your wallet history, including transactions such as key purchases, applauds, and deposits.",
  colAmount: "Amount",
  colDate: "Date",
  colTarget: "For/from article",
  colDescription: "Description",
  empty: "No wallet activity yet.",
  loadError: "Couldn’t load your wallet history.",
  loading: "Loading your wallet history…",
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  applaudOne: "1 Applaud",
  applaudMany: "{n} Applauds",
  // {n} → zero-padded key number, {total} → supply (same shape as articleKeys).
  keyLabel: "Key #{n} (of {total})",
  subscription: "Subscription",
  claimDescription: "Free NUA drop",
  claimSource: "Nuance.io",
  freeNuaToken: "Free NUA",
  unknownArticle: "Premium article #{postId}",
  pagePrev: "Previous page",
  pageNext: "Next page",
  pagerAria: "Wallet history pages",
};

// Withdraw modal (Page 7 §7.2, Figma 1:47170 form / 1:48066 success — PR #14,
// decision #43). Free (restricted) NUA is not withdrawable — it lives in the
// User canister's custody subaccount, so only regular ledger balances show.
export const withdrawCopy = {
  title: "Withdraw from wallet",
  bodyLine1:
    "Please select the right currency and amount that you want to withdraw from your wallet.",
  bodyLine2: "Your current balance is:",
  selectLabel: "Select currency to withdraw",
  receiverLabel: "Receiver",
  // ICP can also be addressed by the legacy 64-hex account identifier
  // (exchanges / NNS dapp) — decision #43 accepts both forms for ICP.
  receiverPlaceholder: "Principal ID",
  receiverPlaceholderIcp: "Principal ID or account ID",
  amountLabel: "Select amount",
  amountPlaceholder: "Amount",
  maxLabel: "max",
  errorReceiverInvalid: "That doesn’t look like a valid principal ID.",
  errorReceiverInvalidIcp:
    "That doesn’t look like a valid principal ID or account ID.",
  errorReceiverSelf: "That’s this wallet’s own address.",
  errorAmount: "Amount exceeds your balance minus the transfer fee.",
  terms:
    "I am aware of the general policy and agree to transfer amount of tokens.",
  cancelLabel: "Cancel",
  withdrawLabel: "Withdraw",
  withdrawing: "Withdrawing…",
  successTitle: "Withdraw successful!",
  // Success line renders as "<amount> <token> {successBody}".
  successBody: "has been successfully withdrawn from your wallet.",
  successButton: "Go to wallet",
  closeAria: "Close",
};

// Writer profile (NIC-42, /:handle).
export const writerProfileCopy = {
  metaTitleSuffix: "— Nuance",
  followersLabel: "followers",
  followingLabel: "following",
  followButtonLabel: "Follow author",
  feedLabel: "Articles by this writer",
  // {name} -> the writer's display name or @handle
  metaDescriptionFallback:
    "Read articles by {name} on Nuance, the on-chain blogging platform.",
  // {handle} → the writer's @handle
  emptyFeed: "@{handle} hasn't published anything yet.",
  notFoundHeading: "Writer not found",
  notFoundBody: "That @handle doesn't exist or is no longer on Nuance.",
  errorHeading: "Something went wrong",
  errorBody: "We couldn't load this writer's profile. Please try again.",
};

// Publication home (NIC-42, /publication/:h).
export const publicationCopy = {
  metaTitleSuffix: "— Nuance",
  allTab: "All",
  followersLabel: "followers",
  articlesLabel: "articles",
  followButtonLabel: "Follow publication",
  feedLabel: "Articles from this publication",
  // {name} -> the publication's display name
  metaDescriptionFallback:
    "Read {name} on Nuance, the on-chain blogging platform.",
  // {category} -> the category label, {name} -> the publication's display name
  categoryMetaDescription: "{category} articles from {name} on Nuance.",
  // {name} → the publication's display name
  emptyFeed: "{name} hasn't published anything yet.",
  // NIC-537 category tabs. {category} -> the category as the editor saved it.
  categoriesNavLabel: "Publication categories",
  categoryEmptyFeed: "No articles in {category} yet.",
  notFoundHeading: "Publication not found",
  notFoundBody: "That publication doesn't exist or is no longer on Nuance.",
  errorHeading: "Something went wrong",
  errorBody: "We couldn't load this publication. Please try again.",
};

// Manage Articles screen (NIC-40) — access-control spine + 6.1 body (NIC-63).
export const manageArticlesCopy = {
  metaTitleSuffix: "— Nuance",
  title: "Articles",
  notAuthorizedHeading: "Access restricted",
  notAuthorizedBody:
    "You need to be an editor or writer of this publication to manage its articles.",
  errorHeading: "Something went wrong",
  errorBody: "We couldn't verify your access to this publication. Please try again.",
  comingSoonHeading: "Article management is on the way",
  comingSoonBody:
    "The article list and publish controls for this publication are being built.",

  // Header actions (Increment 2 will wire these up).
  newArticle: "+ New article",
  filterStatus: "Filter status",
  sort: "Sort",

  // Table column headers.
  colLive: "Live",
  colTitle: "Title",
  colAuthor: "Author",
  colCategory: "Category",
  colPublished: "Published",
  colModified: "Modified",
  colStats: "Stats",

  // Toggle aria-labels (screen-reader context for the switch role).
  toggleAriaPublish: "Publish article",
  toggleAriaUnpublish: "Unpublish article",

  // NFT badge (display-only; non-interactive).
  nftBadge: "NFT",

  // Row Edit link (NIC-548): unpublished, non-minted rows, editors only.
  edit: "Edit",
  editAriaLabel: "Edit {title}",

  // Stats cell (disabled; NIC-57 will expand this).
  statsComingSoonAriaLabel: "Article stats — coming soon",

  // Empty state.
  emptyHeading: "No articles yet",
  emptyBody: "Create your first article to see it here.",

  // List-level error state.
  listErrorHeading: "Couldn't load articles",
  listErrorBody:
    "There was a problem fetching this publication's articles. Please try again.",
  retryLabel: "Try again",

  // Pagination.
  loadMore: "Load more",
  loadingMore: "Loading…",

  // Skeleton / loading labels.
  loadingArticles: "Loading articles…",

  // Empty-cell fallback (em dash).
  emptyCell: "—",

  // Success / error toasts for the publish toggle.
  toastPublished: "Article published.",
  toastUnpublished: "Article unpublished.",
  toastToggleError: "Failed to update publish status.",
};

export const performanceCopy = {
  metaTitleSuffix: "— Nuance",
  title: "Article performance",
  notAuthorizedHeading: "Access restricted",
  notAuthorizedBody:
    "You need to be an editor or writer of this publication to see its performance.",
  errorHeading: "Something went wrong",
  errorBody:
    "We couldn't verify your access to this publication. Please try again.",
  // KPI tiles
  kpiTotalViews: "Total views",
  kpiTotalClaps: "Total claps",
  kpiUniqueReaders: "Unique readers",
  kpiPublished: "Published",
  // By-article card
  byArticleHeading: "By article",
  sortLabel: "Sort",
  sortViews: "Views",
  sortClaps: "Claps",
  // Table columns
  colTitle: "Title",
  colCategory: "Category",
  colPublished: "Published",
  colViews: "Views",
  colClaps: "Claps",
  emptyCell: "—",
  // Zero-data (new publication, no views)
  noViewsHelper: "No views yet — stats update as readers arrive.",
  // No published articles (empty)
  emptyHeading: "No performance yet",
  emptyBody: "Publish your first article to see how it performs.",
  writeArticleCta: "Write an article",
  // List-level error
  listErrorHeading: "Couldn't load performance",
  listErrorBody:
    "There was a problem loading this publication's performance. Please try again.",
  retryLabel: "Retry",
  // Pagination
  showMore: "Show more",
  showingMore: "Loading…",
  // Loading label
  loading: "Loading performance…",
  // Reach path
  backToArticles: "Manage articles",
  viewPerformance: "Article performance",
} as const;

// 404 catch-all (* route) and shared not-found pattern (NIC-42).
export const notFoundCopy = {
  heading: "Page not found",
  body: "The page you're looking for doesn't exist.",
  homeLabel: "Go to home",
};

// Tip Author / Applaud modal (Page 4 §4.2). No detailed Figma frame — adapted
// from prod's clap-modal flow. An applaud = 1 NUA; paid in NUA only (D-520). The
// recipient split (writer / publication / DAO) is entirely canister-side.
export const tipModalCopy = {
  title: "Start applauding!",
  body: "By applauding this article you tip the writer. One applause is worth one Nuance Token (NUA).",
  readMore: "Read more",
  readMoreUrl: helpLinks.howToTip,
  inWallet: "Currently in your wallet",
  amountLabel: "Applause",
  amountPlaceholder: "Amount",
  // {max} → the max applauds the selected balance allows.
  maxLabel: "Max {max}",
  // {amount}/{fee}/{token} -> the exact plan being sent (single fee).
  sendLine: "You send {amount} {token} + {fee} {token} network fee",
  // Free-NUA split: two legs, two fees (token is always NUA here).
  sendLineFees: "You send {amount} {token} + {fee} {token} network fees",
  overMax: "That’s more than your balance allows.",
  terms: "I understand this sends a real, irreversible token transfer.",
  applaudLabel: "Applaud",
  applauding: "Applauding…",
  successTitle: "Thanks for applauding!",
  successBody: "Your applause is on its way to the writer.",
  successClose: "Done",
  closeAria: "Close",
};

// NIC-43 Explore pages.
export const exploreCopy = {
  metaTitleSuffix: "— Nuance",
  publicationsTitle: "All publications",
  publicationsMetaDescription:
    "Browse every publication on Nuance, the on-chain blogging platform.",
  writersTitle: "All writers",
  writersMetaDescription:
    "Discover writers on Nuance, the on-chain blogging platform.",
  // {tag} -> the topic as written in the URL
  topicMetaDescription:
    "Articles about {tag} on Nuance, the on-chain blogging platform.",
  followPublicationLabel: "Follow publication",
  followersLabel: "followers",
  loadMore: "Show more",
  topicArticleCount: "{count} articles",
  topicArticleCountOne: "1 article",
  topicFeedLabel: "Articles tagged {tag}",
  topicEmpty: "No articles tagged \u201c{tag}\u201d yet.",
  errorHeading: "Something went wrong",
  publicationsErrorBody: "We couldn't load publications right now. Please try again.",
  writersErrorBody: "We couldn't load writers right now. Please try again.",
  emptyHeading: "Nothing to show yet",
  publicationsEmptyBody: "There aren't any publications yet.",
  writersEmptyBody: "There aren't any writers yet.",
  backHomeLabel: "Back to home",
  topicsTitle: "Explore all topics",
  topicsMetaDescription:
    "Browse every topic on Nuance, the on-chain blogging platform.",
  topicsLoadMore: "Show more topics",
  topicsEmptyHeading: "No topics yet",
  topicsEmptyBody: "Topics appear here as writers tag their articles. Check back soon, or explore the latest articles.",
  topicsErrorHeading: "Couldn't load topics",
  topicsErrorBody: "Something went wrong loading topics. Please try again.",
  topicsRetryLabel: "Try again",
};

// NIC-326 — Logged-out Following sort gate (sign-in prompt block).
export const homeFollowingGate = {
  heading: "See the latest from people you follow",
  body: "Log in or sign up to follow writers, publications and topics and build a feed that is all yours.",
  loginLabel: "Log in",
  signupLabel: "Sign up",
};

// NIC-325 — Home Tier-1 content-type switch (Articles | Publications | Writers).
// State copy (error/empty/retry) is reused from exploreCopy above.
export const homeSwitchCopy = {
  ariaLabel: "Content type",
  articlesTab: "Articles",
  publicationsTab: "Publications",
  writersTab: "Writers",
  showMorePublications: "Show more publications",
  showMoreWriters: "Show more writers",
};

// NIC-41 Search Phase 1.
export const searchCopy = {
  metaTitleSuffix: "| Nuance",
  // {q} → the search query
  resultsTitle: "Results for {q}",
  // {q} → the search query
  noResults: 'No results found for \u201c{q}\u201d.',
  errorHeading: "Something went wrong",
  errorBody: "We couldn't complete your search. Please try again.",
  emptyPromptHeading: "Search Nuance",
  emptyPromptBody:
    "Search for articles, writers, publications and topics.",
  articlesTab: "Articles",
  writersTab: "Writers",
  publicationsTab: "Publications",
  topicsTab: "Topics",
  feedLabel: "Search results",
  // {q} → the search query
  writersNoResults: 'No writers found for \u201c{q}\u201d.',
  // {q} → the search query
  publicationsNoResults: 'No publications found for \u201c{q}\u201d.',
  // {q} → the search query
  topicsNoResults: 'No topics found for \u201c{q}\u201d.',
  loadMore: "Show more",
};

// NIC-128 §3.4: Limited-edition NFT reader purchase flow. All six modal states
// (Confirm / Processing / Success / Insufficient funds / Error / Sold out).
export const nftPurchaseCopy = {
  // CTA on the locked article paywall
  paywallHeading: "This is a premium article.",
  paywallBody:
    "Unlock it permanently by purchasing an NFT key from your Nuance wallet.",
  buyCtaLabel: "Buy the NFT key",

  // Confirm state (frame 1030:11352)
  confirmTitle: "Buy this NFT key",
  // {count} → current supply, {max} → max supply, {price} → formatted ICP amount
  confirmIntro:
    "You're about to buy {count} of {max} NFT keys to unlock this article for {price} ICP, paid from your Nuance wallet. NFT keys are limited and this purchase can't be undone.",
  confirmYouPay: "You pay",
  confirmKeysRemaining: "Keys remaining",
  // {current} of {max}
  confirmKeysValue: "{current} of {max}",
  confirmTerms:
    "I am aware of terms and conditions, general policy and agree to them.",
  confirmCancel: "Cancel",
  confirmPurchase: "Confirm purchase",

  // Processing state (frame 1030:11369)
  processingTitle: "Purchasing your NFT key\u2026",
  // {price} → formatted ICP amount
  processingBody:
    "We\u2019re processing your payment of {price} ICP from your Nuance wallet. This only takes a moment.",
  processingCancel: "Cancel",

  // Success state (frame 1030:11378)
  successTitle: "You own an NFT key!",
  successBody:
    "This article is now unlocked and your NFT key is safe in your Nuance wallet. Enjoy the read!",
  successReadArticle: "Read the article",

  // Insufficient funds state (frame 1030:11386)
  insufficientTitle: "Not enough ICP in your wallet",
  // {price} → formatted ICP amount, {balance} → formatted balance
  insufficientBody:
    "This NFT key costs {price} ICP, but your wallet balance is {balance} ICP. Add funds to your Nuance wallet to continue.",
  insufficientNftKey: "NFT key",
  insufficientYourBalance: "Your balance",
  insufficientCancel: "Cancel",
  insufficientAddFunds: "Add funds",

  // Error state (frame 1030:11402)
  errorTitle: "Something went wrong",
  errorBody:
    "We couldn\u2019t complete your purchase and no ICP was deducted from your wallet. Please try again.",
  // Post-payment error variant: ICP transferred but settle failed. Copy must
  // NOT claim "no ICP was deducted" because ICP HAS left the buyer's wallet.
  // "Try again" retries only settle() — the user is never charged again.
  errorPaidTitle: "Almost there",
  errorPaidBody:
    "Your payment went through, but we couldn\u2019t finalize your NFT key. Tap Try again \u2014 you won\u2019t be charged again.",
  errorCancel: "Cancel",
  errorTryAgain: "Try again",

  // Sold out state (frame 1030:11411)
  soldOutTitle: "All NFT keys are sold",
  soldOutBody:
    "Every NFT key for this article has been claimed, so it can\u2019t be unlocked right now. Follow the author to hear about their next release.",
  soldOutClose: "Close",
  soldOutFollowAuthor: "Follow author",

  closeAria: "Close",
};

// NIC-129 §3.5/§3.6: subscription reader purchase flow. Pub variant (§3.5)
// and author variant (§3.6) — modal picks by `isPublication`.
export const subscriptionPurchaseCopy = {
  // ── Paywall CTA (members-only locked article) ──
  paywallHeading: "This is a members-only article.",
  paywallBody:
    "Subscribe to get unlimited access to all membership content from this author.",
  subscribeCtaLabel: "Subscribe to read",

  // ── Modal close aria ──
  closeAria: "Close",

  // ── Confirm state — publication variant (frame 1:6561) ──
  pub: {
    confirmTitle: "Subscribe to publication",
    confirmIntro:
      "When you subscribe to this publication, you get unlimited access to all membership content for a NUA fee. You pay this fee for the period you choose. After that, you\u2019ll receive a notification about continuing your subscription.",
    successTitle: "You are now subscribed!",
    // {handle} → publication name (both the "says thanks" name and the "articles of" name);
    // {period} → "the coming week/month/year" or "life" for Lifetime.
    successBody:
      "{handle} says thanks! You can now read all the articles of {handle} for {period}. You can manage your subscriptions in your profile.",
    // Pay by card (NIC-621): card tab intro (frame 3085:11951) and Already
    // subscribed body (frame 3089:12982). {handle} → publication handle.
    cardIntro:
      "When you subscribe to this publication, you get unlimited access to all membership content. Paying by card, you\u2019re charged at the start of each period and it renews automatically until you cancel.",
    cardAlreadyBody:
      "You already have an active subscription to {handle}, so we didn\u2019t open checkout. You can see it under Subscriptions in your profile.",
    // No subscription plans body (NIC-638, Dana's reading on NIC-635).
    noPlansBody:
      "This publication hasn\u2019t set up any subscription plans yet. Check back later.",
    // Back from Stripe (NIC-622): You are now subscribed! (frame 3091:3306)
    // and Payment received (frame 3093:16866). {handle} → publication handle;
    // {amount} → "$5.00"; {period} → week / month / year. NoPlan: this
    // browser has no record of the plan picked before Stripe.
    cardSuccessBody:
      "{handle} says thanks! You can now read all the articles of {handle}. Your card will be charged {amount} every {period} until you cancel. You can manage or cancel it under Subscriptions in your profile.",
    cardSuccessBodyNoPlan:
      "{handle} says thanks! You can now read all the articles of {handle}. You can manage or cancel your subscription under Subscriptions in your profile.",
    cardReceivedBody:
      "Your subscription to {handle} will appear shortly. Stripe is still confirming your payment, so you don\u2019t need to pay again. Once it\u2019s active, you\u2019ll find it under Subscriptions in your profile.",
  },

  // ── Confirm state — author variant (frame 1:6792) ──
  author: {
    confirmTitle: "Subscribe to author",
    confirmIntro:
      "When you subscribe to this author, you get unlimited access to all membership content for a NUA fee. You pay this fee for the period you choose. After that, you\u2019ll receive a notification about continuing your subscription.",
    successTitle: "You are now subscribed!",
    // {handle} → author handle (the "says thanks" name is plain handle; "articles of" uses @{handle});
    // {period} → "the coming week/month/year" or "life" for Lifetime.
    successBody:
      "{handle} says thanks! You can now read all the articles of @{handle} for {period}. You can manage your subscriptions in your profile.",
    // Pay by card for an individual writer (NIC-631, design NIC-619: card tab
    // 3104:3299). Wherever the publication flow names the publication, the
    // writer flow says @handle. {handle} → author handle.
    cardIntro:
      "When you subscribe to this author, you get unlimited access to all membership content. Paying by card, you\u2019re charged at the start of each period and it renews automatically until you cancel.",
    cardAlreadyBody:
      "You already have an active subscription to @{handle}, so we didn\u2019t open checkout. You can see it under Subscriptions in your profile.",
    // No subscription plans body (frames 3185:15747 / 3187:15754).
    noPlansBody:
      "This author hasn\u2019t set up any subscription plans yet. Check back later.",
    // Back from Stripe (NIC-622; NIC-619 handoff item 5). {name} → the
    // writer's display name (else @handle); {handle} → author handle;
    // {amount} / {period} as for publications.
    cardSuccessBody:
      "{name} says thanks! You can now read all the articles of @{handle}. Your card will be charged {amount} every {period} until you cancel. You can manage or cancel it under Subscriptions in your profile.",
    cardSuccessBodyNoPlan:
      "{name} says thanks! You can now read all the articles of @{handle}. You can manage or cancel your subscription under Subscriptions in your profile.",
    cardReceivedBody:
      "Your subscription to @{handle} will appear shortly. Stripe is still confirming your payment, so you don\u2019t need to pay again. Once it\u2019s active, you\u2019ll find it under Subscriptions in your profile.",
  },

  // ── Shared confirm-screen strings ──
  confirmDurationLabel: "Please choose the duration of your membership",
  confirmTerms:
    "I am aware of terms and conditions, general policy and agree to them.",
  confirmCancel: "Cancel",
  confirmSubscribe: "Subscribe",

  // ── Plan interval labels ──
  intervalWeek: "Week",
  intervalMonth: "Month",
  intervalYear: "Year",
  intervalLifetime: "Lifetime",

  // ── Processing state (frame 1030:11530 / 1030:11584) ──
  processingTitle: "Confirming your subscription\u2026",
  // {amount} → formatted NUA amount
  processingBody:
    "We\u2019re processing your payment of {amount} NUA from your Nuance wallet. This only takes a moment.",
  processingCancel: "Cancel",

  // ── Success state (frame 1:6657 / 1:6889) ──
  successClose: "Close",

  // ── Insufficient funds state (frame 1030:11539 / 1030:11593) ──
  insufficientTitle: "Not enough NUA in your wallet",
  // {cost} → formatted NUA cost; {interval} → plan label; {balance} → formatted NUA balance
  insufficientBody:
    "This subscription costs {cost} NUA for a {interval}, but your wallet balance is {balance} NUA. Add funds to your Nuance wallet to continue.",
  insufficientRowSubscription: "Subscription ({interval})",
  insufficientRowBalance: "Your balance",
  insufficientCancel: "Cancel",
  insufficientAddFunds: "Add funds",

  // ── Error state (frame 1030:11555 / 1030:11609) ──
  errorTitle: "Something went wrong",
  // paid=true variant — regular NUA left wallet but canister settle failed;
  // any deducted NUA is being auto-returned. No "Try again" is shown.
  // paid=false variant body is rendered inline in the modal with a bolded segment.
  errorPaidBody:
    "We couldn\u2019t finalise your subscription. Any NUA that was deducted is being returned to your wallet automatically. Please close and try again later.",
  errorCancel: "Cancel",
  errorTryAgain: "Try again",
  errorClose: "Close",

  // ── No-plans state (graceful: author hasn't configured subscriptions) ──
  noPlansTitle: "No subscription plans",
  // The body differs by target: pub.noPlansBody / author.noPlansBody (NIC-638).
  noPlansClose: "Close",

  // ── Pay by card (Stripe) — NIC-621 (design NIC-616), writers NIC-631
  // (design NIC-619). The card intro and Already subscribed body differ by
  // target, so they live in `pub` / `author` above. ──
  card: {
    // Tab bar, shown only when both wallet plans and card plans exist (D-168).
    tabsAria: "Payment method",
    tabWallet: "Pay with wallet",
    tabCard: "Pay with card",
    // Card picker (frame 3085:11951).
    billedWeekly: "billed weekly",
    billedMonthly: "billed monthly",
    billedYearly: "billed yearly",
    stripeNote:
      "You\u2019ll finish paying on Stripe\u2019s secure checkout page, then come back here.",
    continueToPayment: "Continue to payment",
    // Taking you to Stripe (frame 3088:12960).
    redirectingTitle: "Taking you to secure checkout\u2026",
    redirectingBody:
      "Stripe\u2019s secure checkout opens in a new tab. Finish paying there and you\u2019ll be brought back to Nuance.",
    redirectingCancel: "Cancel",
    // Couldn't open checkout (frame 3089:12973). The NoWallet body drops the
    // wallet clause when there are no wallet plans.
    checkoutErrorTitle: "Couldn\u2019t open checkout",
    checkoutErrorBody:
      "We couldn\u2019t reach Stripe, so you haven\u2019t been charged. Please try again in a moment, or pay with your Nuance wallet instead.",
    checkoutErrorBodyNoWallet:
      "We couldn\u2019t reach Stripe, so you haven\u2019t been charged. Please try again in a moment.",
    payWithWallet: "Pay with wallet",
    tryAgain: "Try again",
    // Already subscribed (frame 3089:12982); body is pub/author.cardAlreadyBody.
    alreadyTitle: "You\u2019re already subscribed",
    alreadyClose: "Close",
    // Back from Stripe without paying (frame 3088:12969). The NoWallet body
    // drops the wallet clause when there are no wallet plans.
    cancelledTitle: "You haven\u2019t been charged",
    cancelledBody:
      "You left Stripe checkout before finishing, so you haven\u2019t been subscribed. You can try again, or pay with your Nuance wallet instead.",
    cancelledBodyNoWallet:
      "You left Stripe checkout before finishing, so you haven\u2019t been subscribed. You can try again.",
    // Back from Stripe, paid (frame 3091:3298): spinner, no buttons.
    confirmingTitle: "Confirming your payment\u2026",
    confirmingBody:
      "You\u2019ve paid on Stripe. We\u2019re confirming it now \u2014 this usually takes a few seconds. You won\u2019t be charged again.",
    // Payment received (frame 3093:16866); body is pub/author.cardReceivedBody.
    receivedTitle: "Payment received",
    receivedClose: "Close",
    // {period} in pub/author.cardSuccessBody.
    periodWeek: "week",
    periodMonth: "month",
    periodYear: "year",
  },
};

// §4.8 (un)follow-tag article topic pills (NIC-157). {tag} → display-case tag name.
export const topicFollowCopy = {
  followTooltip: "Follow topic",
  unfollowTooltip: "Unfollow topic",
  followAria: "Follow {tag}",
  unfollowAria: "Unfollow {tag}",
  followed: "Following {tag}",
  unfollowed: "Unfollowed {tag}",
  followError: "Couldn\u2019t follow {tag}. Please try again.",
  unfollowError: "Couldn\u2019t unfollow {tag}. Please try again.",
  updating: "Updating\u2026",
  // NIC-191 hero "Follow topic" button on /explore/topic/:tag (11.3, 1:52110).
  heroFollow: "Follow topic",
  heroFollowing: "Following",
  heroUnfollow: "Unfollow",
  heroFollowingPending: "Following\u2026",
  heroUnfollowingPending: "Unfollowing\u2026",
};

// NIC-248 — Publication chooser (desktop modal + mobile in-drawer expand).
export const publicationChooserCopy = {
  title: "Choose a publication",
  // {count} is substituted at call-site
  subcount: (count: number) =>
    `You are an Editor of ${count} publication${count === 1 ? "" : "s"} — pick one to manage.`,
  loadingSubcount: "Loading your publications\u2026",
  closeAriaLabel: "Close publication chooser",
  errorHeading: "Couldn\u2019t load your publications",
  errorBody: "Something went wrong. Try again.",
  retryLabel: "Retry",
  rowAriaLabel: (name: string) => `Manage ${name}`,
};

// NIC-252 §6.9 Publication Subscribers (/publication/:handle/manage/subscribers).
// Read-only, editor-gated. Earnings aggregates (NUA earned, Earned total) and
// the revenue chart are deferred to the monetization work (NIC-44) and render
// as the muted `deferred` em dash until then.
export const publicationSubscribersCopy = {
  metaTitleSuffix: "\u2014 Nuance",
  title: "Subscribers",
  notAuthorizedHeading: "Access restricted",
  notAuthorizedBody:
    "You need to be an editor of this publication to view its subscribers.",
  errorHeading: "Something went wrong",
  errorBody:
    "We couldn\u2019t verify your access to this publication. Please try again.",
  loadErrorHeading: "Couldn\u2019t load subscribers",
  loadErrorBody:
    "We couldn\u2019t load this publication\u2019s subscribers. Please try again.",
  retryLabel: "Retry",
  emptyBody: "You do not have any subscription data yet.",
  showMore: "Show more",
  sincePrefix: "Since",
  feeUnit: "NUA",
  deferred: "\u2014",
  colReader: "Reader",
  colSince: "Supports since",
  colPeriod: "Period",
  colFee: "Fee per period",
  colEarned: "Earned total",
  counterSubscribers: "Subscribers",
  counterEarned: "NUA earned",
  counterThisWeek: "This week",
  monetizationNote:
    "Managing subscription plans and prices lives in Publication Settings \u2014 arriving with monetization.",
};

// NIC-261 — Account area shell (AccountShell left-rail nav).
export const accountCopy = {
  navAriaLabel: "Account navigation",
  navMyProfile: "My profile",
  navMyArticles: "My articles",
  navActivity: "Activity",
  navPublications: "Publications",
  navMyWallet: "My wallet",
  activityComingSoon: "Coming soon",
};

// NIC-358 — Activity hub scaffold. Section labels for the rail accordion +
// mobile tab strip; bounded "Coming soon" placeholder copy for all four
// sections (Following / Followers / Subscribers / Subscriptions) until the
// real section content lands (sibling card).
export const activityCopy = {
  navActivity: "Activity",
  ariaLabel: "Activity sections",
  sectionFollowing: "Following",
  sectionTopics: "Topics",
  sectionFollowers: "Followers",
  sectionSubscribers: "Subscribers",
  sectionSubscriptions: "Subscriptions",
  comingSoonHeading: "Coming soon",
  comingSoonBody: "This section is being built \u2014 check back soon.",
  metaTitle: "Activity \u2014 Nuance",
};

// NIC-359 / NIC-372 — Followers section (people who follow the current user).
export const followersCopy = {
  emptyHeading: "No followers yet",
  emptyBody: "People who follow you will show up here.",
  errorTitle: "Couldn't load your followers",
  errorBody: "Something went wrong. Please try again.",
  retryLabel: "Try again",
  showMore: "Show more",
  listAriaLabel: "Followers",
  followBackLabel: "Follow back",
  followingLabel: "Following",
  followingProgressLabel: "Following\u2026",
  unfollowingLabel: "Unfollowing\u2026",
};

// NIC-354 - Activity hub Following section (writers + publications the current
// user follows). Combined list with per-row unfollow + Undo toaster.
export const followingCopy = {
  emptyHeading: "You\u2019re not following anyone yet",
  emptyBody: "Writers and publications you follow will show up here.",
  emptyCtaLabel: "Discover writers \u2192",
  emptyCtaHref: "/explore/writers",
  errorTitle: "Couldn\u2019t load who you follow",
  errorBody: "Something went wrong. Please try again.",
  retryLabel: "Try again",
  showMore: "Show more",
  listAriaLabel: "Following",
  followingLabel: "Following",
  unfollowedAuthor: "Unfollowed @{handle}",
  undoLabel: "Undo",
  unfollowError: "Couldn\u2019t unfollow @{handle}. Please try again.",
  readersLabel: "readers",
};

// NIC-353 -- SS8.3 Subscribers section (people who subscribe to the current
// user). Read-only; no earnings or plan management (NIC-44).
export const subscribersCopy = {
  emptyHeading: "No subscribers yet",
  emptyBody: "People who subscribe to you will show up here.",
  errorTitle: "Couldn\u2019t load your subscribers",
  errorBody: "Something went wrong. Please try again.",
  retryLabel: "Try again",
  showMore: "Show more",
  listAriaLabel: "Subscribers",
  sincePrefix: "since",
  walletNote:
    "Managing subscriber plans and payouts lives in your Wallet \u2014 arriving with monetization.",
};

// NIC-473 -- SS8.3 Topics section (topics the current user follows, D-68).
// Pills with a display-only star and an x that unfollows; Undo toaster.
export const activityTopicsCopy = {
  title: "Topics",
  countAriaLabel: "{count} topics followed",
  listAriaLabel: "Topics you follow",
  loadingAriaLabel: "Loading your topics",
  unfollowAria: "Unfollow {tag}",
  emptyHeading: "You\u2019re not following any topics yet",
  emptyBody: "Follow topics to see them here and tune your feed.",
  emptyCtaLabel: "Discover topics",
  emptyCtaHref: "/explore/topics",
  errorTitle: "Couldn\u2019t load your topics",
  errorBody: "Something went wrong. Please try again.",
  retryLabel: "Try again",
  unfollowed: "Unfollowed {tag}",
  undoLabel: "Undo",
  unfollowError: "Couldn\u2019t unfollow {tag}. Please try again.",
  refollowError: "Couldn\u2019t follow {tag} again. Please try again.",
};

// NIC-353 -- SS8.3 Subscriptions section (writers + publications the current
// user subscribes to). Read-only; no billing management (NIC-44).
export const subscriptionsCopy = {
  emptyHeading: "You\u2019re not subscribed to anyone yet",
  emptyBody: "Writers and publications you subscribe to will show up here.",
  errorTitle: "Couldn\u2019t load your subscriptions",
  errorBody: "Something went wrong. Please try again.",
  retryLabel: "Try again",
  showMore: "Show more",
  listAriaLabel: "Subscriptions",
  renewsPrefix: "renews",
  walletNote:
    "Managing your subscriptions and billing lives in your Wallet \u2014 arriving with monetization.",
  // NIC-623 -- card (Stripe) subscriptions, desktop (frame 3094:8914). The
  // note replaces walletNote when the list has at least one card row.
  cardNote:
    "Card subscriptions are managed in Stripe. Manage in Stripe opens your Stripe billing page, where you can update your card or cancel. Wallet subscriptions will be managed in your Wallet \u2014 arriving with monetization.",
  // Card row status lines; {date} = "Apr 12, 2027".
  cardActive: "Card \u00b7 Active \u00b7 renews {date}",
  cardCancels: "Card \u00b7 Cancels on {date} \u00b7 won\u2019t renew",
  cardEnded: "Card \u00b7 Ended on {date}",
  manageInStripe: "Manage in Stripe",
  // Shown in the new tab until Stripe's billing page loads.
  manageOpening: "Opening your Stripe billing page\u2026",
  manageError: "Couldn\u2019t open your Stripe billing page. Please try again.",
  manageNoCustomer: "We couldn\u2019t find a Stripe billing page for your account.",
};

// NIC-261 -- My Profile self-view (/profile).
export const profileSelfCopy = {
  metaTitle: "My profile \u2014 Nuance",
  followersLabel: "followers",
  followingLabel: "following",
  editProfile: "Edit profile",
  viewPublicProfile: "View public profile",
  sectionHeading: "Your articles",
  sectionSubheading: "Articles you\u2019ve published",
  emptyFeed: "You haven\u2019t published any articles yet.",
  errorHeading: "Something went wrong",
  errorBody: "We couldn\u2019t load your profile. Please try again.",
  editComingSoonHeading: "Edit profile is coming",
  editComingSoonBody: "Profile editing is being built \u2014 check back soon.",
};

// Decide ID proof-of-humanity flow (NIC-PoH). Strings for the Verify profile
// button on My Profile, the confirm modal, the /callback result screen, and
// all related toast messages.
export const verifyProfileCopy = {
  button: "Verify profile",
  verifiedLabel: "Verified",
  modalTitleId: "verify-profile-modal-title",
  modalTitle: "Verify your profile",
  modalBody:
    "Nuance uses Decide ID to confirm you're a unique human. Sign in to Decide ID with the same Internet Identity you use for Nuance, complete the check, and you'll be brought back here.",
  modalNote:
    "If you sign in to Nuance with a linked Internet Identity, use that same identity on Decide ID.",
  modalCta: "Continue to Decide ID",
  modalCancel: "Cancel",
  startError: "We couldn't start verification. Please try again.",
  callbackLoading: "Confirming your Decide ID verification\u2026",
  callbackSuccessTitle: "Profile verified",
  callbackSuccessBody:
    "Your Decide ID proof of humanity is now linked to your Nuance profile.",
  callbackErrorTitle: "Verification didn't complete",
  callbackGenericError: "Verification couldn't be completed. Please try again.",
  callbackMissingParams:
    "Something went wrong returning from Decide ID. Please start verification again.",
  callbackNoSession:
    "No verification in progress \u2014 please start again from your profile.",
  callbackStateMismatch:
    "We couldn't verify this response. Please start again from your profile.",
  callbackReturnToProfile: "Back to my profile",
} as const;


// NIC-381 §6.4 — Publication settings page (editor-only route).
export const publicationSettingsCopy = {
  metaTitleSuffix: "— Nuance",
  title: "Publication settings",
  notAuthorizedHeading: "Access restricted",
  notAuthorizedBody:
    "You need to be an editor of this publication to manage its settings.",
  errorHeading: "Something went wrong",
  errorBody:
    "We couldn't verify your access to this publication. Please try again.",
  loadErrorHeading: "Couldn't load publication settings",
  loadErrorBody:
    "We couldn't load this publication's details. Please try again.",
  // Reach link shown in ManageArticles header (editor-only).
  reachLink: "Publication settings",
  // Back-link in the form header.
  backToArticles: "Manage articles",
  // Field labels.
  labelHandle: "Handle",
  handleHint: "@reference name of your publication (fixed)",
  labelTitle: "Publication title",
  labelSubtitle: "Publication subtitle",
  labelDescription: "Short description of your publication",
  labelWebsite: "Link to website",
  labelX: "Link to X",
  labelDistrikt: "Link to Distrikt",
  urlPlaceholder: "https://...",
  // Save row.
  save: "Save settings",
  saving: "Saving\u2026",
  goToPublication: "Go to publication page",
  // Image uploader fields (NIC-382 §6.4).
  labelHeaderImage: "Select your featured header image (min 1312px wide)",
  labelAvatar: "Select an avatar image",
  addImage: "Add image",
  changeImage: "Change",
  deleteImage: "Delete",
  uploading: "Uploading\u2026",
  currentImage: "Current image",
  imageTooLarge: "Image must be under 5 MB",
  // Toasts.
  toastSaved: "Changes saved",
  toastError: "Couldn\u2019t save changes.",
  retry: "Retry",
  // Dirty-state note + unsaved-changes guard (NIC-376 \u00a76.6).
  unsavedChanges: "Unsaved changes",
  guardTitle: "Discard unsaved changes?",
  guardBody:
    "You have edits that haven\u2019t been saved. If you leave now, your changes will be lost.",
  guardLeave: "Leave without saving",
  guardKeepEditing: "Keep editing",
  guardCloseAria: "Keep editing",
  // Page heading + intro (NIC-370 \u00a76.6 \u2014 replaces the old h1 "Publication settings").
  heading: "Publication details & styling",
  intro: "Give your publication its identity \u2014 the title, description, imagery, colour and typeface that appear across your homepage and every article.",
  // Styling group (NIC-370 \u00a76.6).
  labelPrimaryColor: "Primary colour",
  labelFont: "Publication font",
  fontPlaceholder: "Select a font",
  // Empty-image dropzone prompt (NIC-370 reconcile \u2014 used by the header image field).
  dropPrompt: "Drop highlighted image here or",
  chooseFile: "choose file",
  // Field validation (NIC-377 §6.6 batch B — Purple/100 treatment, Figma 1891:2830).
  errorTitleRequired: "Publication title is required.",
  errorInvalidUrl: "Enter a valid URL (e.g. https://\u2026).",
  // Undersized header rejection (NIC-377 §6.6, Figma 1891:3080).
  imageTooSmall: "Image must be at least 1312px wide. Please choose a larger file.",
  // Publication banner / CTA group (NIC-378 §6.6). Labels + placeholders lifted
  // verbatim from Figma frames 1914:9461 / 1920:9464 / 1924:9467 / 1924:9509.
  // Placeholders are generic promo copy (NIC-378 UAT reconcile, frame 1914:9461
  // updated): a general CTA banner, not writer recruitment. Placeholder-only —
  // on/off is still derived from an empty CTA; saved values are unaffected.
  bannerGroupHeading: "Publication banner",
  bannerToggleDescription: "Show a customisable banner on your publication pages.",
  bannerLabelTitle: "Banner title",
  bannerLabelButtonLabel: "Button label",
  bannerLabelButtonLink: "Button link",
  bannerLabelIcon: "Icon",
  bannerLabelPreview: "Preview",
  bannerPlaceholderTitle: "Join our community",
  bannerPlaceholderButtonLabel: "Learn more",
  bannerPlaceholderButtonLink: "https://example.com",
  bannerIconPickerPlaceholder: "Choose icon",
  bannerIconPickerHelp: "Choose an icon for your banner",
  // Categories group (NIC-538 -- Figma 1:42256 / 1:42349).
  categoriesHeading: "Categories",
  categoriesHelper:
    "Create categories and drag them in the right order you like for your publication page. You can as well add categories while publishing a new article.",
  categoryAddPlaceholder: "Click to add category",
  categoryAddAria: "New category",
  categoryReorderAria: "Reorder {name}",
  categoryRemoveAria: "Remove {name}",
  categoryNameAria: "Category name",
  errorCategoryExists: "Category already exists",
  errorCategoryReserved: "That name is reserved.",
  // Save-time warning when a save would drop a saved category that
  // published articles are filed under (NIC-538 step 9, D-143). Built by
  // categoryDropWarningBody (features/publication/lib/categoryDropWarning).
  categoryDropTitle: "Save category changes?",
  categoryDropOne:
    "1 article is filed under {name}. It'll stay published but will only show under All.",
  categoryDropMany:
    "{count} articles are filed under {name}. They'll stay published but will only show under All.",
  categoryDropUnknown:
    "Articles may be filed under {name}. They'll stay published but will only show under All.",
  categoryDropSeveral:
    "Articles are filed under {list}. They'll stay published but will only show under All.",
  categoryDropSeveralUnknown:
    "Articles may be filed under {list}. They'll stay published but will only show under All.",
  categoryDropListItem: "{name} ({count})",
  categoryDropAnd: " and ",
  categoryDropConfirm: "Save anyway",
  categoryDropCancel: "Cancel",
  categoryDropCloseAria: "Close",
} as const;

// NIC-527 / NIC-528 -- shared image-upload error copy (wording confirmed by
// design). Used wherever a picked image can't be read/previewed locally
// (blocked blob: preview, unsupported file) or fails to upload to the
// Storage canister (network error, oversized piece), so we never surface the
// raw `err.message` (e.g. "HTTP request failed: Status: 413 ...") to users.
export const imageUploadCopy = {
  cantOpen: "We couldn\u2019t open this image. Try a JPG, PNG or WebP file.",
  uploadFailed:
    "Couldn\u2019t upload this image. Check your connection and try again.",
} as const;

// NIC-562 -- Publication Members screen (display only; editor-gated route).
export const publicationMembersCopy = {
  metaTitleSuffix: "\u2014 Nuance",
  title: "Members",
  notAuthorizedHeading: "Access restricted",
  notAuthorizedBody:
    "You need to be an editor of this publication to manage its members.",
  errorHeading: "Something went wrong",
  errorBody:
    "We couldn't verify your access to this publication. Please try again.",
  // Reach link shown in ManageArticles header (editor-only).
  reachLink: "Members",
  // Header actions.
  addMember: "Add member",
  sort: "Sort",
  sortByRole: "Role",
  sortByName: "Name A\u2013Z",
  // Group labels.
  editorsGroup: "Editors",
  writersGroup: "Writers",
  // Row.
  youPill: "You",
  editorPill: "Editor",
  writerPill: "Writer",
  followerSingular: "follower",
  followerPlural: "followers",
  articleSingular: "article",
  articlePlural: "articles",
  // Show more.
  showMore: "Show more",
  // Empty (no writers).
  emptyHeading: "No writers yet",
  emptyBody: "Invite a writer to publish into your publication.",
  emptyCta: "Add a writer",
  // Load error.
  loadErrorHeading: "Something went wrong",
  loadErrorBody: "We couldn't load your members. Try again.",
  retry: "Retry",
  // Add panel (NIC-992).
  addPanelTitle: "Add a member",
  cancel: "Cancel",
  handlePlaceholder: "@handle",
  handleAriaLabel: "Handle of the person to add",
  roleAriaLabel: "Role",
  roleWriter: "Writer",
  roleEditor: "Editor",
  add: "Add",
  adding: "Adding\u2026",
  addHelper: "Writers can publish in this publication. Editors can also manage it.",
  errorNotFound: "No Nuance account found for @{handle}.",
  errorAlreadyEditor: "@{handle} is already an editor.",
  errorAlreadyWriter: "@{handle} is already a writer.",
  addedAsWriter: "@{handle} added as a writer",
  addedAsEditor: "@{handle} added as an editor",
  addFailed: "Couldn't add @{handle}. Try again.",
  // Row actions + confirm (NIC-992).
  revokeWriter: "Revoke writing rights",
  removeEditor: "Remove editor",
  revokeConfirmTitle: "Revoke @{handle}'s writing rights?",
  revokeConfirmBody:
    "@{handle} will no longer be able to publish in this publication. Articles they've already published stay.",
  removeEditorConfirmTitle: "Remove @{handle} as editor?",
  removeEditorConfirmBody:
    "@{handle} will no longer be able to manage this publication or publish in it. Articles already published stay.",
  removing: "Removing\u2026",
  removeFailed: "Couldn't remove @{handle}. Try again.",
  close: "Close",
} as const;

// NIC-636: the "Like these articles?" Subscribe card on the writer profile
// and the publication home.
export const subscribeCardCopy = {
  title: "Like these articles?",
  writerBodyBefore: "Subscribe to this author\u2019s articles and get unlimited access to all ",
  publicationBodyBefore: "Subscribe to this publication and get unlimited access to all ",
  bodyUnderlined: "membership content",
  bodyAfter: " for a periodic fee!",
  button: "Subscribe now!",
  ariaLabel: "Subscribe",
} as const;

// NIC-1147: the writer's own "Subscription plans" section on /profile/edit.
export const subscriptionPlansCopy = {
  heading: "Subscription plans",
  intro:
    "Choose which plans readers can buy and set a price for each. Readers pay in NUA from their Nuance wallet. Switch a plan off to stop offering it.",
  planWeek: "Week",
  planMonth: "Month",
  planYear: "Year",
  planLifetime: "Lifetime",
  unit: "NUA",
  errorMin: "Minimum is 1 NUA",
  loadError:
    "Couldn\u2019t load your subscription plans. Reload the page to try again.",
  switchAria: "Offer the {plan} plan",
  inputAria: "{plan} price in NUA",
  // Card payments (NIC-618, D-627).
  cardSwitchLabel: "Also accept card payments",
  cardHelper:
    "Let readers pay by credit or debit card, in US dollars. Payments go through Stripe, and your share is paid out to your own Stripe account.",
  connect: "Connect with Stripe",
  opening: "Opening Stripe\u2026",
  openingHelper: "Opening Stripe in a new tab\u2026",
  connectHelper:
    "You finish setup on Stripe in a new tab. Card prices open up once Stripe has verified your account.",
  connectError:
    "Couldn\u2019t connect to Stripe. Check your connection and try again.",
  tryAgain: "Try again",
  stripeAccount: "Stripe account",
  setupIncomplete: "Setup incomplete",
  connected: "Connected",
  setupBody:
    "Stripe still needs a few details before you can take card payments. Card prices appear here once Stripe has verified your account.",
  finishSetup: "Finish setup on Stripe",
  setupToast: "Stripe setup isn\u2019t finished yet. You can pick it up anytime.",
  cardLockedToast:
    "Card payments can\u2019t be switched off yet. Switch a plan off to stop offering it.",
  usdUnit: "USD",
  walletOnly: "Wallet only",
  usdError: "Minimum is $1.00",
  usdInputAria: "{plan} price in US dollars",
  disclaimer:
    "Card prices are in US dollars, minimum $1.00 per plan. Nuance keeps a 10% platform fee on card payments. Lifetime can only be paid in NUA.",
  usdSaveError:
    "Couldn\u2019t save your card prices. Check your connection and try again.",
} as const;

// Publication settings -> Subscription plans + Payment address (NIC-1149).
// Every other card string is shared from subscriptionPlansCopy.
export const publicationPlansCopy = {
  intro:
    "Choose which plans readers can buy to read every article in this publication, and set a price for each. Readers pay in NUA from their Nuance wallet. Switch a plan off to stop offering it.",
  cardHelper:
    "Let readers pay by credit or debit card, in US dollars. Payments go through Stripe, and the publication's share is paid out to the publication's own Stripe account.",
  connectHelper:
    "You finish setup on Stripe in a new tab. Card prices open up once Stripe has verified the publication's Stripe account.",
  setupBody:
    "Stripe still needs a few details before the publication can take card payments. Card prices appear here once Stripe has verified the publication's Stripe account.",
  loadError:
    "Couldn\u2019t load this publication\u2019s subscription plans. Reload the page to try again.",
  usdSaveError:
    "Couldn\u2019t save the card prices. Check your connection and try again.",
  paymentHeading: "Payment address",
  paymentSectionHelp:
    "The wallet principal that receives this publication's share of subscription revenue.",
  paymentFieldLabel: "Receiving principal",
  paymentHelper: "Must be a valid ICP principal ID.",
  paymentPlaceholder: "Enter the principal that receives payments",
  paymentError: "Enter a valid principal ID.",
  paymentSplitHelp:
    "Nuance retains a 10% platform fee. The remainder is split between this address and the writer, per the split set at publication setup.",
} as const;
