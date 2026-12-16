import type { Files } from '@/curriculum/content'

export type FileTab = keyof Files

/** The file each editor tab stands for, as the learner's HTML refers to it. */
export const FILE_NAMES: Record<FileTab, string> = { html: 'index.html', css: 'styles.css', js: 'script.js' }
