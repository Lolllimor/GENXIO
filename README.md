This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Landing-page videos (Cloudinary)

Videos are uploaded from **Admin → Videos** straight to Cloudinary and play on the landing page.

1. In your Cloudinary dashboard, copy the **Cloud name**, **API key** and **API secret**.
2. Add them as server-side environment variables (locally in `.env.local`, and in your hosting settings):

   ```
   CLOUDINARY_CLOUD_NAME=...
   CLOUDINARY_API_KEY=...
   CLOUDINARY_API_SECRET=...
   ```

   The API secret is never sent to the browser — uploads are signed by an admin-only endpoint (`/api/cloudinary/sign`).
3. Run `supabase/add_videos.sql` in the Supabase SQL editor.
4. Redeploy. Cloudinary's free plan allows up to 100 MB per video.

Other optional setup: `supabase/add_competitions.sql` (homepage "Where we've competed") and `NEXT_PUBLIC_SITE_URL` (your real domain, used for SEO).
