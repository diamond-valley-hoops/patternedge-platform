# PatternEdge staging deployment

Private staging repository for PatternEdge v1.0. Application source has not yet been imported. Import the extracted contents of PatternEdge-v1.0-staging.zip (not the ZIP itself), preserving directories.

Netlify build command: `node scripts/build.mjs`; publish directory: `dist`; functions directory: `netlify/functions`.

Existing Supabase project: `https://xejylffkllspjvbkuako.supabase.co`. Initial schema is already installed; do not blindly rerun the bundled schema. Configure only the public Supabase key in client-facing settings. Keep OpenAI credentials and pilot access code in server environment variables.

Before private testing, verify authentication, cross-organization isolation, snapshot revision conflicts, core coaching workflows, AI access and rate limits, and mobile behavior using fictional data. No real athlete data until security and privacy review is complete.
