-- Private Storage bucket for key-log files.
--   - No public access.
--   - 128 KB per file enforced by the bucket itself.
--   - Plain text only.
--   - No storage.objects policies are created: browser clients cannot read or write this
--     bucket directly. Uploads and downloads happen only inside Edge Functions using the
--     service role key (after their own admin/owner checks).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('key-logs', 'key-logs', false, 131072, array['text/plain'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
