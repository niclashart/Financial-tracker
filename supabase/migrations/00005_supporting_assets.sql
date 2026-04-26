-- Support alternative assets held alongside market-traded investments.

ALTER TYPE asset_type ADD VALUE IF NOT EXISTS 'gold';
ALTER TYPE asset_type ADD VALUE IF NOT EXISTS 'silver';
ALTER TYPE asset_type ADD VALUE IF NOT EXISTS 'copper';
ALTER TYPE asset_type ADD VALUE IF NOT EXISTS 'art';
ALTER TYPE asset_type ADD VALUE IF NOT EXISTS 'collectible';
