-- Runs once, on the first start of an empty Postgres volume.
-- The main database (shifts) is created by POSTGRES_DB; this adds the test database.
CREATE DATABASE shifts_test OWNER shifts;
