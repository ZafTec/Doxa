-- Demo catalog photos: ask Unsplash for a square crop so they fill the product tiles.
UPDATE "Asset"
SET "url" = replace("url", '&w=1600&q=80', '&w=1200&h=1200&q=80')
WHERE "url" LIKE 'https://images.unsplash.com/photo-%&w=1600&q=80';
