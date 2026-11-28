/* Used by the `sanity` CLI (e.g. `npx sanity dataset import`, `npx sanity cors add`). */
import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: process.env.PUBLIC_SANITY_PROJECT_ID,
    dataset: process.env.PUBLIC_SANITY_DATASET || 'production',
  },
});
