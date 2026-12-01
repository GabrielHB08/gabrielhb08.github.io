-- "Trips we've taken" and "Favorite moments together" become one chapter:
-- "Favorite moments and trips". Existing trip entries move to the end of the favorites,
-- keeping their order. The 'trip' enum value stays (Postgres can't drop enum values
-- easily) but the site no longer uses it.
update public.anniversary_items
set
  section = 'favorite_moment',
  sort_order = sort_order + (
    select coalesce(max(f.sort_order) + 1, 0)
    from public.anniversary_items f
    where f.section = 'favorite_moment'
  )
where section = 'trip';
