|**模块**|**作用**|**为什么需要**|**实现原理**|
|---|---|---|---|
|**Bloom Filter**|在查 Redis 和 DB 之前做快速“不存在”预检|高并发下大量新请求直接查 Redis/DB 会增加无谓的 I/O 压力|用极小内存的位数组 + 多个哈希函数判断 Key 是否“一定不存在”：一定不存在则直接放行；可能存在再查缓存/DB（会有极低误判率）|
|**Redis Status Cache**|内存级记录 Key 的当前状态（`PENDING` / `SUCCESS`）|绝大多数重复请求都发生在几秒内的重试，查内存比查关系型数据库快得多|抢锁后写入 `PENDING` 并设 TTL；业务完成后更新为 `SUCCESS` 与结果摘要。后续请求先查 Redis 即可毫秒级拦截|
|**DB Unique Index Table**|**最终兜底**，确保持久化层面的绝对唯一|Redis 可能宕机、主从切换丢锁或 TTL 过期，只有数据库事务和唯一约束能守住最后底线|在业务表或独立的 `idempotent_record` 表对 `idempotent_key` 建 `UNIQUE INDEX`；并发插入时靠数据库行锁拦截，抛 `DuplicateKeyException`|