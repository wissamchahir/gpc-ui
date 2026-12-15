const DEFAULT_WELCOME_TITLE = "WELCOME";

export const readWelcomeTitle = (welcome: { title?: unknown }) =>
  String(welcome.title ?? DEFAULT_WELCOME_TITLE);
