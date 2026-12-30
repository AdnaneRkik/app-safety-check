-- 6. The secret key
-- Not a change in the database: the key was replaced and the new one stays on the server.
-- See app/config.after.js. Taking the old key out of the page alone is not enough, because it was public already.
select 'key replaced' as done;
