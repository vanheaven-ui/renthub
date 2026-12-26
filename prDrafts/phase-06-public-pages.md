# Phase 6: Public Pages (SSR, SEO, Accessibility)

**Status:** PROVISIONAL - Not yet implemented

## Summary

Improve performance, SEO, and accessibility by converting to server rendering, adding metadata, and fixing accessibility issues.

## Changes

- [ ] Convert home page to server component
- [ ] Add dynamic sitemap generation
- [ ] Add robots.txt
- [ ] Enhance metadata (Open Graph, Twitter Cards)
- [ ] Add structured data (JSON-LD) for listings
- [ ] Run Lighthouse a11y audit and fix critical issues
- [ ] Replace <img> with Next.js <Image>
- [ ] Replace <a> with Next.js <Link>
- [ ] Add loading states for all async actions
- [ ] Test mobile responsiveness

## Files Changed

- `frontend/src/app/page.tsx` (convert to server component)
- `frontend/src/app/sitemap.ts` (new)
- `frontend/public/robots.txt` (new)
- `frontend/src/app/layout.tsx` (metadata)
- `frontend/src/app/listing/[id]/page.tsx` (structured data)
- `frontend/src/components/*` (a11y fixes, loading states)
- `frontend/next.config.ts` (images config)

## How to Test

1. Verify home page is server-rendered (view source, content present)
2. Visit /sitemap.xml - should return XML sitemap
3. Visit /robots.txt - should return robots.txt
4. Test social sharing (paste URL in social media preview tool)
5. Run Lighthouse:
   ```bash
   lighthouse https://localhost:3000 --view
   ```
6. Verify a11y score > 90
7. Verify all images use Next.js Image
8. Verify all links use Next.js Link
9. Test on mobile viewport

## Screenshots Needed

- Lighthouse score (performance, a11y, SEO)
- Social sharing preview card

## Risks

- Server component conversion may break client-side features
- Image optimization may break external images
- Metadata changes may affect social sharing
- A11y fixes may affect UI

## Rollback Plan

1. Revert to client component
2. Remove sitemap and robots.txt
3. Revert metadata changes
4. Revert a11y fixes

## Checklist

- [ ] Home page server-rendered
- [ ] Dynamic sitemap at /sitemap.xml
- [ ] robots.txt configured
- [ ] Open Graph tags present
- [ ] Structured data for listings
- [ ] Lighthouse a11y score > 90
- [ ] All images use Next.js Image
- [ ] All links use Next.js Link
- [ ] Loading states on all async actions
- [ ] Mobile responsive verified
- [ ] Build succeeds
