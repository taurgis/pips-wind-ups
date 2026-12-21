// The only way into Sentry: named re-exports, so that the bundler leaves out
// Replay, Feedback and tracing. They are never used, and Feedback needs
// <dialog>.showModal, which iOS 15 lacks.
export { init, captureException, getClient } from '@sentry/browser';
