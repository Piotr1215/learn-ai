// Offline checks and storyboards inspect the whole course. The browser opens one activity at a time.
import { activate, allActivities } from './outline.js';
export * from './outline.js';
await Promise.all(allActivities.map(activate));
