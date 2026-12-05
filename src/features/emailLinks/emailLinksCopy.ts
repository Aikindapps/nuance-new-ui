// Words for the two email-link pages, /verify-email and /unsubscribe (NIC-1153).
// Final copy approved by Nick; components render these and hard-code nothing.

export const emailLinksCopy = {
  homeLink: "Go to Nuance home",
  tryAgain: "Try again",

  confirm: {
    checkingHeading: "Confirming your email",
    checkingBody: "This takes a moment.",
    subscribedHeading: "You're subscribed",
    subscribedBody: (name: string) =>
      `You'll get an email when ${name} publishes a new article.`,
    subscribedBodyNoName: "You'll get an email when they publish a new article.",
    subscribedLink: (name: string) => `Go to ${name}'s page`,
    unrecognisedHeading: "We don't recognise this link",
    unrecognisedBody:
      "Your subscription may already be confirmed. If no emails arrive, sign up again from the writer's or publication's page.",
    expiredHeading: "This link has expired",
    expiredBody:
      "Confirm links work for 24 hours. Sign up again from the writer's or publication's page and we'll send a new one.",
    incompleteHeading: "This link is incomplete",
    incompleteBody:
      "Open the link in your email again, or copy the whole address into your browser.",
    unreachableHeading: "Couldn't reach Nuance",
    unreachableBody: "Check your connection and try again.",
  },

  unsubscribe: {
    askingHeading: "Stop these emails?",
    askingBody: (email: string) =>
      `We'll stop sending new-article emails to ${email} for this subscription.`,
    unsubscribe: "Unsubscribe",
    unsubscribing: "Unsubscribing\u2026",
    keep: "Keep my emails",
    doneHeading: "You're unsubscribed",
    doneBody: (email: string) =>
      `${email} won't get these emails any more. Changed your mind? Sign up again from the writer's or publication's page.`,
    nothingHeading: "Nothing to unsubscribe",
    nothingBody: (email: string) =>
      `There's no subscription for ${email} on this link. You may have unsubscribed already.`,
    invalidHeading: "This link isn't valid",
    invalidBody:
      "Open the Unsubscribe link in your email again, or copy the whole address into your browser.",
    unreachableHeading: "Couldn't reach Nuance",
    unreachableBody: "Check your connection and try again. Nothing has changed yet.",
  },
};
