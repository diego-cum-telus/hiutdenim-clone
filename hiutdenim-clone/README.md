# HIUT Denim Clone

Static clone of https://hiutdenim.co.uk/ for reference/integration purposes.

## Status

- ✅ HTML page downloaded
- ✅ CSS assets downloaded (Tailwind + custom)
- ✅ JS assets partially downloaded
- ⚠️ Images still reference CDN (Shopify)

## Notes

This is a **static snapshot** of the HIUT Denim website. The site is a Shopify store built with Oxygen framework + Tailwind CSS. Key characteristics:

- Built on Shopify Oxygen (headless)
- Uses Tailwind CSS
- React-based components (loaded dynamically)
- Images hosted on Shopify CDN

## To Do (for full clone)

1. Download all images from Shopify CDN
2. Update image src references to local paths
3. Fix any relative vs absolute URL issues
4. Test cart/search functionality (requires Shopify API)

## Project Structure

```
hiutdenim-clone/
├── index.html          # Main page (static snapshot)
├── assets/
│   ├── css/           # Downloaded CSS files
│   ├── js/            # Downloaded JS files
│   └── images/        # (empty - images still on CDN)
└── README.md
```
