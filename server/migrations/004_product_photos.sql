-- Store small, normalized product thumbnails with the local catalog.
alter table product_menu add column photo text
  check (length(photo) <= 240000 and photo like 'data:image/jpeg;base64,%');
