-- 手工建库脚本（可选）。Python 侧 db.init_schema() 会自动做这一步。
-- 用法：psql "postgresql://postgres:postgres@localhost:5432/postgres" -f create-database.sql
--
-- 为什么不在 schema.sql 里写 CREATE DATABASE：
--   1) CREATE DATABASE 不能在事务块 / DO 块里执行，会报
--      "CREATE DATABASE cannot run inside a transaction block"；
--   2) 就算建成，后面的 CREATE TABLE 仍落在当前连接的库（postgres）里，
--      而不是新建的那个库，表会建错地方。
-- 所以顺序必须是：连 postgres 维护库建库 → 重新连进目标库 → 再建扩展和表。
--
-- PostgreSQL 没有 CREATE DATABASE IF NOT EXISTS，这里用 psql 的 \gexec
-- 把查询结果的文本当成 SQL 再执行一次；\gexec 是 psql 元命令，
-- 只能由 psql 执行，不能交给 psycopg 之类的驱动执行。

SELECT 'CREATE DATABASE pgvector_demo'
WHERE NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = 'pgvector_demo')\gexec
