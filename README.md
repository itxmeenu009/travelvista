# travelvista

[Open website](https://itxmeenu009.github.io/travelvista/)

This branch contains editable HTML, CSS and JavaScript. GitHub Pages serves the compiled site from the main branch.

## Local setup

1. Install Node 24 and run npm install.
2. Copy .env.example to .env.local. Fill in the four Firebase web app values from Project Settings. Never use a service account key here.
3. Run npm run dev and open the localhost URL.
4. Run npm run build to create dist. Publish the contents of dist at the root of the main branch.

The shared folder contains the browser code and base styles. The stories.js file holds the initial articles. Firebase Auth and Firestore provide sign-in, private libraries, verified comments and editor publishing. Only trusted administrators should manage editors/{uid} documents.
