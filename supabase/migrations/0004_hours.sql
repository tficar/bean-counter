-- Opening hours per shop.
--
-- Stored as a jsonb array of { day, hours } in Monday-first order, e.g.
--   [{"day":"Mon","hours":"7:00 AM – 5:00 PM"}, ..., {"day":"Sun","hours":"Closed"}]
--
-- Kept as display strings, not parsed times: the source data varies (single ranges,
-- split hours like "9 AM–3 PM, 5–8 PM", "Closed"), and nothing yet needs machine
-- times. If an "open now" feature ever wants them, it can parse these — the raw text
-- is never the thing that gets lost. Nullable: a submitted shop may not have hours yet.
alter table shops add column if not exists hours jsonb;
