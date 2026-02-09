# PostgreSQL Read Replicas Setup

Hướng dẫn setup PostgreSQL read replicas cho scaling và high availability.

## Tổng quan

Read replicas cho phép:

- **Scaling reads**: Phân tán read queries sang nhiều servers
- **High availability**: Backup database tự động
- **Reporting**: Chạy reports trên replica mà không ảnh hưởng primary

## Architecture

```
Primary Database (Write)
    ↓
    ├── Replica 1 (Read)
    ├── Replica 2 (Read)
    └── Replica 3 (Read - Reporting)
```

## Setup Primary Database

### 1. Configure PostgreSQL

Edit `/etc/postgresql/16/main/postgresql.conf`:

```conf
# Enable WAL (Write-Ahead Logging)
wal_level = replica

# Allow replication connections
max_wal_senders = 3
max_replication_slots = 3

# Archive WAL files
archive_mode = on
archive_command = 'cp %p /var/lib/postgresql/archive/%f'
```

### 2. Configure pg_hba.conf

Edit `/etc/postgresql/16/main/pg_hba.conf`:

```
# Allow replication from replica servers
host replication replica_user 10.0.0.0/8 md5
host replication replica_user replica-server-ip/32 md5
```

### 3. Create Replication User

```sql
CREATE USER replica_user WITH REPLICATION PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE restaurant_db TO replica_user;
```

### 4. Create Replication Slot

```sql
SELECT pg_create_physical_replication_slot('replica_slot');
```

### 5. Restart PostgreSQL

```bash
sudo systemctl restart postgresql
```

## Setup Replica Database

### 1. Stop PostgreSQL on Replica

```bash
sudo systemctl stop postgresql
```

### 2. Backup Primary Database

On replica server:

```bash
sudo -u postgres rm -rf /var/lib/postgresql/16/main/*
sudo -u postgres pg_basebackup \
  -h primary-server-ip \
  -D /var/lib/postgresql/16/main \
  -U replica_user \
  -P \
  -W \
  -R \
  -S replica_slot
```

### 3. Configure Replica

Edit `/var/lib/postgresql/16/main/postgresql.conf`:

```conf
hot_standby = on
max_standby_streaming_delay = 30s
```

### 4. Create recovery.conf (PostgreSQL < 12) or postgresql.auto.conf

For PostgreSQL 16, create `postgresql.auto.conf`:

```
primary_conninfo = 'host=primary-server-ip port=5432 user=replica_user password=secure_password'
primary_slot_name = 'replica_slot'
```

### 5. Start PostgreSQL

```bash
sudo systemctl start postgresql
```

### 6. Verify Replication

On primary:

```sql
SELECT * FROM pg_stat_replication;
```

On replica:

```sql
SELECT pg_is_in_recovery();
-- Should return: t (true)
```

## Prisma Configuration

### Update DATABASE_URL for Read Replicas

```env
# Primary (write)
DATABASE_URL=postgresql://user:pass@primary:5432/db?schema=public

# Replica (read)
DATABASE_REPLICA_URL=postgresql://user:pass@replica:5432/db?schema=public
```

### Update Prisma Schema

```prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  // Read replica for queries
  directUrl = env("DATABASE_REPLICA_URL")
}
```

### Use Read Replica in Code

```typescript
// For read-only queries
const orders = await prisma.$queryRaw`
  SELECT * FROM orders WHERE "tenantId" = ${tenantId}
`;

// Prisma will automatically use replica for read queries
```

## Monitoring

### Check Replication Lag

```sql
SELECT
  client_addr,
  state,
  sync_state,
  pg_wal_lsn_diff(pg_current_wal_lsn(), sent_lsn) AS lag_bytes
FROM pg_stat_replication;
```

### Check Replication Status

```bash
# On replica
psql -c "SELECT pg_last_wal_receive_lsn(), pg_last_wal_replay_lsn(), pg_last_wal_replay_lsn() - pg_last_wal_receive_lsn() AS lag;"
```

## Failover (Manual)

### Promote Replica to Primary

1. Stop replication on replica:

```sql
SELECT pg_promote();
```

2. Update application DATABASE_URL to point to new primary

3. Reconfigure old primary as replica (if still available)

## Automated Failover (Optional)

Use tools like:

- **Patroni**: High availability for PostgreSQL
- **pg_auto_failover**: Automatic failover
- **Repmgr**: Replication manager

## Best Practices

1. **Monitor replication lag**: Keep lag < 1 second
2. **Use connection pooling**: PgBouncer or PgPool-II
3. **Load balance reads**: Distribute queries across replicas
4. **Backup from replica**: Reduce load on primary
5. **Test failover**: Regular failover drills

## Troubleshooting

### Replication Stopped

```bash
# Check logs
sudo tail -f /var/log/postgresql/postgresql-16-main.log

# Restart replication
sudo systemctl restart postgresql
```

### High Replication Lag

- Check network connectivity
- Increase `max_wal_senders`
- Check disk I/O on both servers
- Reduce write load on primary

### Replica Out of Sync

```bash
# Re-sync replica
sudo systemctl stop postgresql
sudo -u postgres rm -rf /var/lib/postgresql/16/main/*
# Re-run pg_basebackup
```
