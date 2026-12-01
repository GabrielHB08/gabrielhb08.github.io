-- The welcome greeting shown in the envelope animation is written by the builder like
-- the rest of the anniversary content, so it gets its own section.
alter type public.anniversary_section add value if not exists 'greeting';
